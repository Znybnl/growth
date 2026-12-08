import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import vm from "node:vm";

const source = readFileSync(new URL("./check-dependency-exceptions.mjs", import.meta.url), "utf8")
  .replace(/^import .*;\r?$/gm, "");
const clean = { vulnerabilities: {}, metadata: { vulnerabilities: { total: 0 } } };
function run({ audit = clean, status = 0, web = "16.4.6", landing = "16.4.6", eslint = "16.4.6", raw, includeDevelopment = false, platform = "linux", inheritedCache = "restored-npm-cache" } = {}) {
  const output = [];
  const generatedCaches = [];
  const removedCaches = [];
  let spawnOptions;
  let code = 0;
  class Exit extends Error {}
  try {
    vm.runInNewContext(source, {
      path,
      tmpdir: () => "/temporary",
      fs: {
        readFileSync(file) {
          return JSON.stringify({ dependencies: { next: file.includes("landing-page") ? landing : web },
            devDependencies: { "eslint-config-next": eslint } });
        },
        mkdtempSync(prefix) {
          const cache = `${prefix}${generatedCaches.length + 1}`;
          generatedCaches.push(cache);
          return cache;
        },
        rmSync(cache, options) { removedCaches.push({ cache, options }); },
      },
      spawnSync: (_command, args, options) => {
        spawnOptions = options;
        assert.equal(args.join(" ").includes("--omit=dev"), !includeDevelopment);
        return { stdout: raw ?? JSON.stringify(audit), status };
      },
      console: { log: (...args) => output.push(args.join(" ")), error: (...args) => output.push(args.join(" ")) },
      process: { cwd: () => path.resolve("apps/web-app"), platform, env: { npm_config_cache: inheritedCache }, argv: includeDevelopment ? ["node", "guard", "--include-dev"] : [],
        exit(value) { code = value; throw new Exit(); } },
    });
  } catch (error) { if (!(error instanceof Exit)) throw error; }
  return { code, output: output.join("\n"), generatedCaches, removedCaches, spawnOptions };
}

test("audit propre et Next/ESLint corrigés sur les deux applications", () => {
  assert.equal(run().code, 0);
  assert.match(run().output, /16\.4\.6.*deux applications/);
});

test("chaque audit isole le cache transmis aux sous-processus et supprime uniquement son cache temporaire", () => {
  for (const platform of ["linux", "win32"]) {
    const result = run({ platform, inheritedCache: "restored-ci-cache" });
    assert.equal(result.code, 0);
    assert.equal(result.generatedCaches.length, 1);
    assert.equal(result.spawnOptions.env.npm_config_cache, result.generatedCaches[0]);
    assert.notEqual(result.spawnOptions.env.npm_config_cache, "restored-ci-cache");
    assert.equal(result.removedCaches.length, 1);
    assert.equal(result.removedCaches[0].cache, result.generatedCaches[0]);
    assert.equal(result.removedCaches[0].options.recursive, true);
    assert.equal(result.removedCaches[0].options.force, true);
  }
});

test("audit complet refuse tout avis de développement actif", () => {
  for (const platform of ["linux", "win32"]) {
    const options = { includeDevelopment: true, platform };
    assert.equal(run(options).code, 0);
    assert.match(run(options).output, /complet.*développement/);
    assert.equal(run({ ...options, audit: { vulnerabilities: { zod: { severity: "high" } }, metadata: { vulnerabilities: { total: 1 } } }, status: 1 }).code, 1);
    assert.equal(run({ ...options, audit: { error: { code: "NETWORK" } }, status: 1 }).code, 1);
    assert.equal(run({ ...options, raw: "not-json" }).code, 1);
    assert.equal(run({ ...options, audit: {} }).code, 1);
    assert.equal(run({ ...options, eslint: "16.4.1" }).code, 1);
  }
});
test("les anciens avis retirés de deepmerge et picomatch ne sont plus autorisés", () => {
  const deepmerge = { vulnerabilities: { deepmerge: { severity: "low", via: [{ url: "https://github.com/advisories/GHSA-gcqx-w48m-w2h4" }] } }, metadata: { vulnerabilities: { total: 1, low: 1 } } };
  const picomatch = { vulnerabilities: { picomatch: { severity: "high", via: [{ url: "https://github.com/advisories/GHSA-fc5q-39xc-vjpf", range: "<=4.0.7" }] } }, metadata: { vulnerabilities: { total: 1, high: 1 } } };
  assert.equal(run({ includeDevelopment: true, audit: deepmerge, status: 1 }).code, 1);
  assert.equal(run({ includeDevelopment: true, audit: picomatch, status: 1 }).code, 1);
});
test("ancienne version SaaS refusée même si le registre ne signale rien", () => {
  assert.equal(run({ web: "16.3.8" }).code, 1);
});
test("les avis DOMPurify observés sur la version historique 3.4.17 restent bloquants", () => {
  const audit = {
    vulnerabilities: { dompurify: { severity: "high", via: [
      { url: "https://github.com/advisories/GHSA-qm7q-q8h9-jg8q", range: "<3.4.18" },
      { url: "https://github.com/advisories/GHSA-hrxw-jjj6-2g2j", range: "<3.5.0" },
    ] } },
    metadata: { vulnerabilities: { total: 1 } },
  };
  assert.equal(run({ audit, status: 1 }).code, 1);
});
test("ancienne version landing ou désalignement refusé", () => {
  assert.equal(run({ landing: "16.3.8" }).code, 1);
  assert.equal(run({ landing: "16.4.1" }).code, 1);
});
test("configuration ESLint désalignée refusée", () => {
  assert.equal(run({ eslint: "16.3.6" }).code, 1);
});
test("aucune vulnérabilité n'est ignorée, même avec un total incohérent", () => {
  assert.equal(run({ audit: { ...clean, vulnerabilities: { next: { severity: "high" } } } }).code, 1);
  assert.equal(run({ audit: { vulnerabilities: {}, metadata: { vulnerabilities: { total: 1 } } } }).code, 1);
});
test("échec registre et code de sortie non nul : jamais de faux succès", () => {
  assert.equal(run({ audit: { error: { code: "NETWORK" } }, status: 1 }).code, 1);
  assert.equal(run({ status: 1 }).code, 1);
});
test("JSON invalide refusé", () => {
  assert.equal(run({ raw: "bad JSON" }).code, 1);
});
test("rapport incomplet refusé", () => {
  for (const audit of [{}, { vulnerabilities: {} }, { metadata: { vulnerabilities: { total: 0 } } }]) {
    assert.equal(run({ audit }).code, 1);
  }
});
