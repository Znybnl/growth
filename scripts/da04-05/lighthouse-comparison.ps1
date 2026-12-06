param(
  [Parameter(Mandatory = $true)]
  [string]$PreviewUrl,
  [Parameter(Mandatory = $true)]
  [string]$PreviewShareUrl,
  [string]$ProductionUrl = "https://www.okado.app/",
  [string]$OutputDirectory = "docs/design/homepage-redesign/da-04-05/lighthouse",
  [ValidateRange(1, 10)]
  [int]$Runs = 5,
  [switch]$KeepReports
)

$ErrorActionPreference = "Stop"
$repoRoot = (Resolve-Path (Join-Path $PSScriptRoot "../..")).Path
Set-Location $repoRoot
$outputPath = Join-Path $repoRoot $OutputDirectory
New-Item -ItemType Directory -Force -Path $outputPath | Out-Null

$npxCommand = Get-Command "npx.cmd" -ErrorAction Stop
$nodeCommand = Get-Command "node.exe" -ErrorAction Stop
$chromePath = Join-Path $env:LOCALAPPDATA "ms-playwright/chromium-1234/chrome-win64/chrome.exe"
if (-not (Test-Path -LiteralPath $chromePath)) {
  throw "Chromium 1234 from the locked Playwright install was not found at $chromePath"
}
$env:CHROME_PATH = $chromePath
$browserSessionScript = Join-Path $PSScriptRoot "lighthouse-browser-session.mjs"

$portProbe = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, 0)
$portProbe.Start()
$debuggingPort = $portProbe.LocalEndpoint.Port
$portProbe.Stop()

$rows = [System.Collections.Generic.List[object]]::new()
$metadata = $null
$tempDirectory = Join-Path $env:TEMP ("okado-lighthouse-reports-" + [guid]::NewGuid().ToString("N"))
$profileDirectory = Join-Path $env:TEMP ("okado-lighthouse-profile-" + [guid]::NewGuid().ToString("N"))
$script:chromeProcess = $null
New-Item -ItemType Directory -Path $tempDirectory | Out-Null
New-Item -ItemType Directory -Path $profileDirectory | Out-Null

function Start-LighthouseBrowser {
  Stop-LighthouseBrowser
  $chromeArguments = @(
    "--headless=new",
    "--disable-gpu",
    "--no-first-run",
    "--no-default-browser-check",
    "--remote-debugging-port=$debuggingPort",
    "--user-data-dir=$profileDirectory",
    "about:blank"
  )
  $script:chromeProcess = Start-Process -FilePath $chromePath -ArgumentList $chromeArguments -PassThru -WindowStyle Hidden
  $ready = $false
  for ($attempt = 0; $attempt -lt 30; $attempt++) {
    if ($script:chromeProcess.HasExited) { throw "Lighthouse Chrome exited during startup." }
    try {
      $version = Invoke-RestMethod -Uri "http://127.0.0.1:$debuggingPort/json/version" -TimeoutSec 2
      if ($version.webSocketDebuggerUrl) { $ready = $true; break }
    } catch { }
    Start-Sleep -Seconds 1
  }
  if (-not $ready) { throw "Lighthouse Chrome did not open its debugging port." }

  $seedArguments = @(
    $browserSessionScript,
    "--port", "$debuggingPort",
    "--seed",
    "--share-url", $PreviewShareUrl,
    "--preview-url", $PreviewUrl
  )
  & $nodeCommand.Source @seedArguments
  if ($LASTEXITCODE -ne 0) { throw "Could not establish direct Vercel preview access." }

}

function Stop-LighthouseBrowser {
  $browserProcess = $script:chromeProcess
  if ($null -eq $browserProcess) { return }
  if (-not $browserProcess.HasExited) {
    try { $browserProcess.Kill($true) }
    catch { Stop-Process -Id $browserProcess.Id -Force -ErrorAction SilentlyContinue }
    try { [void]$browserProcess.WaitForExit(10000) } catch { }
  }
  $script:chromeProcess = $null
}

function Clear-LighthouseBrowserState([string]$Origin) {
  $clearArguments = @($browserSessionScript, "--port", "$debuggingPort", "--clear-origin", $Origin)
  & $nodeCommand.Source @clearArguments
  if ($LASTEXITCODE -ne 0) {
    Write-Warning "Chrome profile disconnected; restarting it and restoring the preview share cookie."
    Start-LighthouseBrowser
    & $nodeCommand.Source @clearArguments
    if ($LASTEXITCODE -ne 0) { throw "Could not reset the Lighthouse browser state for $Origin." }
  }
}

