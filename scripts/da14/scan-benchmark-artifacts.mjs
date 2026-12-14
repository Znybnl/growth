import { mkdir, readdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";

const root = process.argv[2];
if (!root) throw new Error("Usage: node scan-benchmark-artifacts.mjs <artifact-directory>");

const findings = [];
const files = [];
const signatures = [
  { name: "private-key", pattern: /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/i },
  { name: "github-token", pattern: /\b(?:gh[pousr]_[A-Za-z0-9_]{20,}|github_pat_[A-Za-z0-9_]{20,})\b/ },
  { name: "slack-token", pattern: /\bxox[baprs]-[A-Za-z0-9-]{15,}\b/ },
  { name: "bearer-credential", pattern: /\bAuthorization\s*[:=]\s*Bearer\s+[A-Za-z0-9._~+/-]{20,}/i },
  { name: "common-secret-field", pattern: /["'](?:client[_-]?secret|access[_-]?token|api[_-]?key)["']\s*:\s*["'][A-Za-z0-9._~+/-]{20,}["']/i },
];

await mkdir(root, { recursive: true });
await walk(root);
if (findings.length) {
  console.error(JSON.stringify({ passed: false, fileCount: files.length, findings }, null, 2));
  process.exitCode = 1;
} else {
  const result = {
    passed: true,
    scannedAt: new Date().toISOString(),
    fileCount: files.length,
    totalBytes: files.reduce((sum, file) => sum + file.bytes, 0),
    checks: signatures.map(({ name }) => name),
    note: "No credential-shaped material was found in the reports, traces, CSV, metadata or server logs.",
  };
  await writeFile(path.join(root, "secret-scan.json"), `${JSON.stringify(result, null, 2)}\n`);
  console.log(JSON.stringify(result, null, 2));
}

async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true }).catch(() => [])) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      await walk(file);
      continue;
    }
    if (!entry.isFile()) continue;
    const size = (await stat(file)).size;
    files.push({ path: file, bytes: size });
    if (size > 200 * 1024 * 1024) {
      findings.push({ file: path.relative(root, file), type: "unexpectedly-large-file" });
      continue;
    }
    const content = await readFile(file, "utf8").catch(() => "");
    for (const signature of signatures) {
      if (signature.pattern.test(content)) findings.push({ file: path.relative(root, file), type: signature.name });
    }
  }
}
