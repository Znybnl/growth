import { createWriteStream } from "node:fs";
import { mkdtemp, mkdir, readFile, readdir, rm, stat, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { spawn, spawnSync } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";

const chromePath = requiredEnv("CHROME_PATH");
const expectedVersion = requiredEnv("CHROME_VERSION");
const outputRoot = requiredEnv("BENCHMARK_OUTPUT");
await mkdir(outputRoot, { recursive: true });

const profile = await mkdtemp(path.join(os.tmpdir(), "okado-da14-chrome-probe-"));
const logPath = path.join(outputRoot, "chrome-startup.log");
const log = createWriteStream(logPath, { flags: "wx" });
const args = ["--headless", "--disable-gpu", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "about:blank"];
if (process.env.GITHUB_ACTIONS === "true") args.splice(2, 0, "--no-sandbox");
const startedAt = new Date().toISOString();
const chrome = spawn(chromePath, args, { detached: process.platform !== "win32", stdio: ["ignore", "pipe", "pipe"] });
chrome.stdout.pipe(log);
chrome.stderr.pipe(log);
let closed = false;
let closeCode = null;
let closeSignal = null;
let spawnError;
chrome.once("error", (error) => { spawnError = error; });
chrome.once("close", (code, signal) => {
  closed = true;
  closeCode = code;
  closeSignal = signal;
  log.end();
});

let failure;
let debuggingUrl;
let browser;
const deadline = Date.now() + 15_000;
try {
  let lastError = "no DevTools endpoint announced";
  while (Date.now() < deadline) {
    if (spawnError) throw spawnError;
    if (closed) throw new Error(`Chrome exited before opening DevTools (code=${closeCode}, signal=${closeSignal}).`);
    const text = await readFile(logPath, "utf8").catch(() => "");
    debuggingUrl = text.match(/DevTools listening on (ws:\/\/[^\s]+)/)?.[1];
    if (debuggingUrl) {
      const debugPort = new URL(debuggingUrl).port;
      if (!debugPort) throw new Error(`Chrome announced an invalid DevTools URL: ${debuggingUrl}`);
      try {
        const response = await fetch(`http://127.0.0.1:${debugPort}/json/version`, { signal: AbortSignal.timeout(1_000) });
        if (response.ok) {
          browser = await response.json();
          break;
        }
        lastError = `HTTP ${response.status}`;
      } catch (error) {
        lastError = String(error);
      }
    }
    await delay(250);
  }
  if (!browser) throw new Error(`Chrome did not open a dynamic DevTools port within 15 seconds (${lastError}).`);
  if (!String(browser.Browser || "").includes(expectedVersion)) {
    throw new Error(`Chrome DevTools reported ${browser.Browser}; expected ${expectedVersion}.`);
  }
} catch (error) {
  failure = error;
} finally {
  if (!closed) await signalChrome(chrome, "SIGTERM");
  await Promise.race([new Promise((resolve) => chrome.once("close", resolve)), delay(3_000)]);
  if (!closed) {
    await signalChrome(chrome, "SIGKILL");
    await Promise.race([new Promise((resolve) => chrome.once("close", resolve)), delay(2_000)]);
  }
  if (!log.writableEnded) log.end();
  await new Promise((resolve) => log.writableFinished ? resolve() : log.once("finish", resolve));
  let remaining = await findProfileProcesses(profile);
  if (remaining.length) {
    await signalProcesses(remaining, "SIGTERM");
    await delay(500);
    remaining = await findProfileProcesses(profile);
    if (remaining.length) {
      await signalProcesses(remaining, "SIGKILL");
      await delay(500);
      remaining = await findProfileProcesses(profile);
    }
  }
  await rm(profile, { recursive: true, force: true });
  const profileRemoved = !await stat(profile).then(() => true, () => false);
  const cleanup = {
    processInspectionSupported: process.platform === "linux" || process.platform === "win32",
    remainingChromeProcessCount: remaining.length,
    chromeStopped: (process.platform === "linux" || process.platform === "win32") && remaining.length === 0,
    profileRemoved,
  };
  if (!cleanup.processInspectionSupported || !cleanup.chromeStopped || !cleanup.profileRemoved) {
    failure ??= new Error(`Chrome cleanup was not verified: ${JSON.stringify(cleanup)}`);
  }
  await writeFile(path.join(outputRoot, "chrome-startup.json"), `${JSON.stringify({
    passed: !failure,
    startedAt,
    checkedAt: new Date().toISOString(),
    expectedVersion,
    browser: browser?.Browser ?? null,
    debuggingUrl: debuggingUrl ?? null,
    dynamicPortOpened: Boolean(browser && debuggingUrl),
    command: [chromePath, ...args],
    error: failure ? String(failure) : null,
    cleanup,
  }, null, 2)}\n`);
}
if (failure) throw failure;
console.log(`Chrome ${browser.Browser} opened a dynamic DevTools port and was stopped cleanly.`);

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

async function signalChrome(child, signal) {
  try {
    if (process.platform === "win32" && child.pid) spawnSync("taskkill.exe", ["/PID", String(child.pid), "/T", "/F"], { stdio: "ignore" });
    else if (child.pid) process.kill(-child.pid, signal);
    else child.kill(signal);
  } catch {}
}

function requiredEnv(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable ${name}`);
  return value;
}