function Get-Median([double[]]$Values) {
  $sorted = @($Values | Where-Object { $null -ne $_ } | Sort-Object)
  if ($sorted.Count -eq 0) { return $null }
  $middle = [int][math]::Floor($sorted.Count / 2)
  if ($sorted.Count % 2 -eq 1) { return [double]$sorted[$middle] }
  return ([double]$sorted[$middle - 1] + [double]$sorted[$middle]) / 2
}

function Get-Metric($Report, [string]$AuditId) {
  $property = $Report.audits.PSObject.Properties[$AuditId]
  if ($null -eq $property) { return $null }
  $audit = $property.Value
  if ($null -eq $audit -or $null -eq $audit.numericValue) { return $null }
  return [double]$audit.numericValue
}

function Get-Minimum($Items, [string]$Property) {
  $values = @($Items | ForEach-Object { $_.$Property } | Where-Object { $null -ne $_ })
  if ($values.Count -eq 0) { return $null }
  return [double](($values | Measure-Object -Minimum).Minimum)
}

function Get-Maximum($Items, [string]$Property) {
  $values = @($Items | ForEach-Object { $_.$Property } | Where-Object { $null -ne $_ })
  if ($values.Count -eq 0) { return $null }
  return [double](($values | Measure-Object -Maximum).Maximum)
}

$targets = @(
  [pscustomobject]@{ Name = "production"; Url = $ProductionUrl },
  [pscustomobject]@{ Name = "preview"; Url = $PreviewUrl }
)

