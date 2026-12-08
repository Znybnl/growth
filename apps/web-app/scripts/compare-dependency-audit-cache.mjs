import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const repoRoot = path.resolve(process.cwd(), "../..");
const npmCommand = process.platform === "win32" ? process.env.ComSpec ?? "cmd.exe" : "npm";

function runNpm(args, cache) {
  const commandArgs = process.platform === "win32" ? ["/d", "/s", "/c", `npm ${args.join(" ")}`] : args;
  return spawnSync(npmCommand, commandArgs, {
    cwd: repoRoot,
    encoding: "utf8",
    windowsHide: true,
    env: { ...process.env, ...(cache ? { npm_config_cache: cache } : {}) },
  });
}

function getRestoredCache() {
  const configured = process.env.npm_config_cache;
  if (configured) return configured;
  const result = runNpm(["config", "get", "cache"]);
  if (result.status !== 0 || !result.stdout?.trim()) {
    throw new Error("Impossible d’identifier le cache npm restauré.");
  }
  return result.stdout.trim();
}

function summarizeAudit(result, label) {
  if (result.error || ![0, 1].includes(result.status)) {
    throw new Error(`${label} a échoué avant de produire un rapport npm audit: ${result.error?.message ?? result.stderr?.trim() ?? result.status}`);
  }

  let audit;
  try {
    audit = JSON.parse(result.stdout);
  } catch {
    throw new Error(`${label} n’a pas produit de JSON npm audit complet.`);
  }

  const counts = audit.metadata?.vulnerabilities;
  if (audit.error || !Number.isInteger(counts?.total) || !audit.vulnerabilities || typeof audit.vulnerabilities !== "object" || Array.isArray(audit.vulnerabilities)) {
    throw new Error(`${label} a produit un rapport npm audit indisponible ou incomplet.`);
  }

  const vulnerabilities = Object.entries(audit.vulnerabilities)
    .map(([name, value]) => ({
      name,
      severity: value.severity,
      range: value.range,
      nodes: [...(value.nodes ?? [])].sort(),
      via: (value.via ?? []).map((item) => typeof item === "string"
        ? { name: item }
        : { url: item.url ?? null, range: item.range ?? null, severity: item.severity ?? null })
        .sort((left, right) => JSON.stringify(left).localeCompare(JSON.stringify(right))),
    }))
    .sort((left, right) => left.name.localeCompare(right.name));

  return {
    exitCode: result.status,
    counts,
    vulnerabilities,
  };
}

const restoredCache = getRestoredCache();
const scopes = [
  { name: "production", args: ["--omit=dev"] },
  { name: "production + développement", args: [] },
];

for (const scope of scopes) {
  const auditArgs = ["audit", ...scope.args, "--json", "--package-lock-only"];
  const restored = summarizeAudit(runNpm(auditArgs, restoredCache), `Audit ${scope.name} avec cache restauré`);
  const emptyCache = fs.mkdtempSync(path.join(os.tmpdir(), "okado-audit-cache-empty-"));
  let fresh;
  try {
    fresh = summarizeAudit(runNpm(auditArgs, emptyCache), `Audit ${scope.name} avec cache vierge`);
  } finally {
    fs.rmSync(emptyCache, { recursive: true, force: true });
  }

  if (JSON.stringify(restored) !== JSON.stringify(fresh)) {
    console.error(`Divergence entre les caches npm pour l’audit ${scope.name}.`);
    console.error(JSON.stringify({ restored, fresh }, null, 2));
    process.exitCode = 1;
  } else {
    console.log(`OK - Audit ${scope.name} identique avec cache restauré et cache vierge (${restored.counts.total} vulnérabilité(s)).`);
  }
}
