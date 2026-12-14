import { createServer } from "node:http";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { runLighthouseCli, validateLighthouseReport } from "./lighthouse-cli.mjs";

const outputRoot = requiredEnv("BENCHMARK_OUTPUT");
const outputDirectory = path.join(outputRoot, "smoke");
await mkdir(outputDirectory, { recursive: true });
if ((await readdir(outputDirectory)).length) throw new Error(`Lighthouse smoke directory must be empty: ${outputDirectory}`);

let blockedProbeRequestCount = 0;
const server = createServer((request, response) => {
  if (request.url?.startsWith("/__da14-blocked-probe")) {
    blockedProbeRequestCount += 1;
    response.writeHead(204, { "cache-control": "no-store" });
    response.end();
    return;
  }
  response.writeHead(request.url === "/" ? 200 : 404, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
  const origin = `http://127.0.0.1:${server.address().port}`;
  const page = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Okado Lighthouse runner smoke test</title><meta name="description" content="A local page for validating the Lighthouse runner."><style>body{font:18px/1.5 system-ui,sans-serif;max-width:48rem;margin:3rem auto;padding:0 1.5rem;color:#1f2937}a{color:#1454c4}</style></head>
<body><main><h1>Lighthouse runner is ready</h1><p>This page is served locally and contains no external resources.</p><a href="#details">Read test details</a><img width="1" height="1" alt="" src="${origin}/__da14-blocked-probe.png"><section id="details"><h2>Local smoke test</h2><p>Scores and timing metrics verify that Lighthouse completed a real audit.</p></section></main></body>
</html>`;
  response.end(request.url === "/" ? page : "Not found");
});

await new Promise((resolve, reject) => {
  server.once("error", reject);
  server.listen(0, "127.0.0.1", resolve);
});
const address = server.address();
const url = `http://127.0.0.1:${address.port}/`;
const blockedUrlPatterns = [
  "https://*.posthog.com/*",
  "https://*.i.posthog.com/*",
  "https://*.vercel.live/*",
  `http://127.0.0.1:${address.port}/__da14-blocked-probe*`,
];
let run;
let failure;
try {
  run = await runLighthouseCli({
    url,
    outputPath: path.join(outputDirectory, "report.json"),
    blockedUrlPatterns,
    cwd: outputDirectory,
    timeoutMs: 180_000,
  });
  await writeFile(path.join(outputDirectory, "stdout.txt"), run.stdout);
  await writeFile(path.join(outputDirectory, "stderr.txt"), run.stderr);
  await writeFile(path.join(outputDirectory, "chrome-lifecycle.json"), `${JSON.stringify({
    args: run.args,
    status: run.status,
    signal: run.signal,
    error: run.error,
    timedOut: run.timedOut,
    cleanup: run.cleanup,
  }, null, 2)}\n`);

  if (run.error || run.timedOut || run.status !== 0) throw new Error(`Lighthouse CLI failed: ${run.stderr || run.error || `exit ${run.status}`}`);
  if (!run.cleanup.processInspectionSupported || !run.cleanup.chromeStopped || !run.cleanup.profileRemoved) {
    throw new Error(`Chrome cleanup was not verified: ${JSON.stringify(run.cleanup)}`);
  }
  const report = JSON.parse(await readFile(path.join(outputDirectory, "report.json"), "utf8"));
  const evidence = validateLighthouseReport(report, { expectedUrl: url });
  const configuredPatterns = report.configSettings?.blockedUrlPatterns;
  if (!sameStringSet(configuredPatterns, blockedUrlPatterns)) {
    throw new Error(`Lighthouse did not preserve each blocked URL pattern independently: ${JSON.stringify(configuredPatterns)}`);
  }
  await new Promise((resolve) => setTimeout(resolve, 200));
  if (blockedProbeRequestCount !== 0) {
    throw new Error(`The local blocked URL probe reached the test server ${blockedProbeRequestCount} times.`);
  }
  const result = {
    passed: true,
    checkedAt: new Date().toISOString(),
    command: [process.env.LIGHTHOUSE_BIN || "lighthouse", ...run.args],
    ...evidence,
    chromeCleanup: run.cleanup,
    blockedUrlPatterns: configuredPatterns,
    blockedProbeRequestCount,
  };
  await writeFile(path.join(outputDirectory, "smoke-check.json"), `${JSON.stringify(result, null, 2)}\n`);
  console.log(JSON.stringify(result, null, 2));
} catch (error) {
  failure = error;
  await writeFile(path.join(outputDirectory, "smoke-check.json"), `${JSON.stringify({
    passed: false,
    checkedAt: new Date().toISOString(),
    error: String(error),
    chromeCleanup: run?.cleanup ?? null,
    blockedProbeRequestCount,
  }, null, 2)}\n`);
} finally {
  server.closeAllConnections?.();
  await new Promise((resolve) => server.close(resolve));
}
if (failure) throw failure;

function requiredEnv(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable ${name}`);
  return value;
}

function sameStringSet(actual, expected) {
  if (!Array.isArray(actual) || actual.length !== expected.length) return false;
  const sortedActual = [...actual].sort();
  const sortedExpected = [...expected].sort();
  return sortedActual.every((value, index) => value === sortedExpected[index]);
}