try {
  Start-LighthouseBrowser
  foreach ($profile in @("mobile", "desktop")) {
    for ($run = 1; $run -le $Runs; $run++) {
      foreach ($target in $targets) {
        $reportPath = Join-Path $tempDirectory "$($profile)-$($target.Name)-$run.json"
        $origin = ([uri]$target.Url).GetLeftPart([System.UriPartial]::Authority)
        $lighthouseArgs = @(
          "--yes", "lighthouse@13.6.0", $target.Url,
          "--output=json", "--output-path=$reportPath", "--quiet",
          "--disable-full-page-screenshot", "--throttling-method=simulate",
          "--hostname=127.0.0.1", "--port=$debuggingPort", "--disable-storage-reset",
          "--blocked-url-patterns=*posthog*,*/_vercel/insights*,*vercel.live*"
        )
        if ($profile -eq "desktop") { $lighthouseArgs += "--preset=desktop" }
        else { $lighthouseArgs += "--form-factor=mobile" }

        Write-Host "Lighthouse 13.6.0 · $profile · $($target.Name) · $run/$Runs"
        $attemptCount = 0
        $exitCode = 1
        while ($attemptCount -lt 3 -and $exitCode -ne 0) {
          $attemptCount += 1
          if (Test-Path -LiteralPath $reportPath) { Remove-Item -LiteralPath $reportPath -Force }
          Clear-LighthouseBrowserState $origin
          & $npxCommand.Source @lighthouseArgs
          $exitCode = $LASTEXITCODE
          if ($exitCode -ne 0 -and $attemptCount -lt 3) {
            Write-Warning "Lighthouse process failed ($exitCode); retry $attemptCount/2 after a short cooldown."
            Start-Sleep -Seconds 8
          }
        }
        if ($exitCode -ne 0 -or -not (Test-Path -LiteralPath $reportPath)) {
          throw "Lighthouse failed after $attemptCount attempts: $profile / $($target.Name) / $run (exit $exitCode)"
        }

        $report = Get-Content -Raw -LiteralPath $reportPath | ConvertFrom-Json
        if ($null -eq $metadata) {
          $metadata = [pscustomobject]@{
            lighthouseVersion = $report.lighthouseVersion
            userAgent = $report.userAgent
            chromePath = $chromePath
            generatedTime = $report.fetchTime
            runCountPerTargetAndProfile = $Runs
            note = "One persistent headless Chromium profile; Vercel share access is seeded once, then the direct preview host is audited without an auth redirect. HTTP cache and web storage are cleared before each run while the host-scoped access cookie is retained. PostHog, Vercel Insights and the Vercel Live feedback overlay are blocked for both targets. Production and preview alternate under the same Lighthouse mobile or desktop profile; temporary share URLs and cookies are not written to reports."
          }
        }
        $rows.Add([pscustomobject]@{
          profile = $profile
          target = $target.Name
          run = $run
          attempts = $attemptCount
          timestamp = ([DateTime]$report.fetchTime).ToUniversalTime().ToString("yyyy-MM-ddTHH:mm:ss.fffZ")
          performance = [int][math]::Round($report.categories.performance.score * 100)
          accessibility = [int][math]::Round($report.categories.accessibility.score * 100)
          bestPractices = [int][math]::Round($report.categories."best-practices".score * 100)
          seo = [int][math]::Round($report.categories.seo.score * 100)
          fcpMs = Get-Metric $report "first-contentful-paint"
          lcpMs = Get-Metric $report "largest-contentful-paint"
          speedIndexMs = Get-Metric $report "speed-index"
          tbtMs = Get-Metric $report "total-blocking-time"
          cls = Get-Metric $report "cumulative-layout-shift"
          ttfbMs = Get-Metric $report "server-response-time"
        })
        if ($KeepReports) {
          Copy-Item -LiteralPath $reportPath -Destination (Join-Path $outputPath "$($profile)-$($target.Name)-$run.json")
        }
        Remove-Item -LiteralPath $reportPath -Force
      }
    }
  }

  $rows | Export-Csv -NoTypeInformation -Encoding utf8 -LiteralPath (Join-Path $outputPath "runs.csv")
  $summary = [System.Collections.Generic.List[object]]::new()
  foreach ($profile in @("mobile", "desktop")) {
    foreach ($target in @("production", "preview")) {
      $selection = @($rows | Where-Object { $_.profile -eq $profile -and $_.target -eq $target })
      $summary.Add([pscustomobject]@{
        profile = $profile
        target = $target
        runs = $selection.Count
        performanceMedian = Get-Median @($selection.performance | ForEach-Object { [double]$_ })
        accessibilityMedian = Get-Median @($selection.accessibility | ForEach-Object { [double]$_ })
        bestPracticesMedian = Get-Median @($selection.bestPractices | ForEach-Object { [double]$_ })
        seoMedian = Get-Median @($selection.seo | ForEach-Object { [double]$_ })
        fcpMedianMs = Get-Median @($selection.fcpMs | ForEach-Object { if ($null -ne $_) { [double]$_ } })
        fcpMinMs = Get-Minimum $selection "fcpMs"
        fcpMaxMs = Get-Maximum $selection "fcpMs"
        lcpMedianMs = Get-Median @($selection.lcpMs | ForEach-Object { if ($null -ne $_) { [double]$_ } })
        lcpMinMs = Get-Minimum $selection "lcpMs"
        lcpMaxMs = Get-Maximum $selection "lcpMs"
        speedIndexMedianMs = Get-Median @($selection.speedIndexMs | ForEach-Object { if ($null -ne $_) { [double]$_ } })
        tbtMedianMs = Get-Median @($selection.tbtMs | ForEach-Object { if ($null -ne $_) { [double]$_ } })
        clsMedian = Get-Median @($selection.cls | ForEach-Object { if ($null -ne $_) { [double]$_ } })
        ttfbMedianMs = Get-Median @($selection.ttfbMs | ForEach-Object { if ($null -ne $_) { [double]$_ } })
        ttfbMinMs = Get-Minimum $selection "ttfbMs"
        ttfbMaxMs = Get-Maximum $selection "ttfbMs"
      })
    }
  }
  $summary | Export-Csv -NoTypeInformation -Encoding utf8 -LiteralPath (Join-Path $outputPath "medians.csv")
  $metadata | ConvertTo-Json -Depth 4 | Set-Content -Encoding utf8 -LiteralPath (Join-Path $outputPath "metadata.json")
  Write-Host "Saved Lighthouse runs and medians to $outputPath"
}
finally {
  Stop-LighthouseBrowser
  $tempRoot = [System.IO.Path]::GetFullPath($env:TEMP).TrimEnd([System.IO.Path]::DirectorySeparatorChar) + [System.IO.Path]::DirectorySeparatorChar
  $profileFullPath = [System.IO.Path]::GetFullPath($profileDirectory)
  if ($profileFullPath.StartsWith($tempRoot, [System.StringComparison]::OrdinalIgnoreCase)) {
    Remove-Item -LiteralPath $profileFullPath -Recurse -Force -ErrorAction Stop
  }
  if (Test-Path -LiteralPath $tempDirectory) {
    $reportFullPath = [System.IO.Path]::GetFullPath($tempDirectory)
    if (-not $reportFullPath.StartsWith($tempRoot, [System.StringComparison]::OrdinalIgnoreCase)) {
      throw "Refusing to delete reports outside the temporary directory."
    }
    Remove-Item -LiteralPath $reportFullPath -Recurse -Force -ErrorAction Stop
  }
}
