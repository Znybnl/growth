import { mkdtemp, readdir, readFile, rm, stat } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";

export const LIGHTHOUSE_VERSION = "13.4.1";
export const CHROME_VERSION = "152.0.7977.82";

export function buildLighthouseArgs({
  url,
  outputPath,
  blockedUrlPatterns,
  profileDirectory,
  preset,
  headersFile,
  saveTrace,
  verbose,
}) {
  const chromeFlags = [
    "--headless",
    "--disable-gpu",
    "--disable-dev-shm-usage",
    `--user-data-dir=${profileDirectory}`,
  ];
  if (process.env.GITHUB_ACTIONS === "true") chromeFlags.push("--no-sandbox");

  const args = [
    url,
    "--port=0",
    "--hostname=127.0.0.1",
    `--chrome-flags=${chromeFlags.join(" ")}`,
    "--output=json",
    `--output-path=${outputPath}`,
  ];
  const patterns = Array.isArray(blockedUrlPatterns) ? blockedUrlPatterns : blockedUrlPatterns ? [blockedUrlPatterns] : [];
  for (const pattern of patterns) args.push(`--blocked-url-patterns=${pattern}`);
  if (preset) args.push(`--preset=${preset}`);
  if (headersFile) args.push(`--extra-headers=${headersFile}`);
  if (saveTrace) args.push("--save-assets");
  args.push(verbose ? "--verbose" : "--quiet");
  return args;
}

export async function runLighthouseCli({
  bin = process.env.LIGHTHOUSE_BIN || "lighthouse",
  url,
  outputPath,
  blockedUrlPatterns,
  cwd,
  preset,
  headersFile,
  saveTrace = false,
  verbose = false,
  timeoutMs = 180_000,
}) {
  const profileDirectory = await mkdtemp(path.join(os.tmpdir(), "okado-da14-chrome-profile-"));
  const args = buildLighthouseArgs({
    url,
    outputPath,
    blockedUrlPatterns,
    profileDirectory,
    preset,
    headersFile,
    saveTrace,
    verbose,
  });
  const command = process.platform === "win32" && /\.m?js$/i.test(bin) ? process.execPath : bin;
  const commandArgs = command === bin ? args : [bin, ...args];
  const child = spawn(command, commandArgs, {
    env: { ...process.env, ...(process.env.CHROME_PATH ? { CHROME_PATH: process.env.CHROME_PATH } : {}) },
    cwd,
    detached: process.platform !== "win32",
    stdio: ["ignore", "pipe", "pipe"],
  });
  let stdout = "";
  let stderr = "";
  let timer;
  child.stdout?.setEncoding("utf8");
  child.stderr?.setEncoding("utf8");
  child.stdout?.on("data", (chunk) => { stdout += chunk; });
  child.stderr?.on("data", (chunk) => { stderr += chunk; });

  const processResult = new Promise((resolve) => {
    child.once("error", (error) => resolve({ status: null, signal: null, error: String(error) }));
    child.once("close", (status, signal) => resolve({ status, signal, error: null }));
  });
  const timeoutResult = new Promise((resolve) => {
    timer = setTimeout(() => resolve({ timedOut: true }), timeoutMs);
  });

  let outcome;
  let timedOut = false;
  try {
    outcome = await Promise.race([processResult, timeoutResult]);
    if (outcome.timedOut) {
      timedOut = true;
      await signalChild(child, "SIGTERM");
      outcome = await Promise.race([processResult, delay(3_000).then(() => null)]);
      if (!outcome) {
        await signalChild(child, "SIGKILL");
        outcome = await Promise.race([processResult, delay(2_000).then(() => null)]);
      }
      outcome ??= { status: null, signal: "SIGKILL", error: "Lighthouse process did not exit after SIGKILL" };
    }
  } finally {
    clearTimeout(timer);
  }

  // Lighthouse normally shuts down Chrome itself. Inspect this run's unique profile
  // so an orphaned browser cannot contaminate the next measurement.
  const lingeringBeforeCleanup = await waitForProfileProcesses(profileDirectory, 1_000);
  if (lingeringBeforeCleanup.length) {
    await signalProcesses(lingeringBeforeCleanup, "SIGTERM");
    await delay(500);
    const afterTerm = await findProfileProcesses(profileDirectory);
    if (afterTerm.length) await signalProcesses(afterTerm, "SIGKILL");
  }
  const remainingProcesses = await findProfileProcesses(profileDirectory);
  await rm(profileDirectory, { recursive: true, force: true });
  const profileRemoved = !(await stat(profileDirectory).then(() => true, () => false));

  return {
    args,
    status: outcome?.status ?? null,
    signal: outcome?.signal ?? null,
    error: outcome?.error ?? null,
    timedOut,
    stdout,
    stderr,
    cleanup: {
      processInspectionSupported: process.platform === "linux" || process.platform === "win32",
      lingeringChromeProcessCount: lingeringBeforeCleanup.length,
      remainingChromeProcessCount: remainingProcesses.length,
      chromeStopped: (process.platform === "linux" || process.platform === "win32") && remainingProcesses.length === 0,
      profileRemoved,
    },
  };
}

