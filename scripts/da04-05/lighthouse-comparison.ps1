param(
  [Parameter(Mandatory = $true)]
  [string]$PreviewUrl,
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
$chromePath = Join-Path $env:LOCALAPPDATA "ms-playwright/chromium-1234/chrome-win64/chrome.exe"
if (-not (Test-Path -LiteralPath $chromePath)) {
  throw "Chromium 1234 from the locked Playwright install was not found at $chromePath"
}
$env:CHROME_PATH = $chromePath

function Get-Median([double[]]$Values) {
  $sorted = @($Values | Sort-Object)
  $middle = [int][math]::Floor($sorted.Count / 2)
  if ($sorted.Count % 2 -eq 1) { return [double]$sorted[$middle] }
  return ([double]$sorted[$middle - 1] + [double]$sorted[$middle]) / 2
}

function Get-Metric($Report, [string]$AuditId) {
  $audit = $Report.audits[$AuditId]
  if ($null -eq $audit -or $null -eq $audit.numericValue) { return $null }
  return [double]$audit.numericValue
}

$targets = @(
  [pscustomobject]@{ Name = "production"; Url = $ProductionUrl },
  [pscustomobject]@{ Name = "preview"; Url = $PreviewUrl }
)
$rows = [System.Collections.Generic.List[object]]::new()
$metadata = $null
$tempDirectory = Join-Path $env:TEMP ("okado-lighthouse-" + [guid]::NewGuid().ToString("N"))
New-Item -ItemType Directory -Path $tempDirectory | Out-Null

try {
  foreach ($profile in @("mobile", "desktop")) {
    for ($run = 1; $run -le $Runs; $run++) {
      foreach ($target in $targets) {
        $reportPath = Join-Path $tempDirectory "$($profile)-$($target.Name)-$run.json"
        $lighthouseArgs = @(
          "--yes", "lighthouse@13.6.0", $target.Url,
          "--output=json", "--output-path=$reportPath", "--quiet",
          "--disable-full-page-screenshot"
        )
        if ($profile -eq "desktop") { $lighthouseArgs += "--preset=desktop" }
        else { $lighthouseArgs += "--form-factor=mobile" }

        Write-Host "Lighthouse 13.6.0 · $profile · $($target.Name) · $run/$Runs"
        & $npxCommand.Source @lighthouseArgs
        if ($LASTEXITCODE -ne 0) { throw "Lighthouse failed ($LASTEXITCODE): $profile / $($target.Name) / $run" }

        $report = Get-Content -Raw -LiteralPath $reportPath | ConvertFrom-Json
        if ($null -eq $metadata) {
          $metadata = [pscustomobject]@{
            lighthouseVersion = $report.lighthouseVersion
            userAgent = $report.userAgent
            chromePath = $chromePath
            generatedTime = $report.fetchTime
            runCountPerTargetAndProfile = $Runs
            note = "Fresh Chrome process per run; Lighthouse built-in mobile or desktop profile; reports alternate production/preview by run; preview URL is intentionally omitted to avoid recording its temporary Vercel share token."
          }
        }
        $rows.Add([pscustomobject]@{
          profile = $profile
          target = $target.Name
          run = $run
          timestamp = $report.fetchTime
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
        fcpMedianMs = Get-Median @($selection.fcpMs | ForEach-Object { [double]$_ })
        lcpMedianMs = Get-Median @($selection.lcpMs | ForEach-Object { [double]$_ })
        speedIndexMedianMs = Get-Median @($selection.speedIndexMs | ForEach-Object { [double]$_ })
        tbtMedianMs = Get-Median @($selection.tbtMs | ForEach-Object { [double]$_ })
        clsMedian = Get-Median @($selection.cls | ForEach-Object { [double]$_ })
        ttfbMedianMs = Get-Median @($selection.ttfbMs | ForEach-Object { [double]$_ })
      })
    }
  }
  $summary | Export-Csv -NoTypeInformation -Encoding utf8 -LiteralPath (Join-Path $outputPath "medians.csv")
  $metadata | ConvertTo-Json -Depth 4 | Set-Content -Encoding utf8 -LiteralPath (Join-Path $outputPath "metadata.json")
  Write-Host "Saved Lighthouse runs and medians to $outputPath"
}
finally {
  Remove-Item -LiteralPath $tempDirectory -Recurse -Force -ErrorAction SilentlyContinue
}
