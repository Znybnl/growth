import { createWriteStream } from "node:fs";
import { mkdtemp, mkdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { setTimeout as delay } from "node:timers/promises";

const chromePath = requiredEnv("CHROME_PATH");
const expectedVersion = requiredEnv("CHROME_VERSION");
const outputRoot = requiredEnv("BENCHMARK_OUTPUT");
const debuggingPort = 9222;
await mkdir(outputRoot, { recursive: true });

const profile = await mkdtemp(path.join(os.tmpdir(), "okado-da14-chrome-probe-"));
const logPath = path.join(outputRoot, "chrome-startup.log");
const log = createWriteStream(logPath, { flags: "wx" });
const args = [
  "--headless",
  "--disable-gpu",
  "--no-sandbox",
  `--remote-debugging-port=${debuggingPort}`,
  `--user-data-dir=${profile}`,
  "about:blank",
];
const startedAt = new Date().toISOString();
const chrome = spawn(chromePath, args, { detached: process.platform !== "win32", stdio: ["ignore", "pipe", "pipe"] });
chrome.stdout.pipe(log);
chrome.stderr.pipe(log);
const logClosed = new Promise((resolve) => log.once("finish", resolve));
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

try {
  const deadline = Date.now() + 15_000;
  let debuggingUrl;
  let version;
  let lastError = "no response";
  while (Date.now() < deadline) {
    if (spawnError) throw spawnError;
    if (closed) throw new Error(`Chrome exited before opening its debugging port (code=${closeCode}, signal=${closeSignal}).`);
    const text = await import("node:fs/promises").then(({ readFile }) => readFile(logPath, "utf8").catch(() => ""));
    const match = text.match(/DevTools listening on (ws:\/\/[^\s]+)/);
    if (match) debuggingUrl = match[1];
    try {
      const response = await fetch(`http://127.0.0.1:${debuggingPort}/json/version`, { signal: AbortSignal.timeout(1_000) });
      if (response.ok) {
        version = await response.json();
        break;
      }
      lastError = `HTTP ${response.status}`;
    } catch (error) {
      lastError = String(error);
    }
    await delay(250);
  }
  if (!version) throw new Error(`Chrome did not open debugging port ${debuggingPort} within 15 seconds (${lastError}).`);
  if (!String(version.Browser || "").includes(expectedVersion)) {
    throw new Error(`Chrome DevTools reported ${version.Browser}; expected ${expectedVersion}.`);
  }

  await writeFile(path.join(outputRoot, "chrome-startup.json"), `${JSON.stringify({
    passed: true,
    startedAt,
    checkedAt: new Date().toISOString(),
    expectedVersion,
    browser: version.Browser,
    debuggingPort,
    debuggingPortOpened: true,
    devToolsAnnouncement: debuggingUrl ? "captured" : "not captured; fixed-port endpoint verified",
    command: [chromePath, ...args],
  }, null, 2)}\n`);
  console.log(`Chrome ${version.Browser} opened its remote debugging port successfully.`);
} catch (error) {
  if (!log.writableEnded) log.end();
  await logClosed;
  await writeFile(path.join(outputRoot, "chrome-startup.json"), `${JSON.stringify({
    passed: false,
    startedAt,
    checkedAt: new Date().toISOString(),
    expectedVersion,
    error: String(error),
    command: [chromePath, ...args],
    log: path.basename(logPath),
  }, null, 2)}\n`);
  console.error(`${String(error)}\nChrome log: ${logPath}`);
  process.exitCode = 1;
} finally {
  if (!closed) {
    try {
      if (process.platform !== "win32" && chrome.pid) process.kill(-chrome.pid, "SIGTERM");
      else chrome.kill("SIGTERM");
    } catch {}
    await Promise.race([new Promise((resolve) => chrome.once("close", resolve)), delay(3_000)]);
  }
  try {
    if (process.platform !== "win32" && chrome.pid && !closed) process.kill(-chrome.pid, "SIGKILL");
    else if (!closed) chrome.kill("SIGKILL");
  } catch {}
  await rm(profile, { recursive: true, force: true });
}

function requiredEnv(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable ${name}`);
  return value;
}
