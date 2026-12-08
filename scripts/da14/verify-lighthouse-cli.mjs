import { createServer } from "node:http";
import { mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { runLighthouseCli, validateLighthouseReport } from "./lighthouse-cli.mjs";

const outputRoot = requiredEnv("BENCHMARK_OUTPUT");
const outputDirectory = path.join(outputRoot, "smoke");
await mkdir(outputDirectory, { recursive: true });
if ((await readdir(outputDirectory)).length) throw new Error(`Lighthouse smoke directory must be empty: ${outputDirectory}`);

const page = `<!doctype html>
<html lang="en">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Okado Lighthouse runner smoke test</title><meta name="description" content="A local page for validating the Lighthouse runner."><style>body{font:18px/1.5 system-ui,sans-serif;max-width:48rem;margin:3rem auto;padding:0 1.5rem;color:#1f2937}a{color:#1454c4}</style></head>
<body><main><h1>Lighthouse runner is ready</h1><p>This page is served locally and contains no external resources.</p><a href="#details">Read test details</a><section id="details"><h2>Local smoke test</h2><p>Scores and timing metrics verify that Lighthouse completed a real audit.</p></section></main></body>
</html>`;
const server = createServer((request, response) => {
  response.writeHead(request.url === "/" ? 200 : 404, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
  response.end(request.url === "/" ? page : "Not found");
});

await new Promise((resolve, reject) => {
  server.once("error", reject);
  server.listen(0, "127.0.0.1", resolve);
});
const address = server.address();
const url = `http://127.0.0.1:${address.port}/`;
let run;
let failure;
try {
  run = await runLighthouseCli({
    url,
    outputPath: path.join(outputDirectory, "report.json"),
    blockedUrlPatterns: "",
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
  const result = {
    passed: true,
    checkedAt: new Date().toISOString(),
    command: [process.env.LIGHTHOUSE_BIN || "lighthouse", ...run.args],
    ...evidence,
    chromeCleanup: run.cleanup,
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