export function validateLighthouseReport(report, { expectedUrl, lighthouseVersion = LIGHTHOUSE_VERSION } = {}) {
  if (!report || typeof report !== "object") throw new Error("Lighthouse JSON report is not an object");
  if (!String(report.lighthouseVersion || "").startsWith(lighthouseVersion)) {
    throw new Error(`Lighthouse report version mismatch: expected ${lighthouseVersion}, received ${report.lighthouseVersion || "missing"}`);
  }
  if (expectedUrl && report.requestedUrl !== expectedUrl) {
    throw new Error(`Lighthouse report URL mismatch: expected ${expectedUrl}, received ${report.requestedUrl || "missing"}`);
  }

  const categories = {};
  for (const name of ["performance", "accessibility", "best-practices", "seo"]) {
    const score = report.categories?.[name]?.score;
    if (!Number.isFinite(score)) throw new Error(`Lighthouse report is missing the ${name} category score`);
    categories[name] = Math.round(score * 100);
  }

  const auditIds = {
    fcpMs: "first-contentful-paint",
    lcpMs: "largest-contentful-paint",
    tbtMs: "total-blocking-time",
    cls: "cumulative-layout-shift",
    transferBytes: "total-byte-weight",
  };
  const metrics = {};
  for (const [name, id] of Object.entries(auditIds)) {
    const value = report.audits?.[id]?.numericValue;
    if (!Number.isFinite(value)) throw new Error(`Lighthouse report is missing the ${id} metric`);
    metrics[name] = Math.round(value * 100) / 100;
  }
  return { lighthouseVersion: report.lighthouseVersion, requestedUrl: report.requestedUrl, categories, metrics };
}

async function waitForProfileProcesses(profileDirectory, graceMs) {
  const deadline = Date.now() + graceMs;
  let matches = await findProfileProcesses(profileDirectory);
  while (matches.length && Date.now() < deadline) {
    await delay(100);
    matches = await findProfileProcesses(profileDirectory);
  }
  return matches;
}

async function findProfileProcesses(profileDirectory) {
  if (process.platform === "win32") {
    const escaped = profileDirectory.replace(/'/g, "''");
    const query = `$queryPid = $PID; $needle = '${escaped}'; Get-CimInstance Win32_Process | Where-Object { $_.ProcessId -ne $queryPid -and $_.CommandLine -and $_.CommandLine.Contains($needle) } | ForEach-Object { $_.ProcessId }`;
    const result = spawnSync("powershell.exe", ["-NoProfile", "-NonInteractive", "-Command", query], { encoding: "utf8", windowsHide: true });
    if (result.status !== 0) return [];
    return result.stdout.split(/\r?\n/).map((value) => value.trim()).filter(Boolean).map(Number).filter((value) => Number.isInteger(value) && value > 0);
  }
  if (process.platform !== "linux") return [];
  const entries = await readdir("/proc", { withFileTypes: true });
  const matches = [];
  for (const entry of entries) {
    if (!entry.isDirectory() || !/^\d+$/.test(entry.name)) continue;
    const cmdline = await readFile(`/proc/${entry.name}/cmdline`, "utf8").catch(() => "");
    if (cmdline.includes(profileDirectory)) matches.push(Number(entry.name));
  }
  return matches;
}

async function signalProcesses(processIds, signal) {
  for (const processId of processIds) {
    if (!Number.isInteger(processId) || processId <= 0) continue;
    try { process.kill(processId, signal); } catch {}
  }
}

async function signalChild(child, signal) {
  try {
    if (process.platform !== "win32" && child.pid) process.kill(-child.pid, signal);
    else child.kill(signal);
  } catch {}
}
