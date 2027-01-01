import assert from "node:assert/strict";
import * as cryptoModule from "node:crypto";
import { readFile } from "node:fs/promises";
import { rootCertificates } from "node:tls";
import test from "node:test";
import vm from "node:vm";
import pg from "pg";
import ts from "typescript";

const source = await readFile(new URL("./google-wallet-postgres-server.ts", import.meta.url), "utf8");
const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
const baseEnv = {
  OKADO_LOYALTY_GOOGLE_WALLET_ENABLED: "true",
  OKADO_GOOGLE_WALLET_VALIDATOR_DATABASE_URL: "postgresql://test:p%40ss@pooler.example.test:5432/postgres?sslmode=verify-full&application_name=wallet-test",
};

function load(overrides = {}) {
  const mod = { exports: {} };
  vm.runInNewContext(code, { URL, process: { env: { ...baseEnv, ...overrides } }, module: mod, exports: mod.exports,
    require: name => name === "pg" ? pg : name === "node:crypto" ? cryptoModule : {} });
  return mod.exports.googleWalletValidatorPool;
}

test("le certificat Supabase s’applique au vrai client pg avec validation stricte malgré sslmode dans l’URI", async () => {
  const readPool = load({ OKADO_GOOGLE_WALLET_VALIDATOR_DATABASE_CA_PEM: rootCertificates[0] });
  const pool = readPool();
  try {
    assert.equal(readPool(), pool);
    const client = new pg.Client(pool.options);
    assert.equal(client.connectionParameters.ssl.rejectUnauthorized, true);
    assert.equal(new cryptoModule.X509Certificate(client.connectionParameters.ssl.ca).fingerprint256,
      new cryptoModule.X509Certificate(rootCertificates[0]).fingerprint256);
    assert.equal(client.connectionParameters.host, "pooler.example.test");
    assert.equal(client.connectionParameters.password, "p@ss");
    assert.equal(client.connectionParameters.application_name, "wallet-test");
    assert.equal(pool.options.max, 3);
  } finally {
    await pool.end();
  }
});

test("le validateur refuse une autorité invalide et l’URI ne peut désactiver TLS", async () => {
  assert.throws(load({ OKADO_GOOGLE_WALLET_VALIDATOR_DATABASE_CA_PEM: "invalid PEM" }), { message: "Wallet unavailable" });
  assert.throws(load({ OKADO_LOYALTY_GOOGLE_WALLET_ENABLED: "false" }), { message: "Wallet unavailable" });
  const pool = load({ OKADO_GOOGLE_WALLET_VALIDATOR_DATABASE_URL: "postgresql://test@pooler.example.test/postgres?sslmode=disable&ssl=false" })();
  try {
    const client = new pg.Client(pool.options);
    assert.equal(client.connectionParameters.ssl.rejectUnauthorized, true);
    assert.equal(client.connectionParameters.ssl.ca, undefined);
  } finally {
    await pool.end();
  }
});
