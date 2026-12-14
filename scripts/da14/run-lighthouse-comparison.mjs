import { spawn, spawnSync } from "node:child_process";
import { createWriteStream } from "node:fs";
import { mkdir, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { setTimeout as delay } from "node:timers/promises";
import { CHROME_VERSION, LIGHTHOUSE_VERSION, runLighthouseCli, validateLighthouseReport } from "./lighthouse-cli.mjs";
import { getLcpBreakdown } from "./lcp-breakdown.mjs";

const productionRoot = requiredEnv("PRODUCTION_ROOT");
const candidateRoot = requiredEnv("CANDIDATE_ROOT");
const referenceRoot = process.env.REFERENCE_ROOT || "";
const chromePath = requiredEnv("CHROME_PATH");
const outputRoot = requiredEnv("BENCHMARK_OUTPUT");
const productionSha = requiredEnv("PRODUCTION_SHA");
const candidateSha = requiredEnv("CANDIDATE_SHA");
const referenceSha = process.env.REFERENCE_SHA || "";
const referenceName = process.env.REFERENCE_NAME || "before-lot-a";
if (Boolean(referenceRoot) !== Boolean(referenceSha)) {
  throw new Error("REFERENCE_ROOT and REFERENCE_SHA must either both be set or both be empty.");
}
const targets = [
  { name: "production", root: productionRoot, sha: productionSha },
  ...(referenceRoot ? [{ name: referenceName, root: referenceRoot, sha: referenceSha }] : []),
  { name: "candidate", root: candidateRoot, sha: candidateSha },
].map((target, index) => ({ ...target, port: 4101 + index }));
const chromeVersion = CHROME_VERSION;
const lighthouseBin = process.env.LIGHTHOUSE_BIN || "lighthouse";
const blockedUrlPatterns = [
  "https://*.posthog.com/*",
  "https://*.i.posthog.com/*",
  "https://*.vercel.live/*",
];

const preexistingOutputFiles = await stat(outputRoot).then(async () => (await readdir(outputRoot)).filter((name) => !["chrome-startup.json", "chrome-startup.log", "smoke"].includes(name)), () => []);
if (preexistingOutputFiles.length > 0) {
  throw new Error(`Benchmark output directory must be empty: ${outputRoot}`);
}
await mkdir(outputRoot, { recursive: true });
await mkdir(path.join(outputRoot, "reports"), { recursive: true });
await mkdir(path.join(outputRoot, "server-logs"), { recursive: true });

const lighthouseVersionCommand = commandFor(lighthouseBin, ["--version"]);
const lighthouseVersionResult = spawnSync(lighthouseVersionCommand.command, lighthouseVersionCommand.args, { encoding: "utf8" });
if (lighthouseVersionResult.status !== 0 || !lighthouseVersionResult.stdout.includes(LIGHTHOUSE_VERSION)) {
  throw new Error(`Expected Lighthouse ${LIGHTHOUSE_VERSION}; got ${lighthouseVersionResult.stdout || lighthouseVersionResult.stderr}`);
}
const chromeVersionCommand = process.platform === "win32"
  ? { command: "powershell.exe", args: ["-NoProfile", "-NonInteractive", "-Command", `(Get-Item -LiteralPath '${chromePath.replace(/'/g, "''")}').VersionInfo.ProductVersion`] }
  : { command: chromePath, args: ["--version"] };
const chromeVersionResult = spawnSync(chromeVersionCommand.command, chromeVersionCommand.args, { encoding: "utf8", windowsHide: true });
if (chromeVersionResult.status !== 0 || !chromeVersionResult.stdout.includes(chromeVersion)) {
  throw new Error(`Expected Chrome ${chromeVersion}; got ${chromeVersionResult.stdout || chromeVersionResult.stderr}`);
}

const protocol = {
  measuredAt: new Date().toISOString(),
  runner: {
    name: process.env.RUNNER_NAME || (process.env.GITHUB_ACTIONS === "true" ? `${process.env.RUNNER_OS || "GitHub Actions"} hosted runner` : `Local ${os.platform()} runner`),
    image: process.env.RUNNER_IMAGE || (process.platform === "win32" ? "Windows 11 (local)" : process.env.ImageOS || `${os.platform()} ${os.release()}`),
    platform: `${os.platform()} ${os.release()}`,
    architecture: os.arch(),
    logicalCpus: os.cpus().length,
    totalMemoryBytes: os.totalmem(),
    node: process.version,
    chrome: chromeVersionResult.stdout.trim(),
    lighthouse: lighthouseVersionResult.stdout.trim(),
    loadAverageBefore: os.loadavg(),
    freeMemoryBytesBefore: os.freemem(),
  },
  targets: {
    ...Object.fromEntries(targets.map(({ name, sha }) => [name, { sha }])),
  },
  cache: {
    dependencies: "npm ci in isolated checkouts with separate fresh npm cache directories",
    nextBuild: "fresh .next directories; no build cache restored",
    browser: "Lighthouse launches headless Chrome with a dynamically assigned debugging port and a fresh isolated profile for each audit; storage reset is enabled; main series has no consent decision",
  },
  analytics: {
    blockedHosts: blockedUrlPatterns,
    mainSeries: "same PostHog and Vercel Live hosts blocked for every target; no consent cookie or decision",
    diagnosticSeries: "local synthetic rejected-consent cookie only; same blocked hosts; results kept separate",
  },
  execution: {
    mainPassesPerTargetAndProfile: 5,
    order: "targets rotate per round within each profile; mobile/desktop pair order alternates each round",
    consentDiagnosticPassesPerTarget: 3,
    overlappingBuildTestOrCapture: false,
  },
};
await writeFile(path.join(outputRoot, "runner-and-protocol.json"), `${JSON.stringify(protocol, null, 2)}\n`);

const servers = [];
const measurements = [];
let syntheticCookieDirectory;

try {
  for (const target of targets) servers.push(startServer(target.name, target.root, target.port));
  await Promise.all(servers.map(waitForServer));

  let order = 0;
  for (let round = 1; round <= 5; round += 1) {
    const profiles = round % 2 === 1 ? ["mobile", "desktop"] : ["desktop", "mobile"];
    const roundTargets = rotate(targets.map(({ name }) => name), round - 1);
    for (const profile of profiles) {
      for (const target of roundTargets) {
        order += 1;
        measurements.push(await measure({
          order,
          series: "first-visit",
          round,
          profile,
          target,
          server: servers.find((item) => item.target === target),
          saveTrace: true,
        }));
      }
    }
  }

  syntheticCookieDirectory = await import("node:fs/promises").then(({ mkdtemp }) => mkdtemp(path.join(os.tmpdir(), "okado-da14-consent-")));
  const headersFile = path.join(syntheticCookieDirectory, "headers.json");
  const consent = {
    version: "2026-10-15",
    choice: "rejected",
    decidedAt: Date.now() - 60_000,
  };
  const cookie = `okado_analytics_consent=${encodeURIComponent(JSON.stringify(consent))}`;
  await writeFile(headersFile, `${JSON.stringify({ Cookie: cookie })}\n`);
  protocol.execution.consentProbe = await verifyRejectedConsent({ consent, servers });

  for (let round = 1; round <= 3; round += 1) {
    const roundTargets = rotate(targets.map(({ name }) => name), round - 1);
    for (const target of roundTargets) {
      order += 1;
      measurements.push(await measure({
        order,
        series: "consent-rejected-diagnostic",
        round,
        profile: "mobile",
        target,
        server: servers.find((item) => item.target === target),
        headersFile,
        saveTrace: false,
      }));
    }
  }

  protocol.runner.loadAverageAfter = os.loadavg();
  protocol.runner.freeMemoryBytesAfter = os.freemem();
  protocol.runner.measurementCount = measurements.length;
  assertSeriesComplete(measurements, targets.map(({ name }) => name));
  protocol.completedAt = new Date().toISOString();
  await writeFile(path.join(outputRoot, "runner-and-protocol.json"), `${JSON.stringify(protocol, null, 2)}\n`);
  await writeFile(path.join(outputRoot, "measurements.json"), `${JSON.stringify(measurements, null, 2)}\n`);
  await writeFile(path.join(outputRoot, "measurements.csv"), `${toCsv(measurements)}\n`);
  await writeFile(path.join(outputRoot, "summary.json"), `${JSON.stringify(summarize(measurements), null, 2)}\n`);
  await writeFile(path.join(outputRoot, "summary.md"), `${toMarkdownSummary(measurements)}\n`);
  console.log(`Completed ${measurements.length} Lighthouse runs. Reports, CSV and traces are under ${outputRoot}`);
} finally {
  await Promise.all(servers.map(stopServer));
  if (syntheticCookieDirectory) await rm(syntheticCookieDirectory, { recursive: true, force: true });
}

function requiredEnv(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable ${name}`);
  return value;
}

function commandFor(command, args) {
  if (process.platform === "win32" && /\.m?js$/i.test(command)) {
    return { command: process.execPath, args: [command, ...args] };
  }
  return { command, args };
}

function rotate(values, offset) {
  if (!values.length) return values;
  const start = offset % values.length;
  return [...values.slice(start), ...values.slice(0, start)];
}

function assertSeriesComplete(rows, targetNames) {
  for (const target of targetNames) {
    for (const profile of ["mobile", "desktop"]) {
      const count = rows.filter((row) => row.series === "first-visit" && row.target === target && row.profile === profile).length;
      if (count !== 5) throw new Error(`Expected five first-visit ${profile} runs for ${target}; got ${count}.`);
    }
    const consentCount = rows.filter((row) => row.series === "consent-rejected-diagnostic" && row.target === target && row.profile === "mobile").length;
    if (consentCount !== 3) throw new Error(`Expected three rejected-consent diagnostics for ${target}; got ${consentCount}.`);
  }
}

function startServer(target, root, port) {
  const logPath = path.join(outputRoot, "server-logs", `${target}.log`);
  const logStream = createWriteStream(logPath, { flags: "wx" });
  const npmCli = process.env.NPM_CLI_PATH || process.env.npm_execpath;
  const command = npmCli && process.platform === "win32" ? process.execPath : "npm";
  const commandArgs = npmCli && process.platform === "win32" ? [npmCli] : [];
  const child = spawn(command, [...commandArgs, "run", "start", "--workspace", "@okado/landing-page", "--", "--hostname", "127.0.0.1", "--port", String(port)], {
    cwd: root,
    env: {
      ...process.env,
      PORT: String(port),
      NEXT_TELEMETRY_DISABLED: "1",
      NEXT_PUBLIC_POSTHOG_KEY: "phc_consent_fixture",
      NEXT_PUBLIC_POSTHOG_ENABLED: "true",
      VERCEL_ENV: "production",
    },
    stdio: ["ignore", "pipe", "pipe"],
    detached: process.platform !== "win32",
  });
  child.stdout.pipe(logStream);
  child.stderr.pipe(logStream);
  child.on("close", () => logStream.end());
  return { target, root, port, child, logPath, url: `http://127.0.0.1:${port}/` };
}

async function verifyRejectedConsent({ consent, servers }) {
  const { chromium } = await import(pathToFileURL(path.join(candidateRoot, "node_modules", "playwright", "index.mjs")).href);
  const browser = await chromium.launch({ executablePath: chromePath, headless: true, args: ["--no-sandbox"] });
  const results = [];
  try {
    for (const server of servers) {
      const context = await browser.newContext();
      await context.route(/posthog\.com|vercel\.live/, (route) => route.abort());
      await context.addCookies([{
        name: "okado_analytics_consent",
        value: encodeURIComponent(JSON.stringify(consent)),
        url: server.url,
        expires: Math.floor(Date.now() / 1000) + 60,
        sameSite: "Lax",
      }]);
      const page = await context.newPage();
      await page.goto(server.url, { waitUntil: "domcontentloaded" });
      await page.waitForTimeout(1200);
      const isVisible = await page.locator("#okado-cookie-preferences").isVisible().catch(() => false);
      const cookies = await context.cookies(server.url);
      await context.close();
      if (isVisible || !cookies.some((item) => item.name === "okado_analytics_consent" && item.value === encodeURIComponent(JSON.stringify(consent)))) {
        throw new Error(`Rejected-consent state did not suppress the consent UI on ${server.target}`);
      }
      results.push({ target: server.target, rejectedCookieStored: true, consentUiHidden: true, analyticsRequestsBlocked: true });
    }
    return results;
  } finally {
    await browser.close();
  }
}

async function waitForServer(server) {
  const deadline = Date.now() + 120_000;
  let lastError = "no response";
  while (Date.now() < deadline) {
    if (server.child.exitCode !== null) {
      throw new Error(`${server.target} server exited with ${server.child.exitCode}: ${await readTail(server.logPath)}`);
    }
    try {
      const response = await fetch(server.url, { signal: AbortSignal.timeout(3_000) });
      if (response.status === 200) return;
      lastError = `HTTP ${response.status}`;
    } catch (error) {
      lastError = String(error);
    }
    await delay(1_000);
  }
  throw new Error(`${server.target} server did not become available (${lastError}): ${await readTail(server.logPath)}`);
}

async function measure({ order, series, round, profile, target, server, headersFile, saveTrace }) {
  const directory = path.join(outputRoot, "reports", series, profile);
  await mkdir(directory, { recursive: true });
  const stem = `${String(order).padStart(2, "0")}-${target}-round-${round}`;
  const reportPath = path.join(directory, `${stem}.report.json`);
  const before = { loadAverage: os.loadavg(), freeMemoryBytes: os.freemem() };
  const run = await runLighthouseCli({
    bin: lighthouseBin,
    url: server.url,
    outputPath: reportPath,
    blockedUrlPatterns,
    cwd: outputRoot,
    preset: profile === "desktop" ? "desktop" : undefined,
    headersFile,
    saveTrace,
    timeoutMs: 180_000,
  });
  if (run.stdout) await writeFile(path.join(directory, `${stem}.stdout.txt`), run.stdout);
  if (run.stderr) await writeFile(path.join(directory, `${stem}.stderr.txt`), run.stderr);
  await writeFile(path.join(directory, `${stem}.chrome-lifecycle.json`), `${JSON.stringify({
    args: run.args,
    status: run.status,
    signal: run.signal,
    error: run.error,
    timedOut: run.timedOut,
    cleanup: run.cleanup,
  }, null, 2)}\n`);
  if (run.error || run.timedOut || run.status !== 0) {
    throw new Error(`Lighthouse failed (${run.status ?? run.signal ?? run.error}) for ${target}/${profile}: ${run.stderr}`);
  }
  if (!run.cleanup.processInspectionSupported || !run.cleanup.chromeStopped || !run.cleanup.profileRemoved) {
    throw new Error(`Chrome cleanup was not verified for ${target}/${profile}: ${JSON.stringify(run.cleanup)}`);
  }

  const report = JSON.parse(await readFile(reportPath, "utf8"));
  if (report.runtimeError) throw new Error(`Lighthouse runtime error for ${target}/${profile}: ${JSON.stringify(report.runtimeError)}`);
  validateLighthouseReport(report, { expectedUrl: server.url, lighthouseVersion: LIGHTHOUSE_VERSION });
  validateBlockedRequestEvidence(report, blockedUrlPatterns, { target, profile });
  const row = summarizeReport({
    report, order, series, round, profile, target, reportPath,
    before,
    after: { loadAverage: os.loadavg(), freeMemoryBytes: os.freemem() },
  });
  console.log(`${String(order).padStart(2, "0")} ${series} ${profile} ${target}: perf=${row.performance} LCP=${row.lcpMs}ms TBT=${row.tbtMs}ms transfer=${row.transferBytes}B`);
  return row;
}

function summarizeReport({ report, order, series, round, profile, target, reportPath, before, after }) {
  const audits = report.audits ?? {};
  const categoryScore = (name) => report.categories?.[name]?.score == null ? null : Math.round(report.categories[name].score * 100);
  const networkRows = audits["network-requests"]?.details?.items ?? [];
  const transfer = { html: 0, css: 0, javascript: 0, fonts: 0, images: 0, other: 0 };
  for (const request of networkRows) {
    const type = String(request.resourceType || "").toLowerCase();
    const group = type === "document" ? "html"
      : type === "stylesheet" ? "css"
        : type === "script" ? "javascript"
          : type === "font" ? "fonts"
            : type === "image" ? "images" : "other";
    transfer[group] += Number(request.transferSize ?? request.resourceSize ?? 0);
  }
  const mainThreadBreakdown = (audits["mainthread-work-breakdown"]?.details?.items ?? []).map((item) => ({
    id: item.id,
    label: item.label,
    group: item.group,
    durationMs: item.duration,
  }));
  const longTasks = (audits["long-tasks"]?.details?.items ?? []).map((item) => ({
    durationMs: item.duration,
    url: item.url,
    attribution: item.attribution,
    node: item.node?.selector || item.node?.snippet,
  }));
  const lcpNode = audits["largest-contentful-paint-element"]?.details?.items?.[0]?.node;
  const lcpBreakdown = getLcpBreakdown(audits);
  const clsValue = audits["cumulative-layout-shift"]?.numericValue ?? null;
  return {
    order, series, round, target, profile,
    requestedUrl: report.requestedUrl,
    fetchTime: report.fetchTime,
    reportPath: path.relative(outputRoot, reportPath).replaceAll(path.sep, "/"),
    performance: categoryScore("performance"),
    accessibility: categoryScore("accessibility"),
    bestPractices: categoryScore("best-practices"),
    seo: categoryScore("seo"),
    fcpMs: numeric(audits["first-contentful-paint"]?.numericValue),
    lcpMs: numeric(audits["largest-contentful-paint"]?.numericValue),
    tbtMs: numeric(audits["total-blocking-time"]?.numericValue),
    cls: numeric(clsValue),
    transferBytes: numeric(audits["total-byte-weight"]?.numericValue),
    requests: networkRows.length,
    ...transfer,
    lcpSelector: lcpNode?.selector || "",
    lcpSnippet: lcpNode?.snippet || "",
    lcpBreakdown,
    mainThreadBreakdown,
    longTasks,
    loadAverageBefore: before.loadAverage,
    loadAverageAfter: after.loadAverage,
    freeMemoryBytesBefore: before.freeMemoryBytes,
    freeMemoryBytesAfter: after.freeMemoryBytes,
    settings: report.configSettings,
    chromeCleanupVerified: true,
  };
}

function numeric(value) {
  return value == null || !Number.isFinite(Number(value)) ? null : Math.round(Number(value) * 100) / 100;
}

function validateBlockedRequestEvidence(report, expectedPatterns, { target, profile }) {
  const configured = report.configSettings?.blockedUrlPatterns;
  if (!sameStringSet(configured, expectedPatterns)) {
    throw new Error(`Lighthouse blocked URL patterns differ for ${target}/${profile}: ${JSON.stringify(configured)}`);
  }
  const unblockedHosts = (report.audits?.["network-requests"]?.details?.items ?? [])
    .map((item) => { try { return new URL(item.url).hostname.toLowerCase(); } catch { return ""; } })
    .filter((host) => host === "posthog.com" || host.endsWith(".posthog.com") || host === "vercel.live" || host.endsWith(".vercel.live"));
  if (unblockedHosts.length) {
    throw new Error(`Unexpected requests reached analytics/deployment hosts for ${target}/${profile}: ${unblockedHosts.join(", ")}`);
  }
}

function sameStringSet(actual, expected) {
  if (!Array.isArray(actual) || actual.length !== expected.length) return false;
  const sortedActual = [...actual].sort();
  const sortedExpected = [...expected].sort();
  return sortedActual.every((value, index) => value === sortedExpected[index]);
}

function toCsv(rows) {
  const columns = [
    "order", "series", "round", "target", "profile", "performance", "accessibility", "bestPractices", "seo",
    "fcpMs", "lcpMs", "tbtMs", "cls", "transferBytes", "html", "css", "javascript", "fonts", "images", "other", "requests",
    "lcpSelector", "lcpSnippet", "lcpBreakdown", "mainThreadBreakdown", "longTasks", "loadAverageBefore", "loadAverageAfter",
    "freeMemoryBytesBefore", "freeMemoryBytesAfter", "requestedUrl", "fetchTime", "reportPath", "settings",
  ];
  const escape = (value) => {
    const text = value == null ? "" : typeof value === "object" ? JSON.stringify(value) : String(value);
    return `"${text.replaceAll('"', '""')}"`;
  };
  return [columns.join(","), ...rows.map((row) => columns.map((column) => escape(row[column])).join(","))].join("\n");
}

function summarize(rows) {
  const groups = new Map();
  for (const row of rows) {
    const key = `${row.series}/${row.profile}/${row.target}`;
    groups.set(key, [...(groups.get(key) ?? []), row]);
  }
  const metrics = ["performance", "accessibility", "bestPractices", "seo", "fcpMs", "lcpMs", "lcpTimeToFirstByteMs", "lcpResourceLoadDelayMs", "lcpResourceLoadDurationMs", "lcpElementRenderDelayMs", "tbtMs", "cls", "transferBytes", "html", "css", "javascript", "fonts", "images", "other", "requests"];
  return Object.fromEntries([...groups.entries()].map(([key, group]) => [key, Object.fromEntries(metrics.map((metric) => [
    metric, range(group.map((row) => row[metric] ?? (metric === "lcpTimeToFirstByteMs" ? row.lcpBreakdown?.timeToFirstByteMs
      : metric === "lcpResourceLoadDelayMs" ? row.lcpBreakdown?.resourceLoadDelayMs
        : metric === "lcpResourceLoadDurationMs" ? row.lcpBreakdown?.resourceLoadDurationMs
          : metric === "lcpElementRenderDelayMs" ? row.lcpBreakdown?.elementRenderDelayMs : null))),
  ]))]));
}

function range(values) {
  const sorted = values.filter((value) => value != null && Number.isFinite(value)).sort((a, b) => a - b);
  if (!sorted.length) return { median: null, min: null, max: null, n: 0 };
  const middle = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
  return { median: numeric(median), min: sorted[0], max: sorted.at(-1), n: sorted.length };
}

function toMarkdownSummary(rows) {
  const summary = summarize(rows);
  const display = (group, metric) => {
    const { median, min, max } = group[metric];
    return median == null ? "—" : `${median} (${min}–${max})`;
  };
  const lines = [
    "# DA-14 benchmark summary",
    "",
    `Generated ${new Date().toISOString()}. All valid runs are included; no best-run selection is applied.`,
    "",
    "The main series is a first visit with no consent choice. The separate rejected-consent diagnostic is not used as a substitute.",
    "",
    "| Series | Profile | Target | Performance | A11y | Best practices | SEO | LCP ms | TBT ms | CLS | Transfer bytes | HTML | CSS | JS | Fonts | Images | Other |",
    "|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|",
  ];
  for (const [key, group] of Object.entries(summary)) {
    const [series, profile, target] = key.split("/");
    lines.push(`| ${series} | ${profile} | ${target} | ${display(group, "performance")} | ${display(group, "accessibility")} | ${display(group, "bestPractices")} | ${display(group, "seo")} | ${display(group, "lcpMs")} | ${display(group, "tbtMs")} | ${display(group, "cls")} | ${display(group, "transferBytes")} | ${display(group, "html")} | ${display(group, "css")} | ${display(group, "javascript")} | ${display(group, "fonts")} | ${display(group, "images")} | ${display(group, "other")} |`);
  }
  lines.push(
    "",
    "## LCP phases (first visit, mobile; milliseconds)",
    "",
    "| Target | TTFB | Resource load delay | Resource load duration | Element render delay |",
    "|---|---:|---:|---:|---:|",
  );
  for (const [key, group] of Object.entries(summary)) {
    const [series, profile, target] = key.split("/");
    if (series !== "first-visit" || profile !== "mobile") continue;
    lines.push(`| ${target} | ${display(group, "lcpTimeToFirstByteMs")} | ${display(group, "lcpResourceLoadDelayMs")} | ${display(group, "lcpResourceLoadDurationMs")} | ${display(group, "lcpElementRenderDelayMs")} |`);
  }
  lines.push("", "A missing resource phase is expected when the LCP element is text rather than a loaded image.");
  lines.push("", `The CSV and individual Lighthouse JSON reports are authoritative for all ${rows.length} audits. Each first-visit run also has its Chrome trace and DevTools log.`);
  return lines.join("\n");
}

async function readTail(filePath) {
  const text = await readFile(filePath, "utf8").catch(() => "");
  return text.split(/\r?\n/).slice(-30).join("\n");
}

async function stopServer(server) {
  if (process.platform === "win32" && server.child.pid) {
    spawnSync("taskkill.exe", ["/PID", String(server.child.pid), "/T", "/F"], { stdio: "ignore" });
  }
  if (server.child.exitCode !== null) return;
  try {
    if (process.platform !== "win32" && server.child.pid) process.kill(-server.child.pid, "SIGTERM");
    else server.child.kill("SIGTERM");
  } catch {}
  await Promise.race([
    new Promise((resolve) => server.child.once("close", resolve)),
    delay(5_000),
  ]);
  if (server.child.exitCode === null) {
    try {
      if (process.platform !== "win32" && server.child.pid) process.kill(-server.child.pid, "SIGKILL");
      else server.child.kill("SIGKILL");
    } catch {}
  }
}
