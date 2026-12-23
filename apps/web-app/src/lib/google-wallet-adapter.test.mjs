import { test } from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync, sign, verify } from "node:crypto";
import { createGoogleWalletClient, createGoogleWalletSaveUrl, loyaltyClass, loyaltyObject, updateGoogleWalletObject } from "./google-wallet-adapter.ts";

test("la mise à jour ne transmet que la projection et préserve le code", async () => {
  let request;
  const result = await updateGoogleWalletObject("issuer.object", { loyaltyPoints: { balance: { string: "1 / 5" } }, textModulesData: [], rotatingBarcode: { secret: "synthetic" } }, "synthetic", async (url, init) => { request = { url, init }; return new Response(null, { status: 200 }); });
  assert.deepEqual(result, { ok: true });
  assert.equal(request.init.method, "PATCH");
  assert.equal(JSON.parse(request.init.body).rotatingBarcode, undefined);
});

test("distingue erreurs permanentes et reprises sans divulguer la réponse", async () => {
  for (const [status, retryable] of [[400, false], [401, false], [429, true], [503, true]]) {
    assert.deepEqual(await updateGoogleWalletObject("issuer.object", {}, "synthetic", async () => new Response("secret", { status })), { ok: false, status, retryable });
  }
  assert.deepEqual(await updateGoogleWalletObject("issuer.object", {}, "synthetic", async () => { throw Error("secret"); }), { ok: false, status: 0, retryable: true });
});

const auth = { accessToken: async () => "synthetic-token", sign: async () => "synthetic" };
const projection = { loyaltyPoints: { balance: { string: "1 / 5" } }, textModulesData: [] };
const rotatingBarcode = { type: "QR_CODE", valuePattern: "synthetic-{totp_timestamp_seconds}-{totp_value_0}", totpDetails: { algorithm: "TOTP_SHA1", periodMillis: "30000", parameters: [{ key: "0123456789abcdef0123456789abcdef01234567", valueLength: 8 }] } };

test("construit une classe et un objet tournant sans code statique", () => {
  const cls = loyaltyClass({ id: "123.class", issuerName: "Commerce", programName: "Fidélité", logoUrl: "https://example.test/logo.png", color: "#123456" });
  assert.equal(cls.reviewStatus, "UNDER_REVIEW");
  const object = loyaltyObject({ id: "123.object", classId: cls.id, rotatingBarcode, projection });
  assert.equal(object.rotatingBarcode, rotatingBarcode);
  assert.equal(object.barcode, undefined);
  assert.throws(() => loyaltyObject({ id: "456.object", classId: cls.id, rotatingBarcode, projection }));
  assert.throws(() => loyaltyClass({ id: "bad/id", issuerName: "Commerce", programName: "F", logoUrl: "https://example.test/logo.png" }));
});

test("insère, actualise et expire via les opérations fournisseur attendues", async () => {
  const calls = [];
  const client = createGoogleWalletClient(auth, async (url, init) => { calls.push({url, init, body: JSON.parse(init.body)}); return new Response(null, {status: 200}); });
  const cls = loyaltyClass({ id: "123.class", issuerName: "Commerce", programName: "F", logoUrl: "https://example.test/logo.png" });
  const object = loyaltyObject({ id: "123.object", classId: cls.id, rotatingBarcode, projection });
  assert.deepEqual(await client.insertClass(cls), {ok: true});
  assert.deepEqual(await client.insertObject(object), {ok: true});
  assert.deepEqual(await client.updateObject(object.id, projection), {ok: true});
  assert.deepEqual(await client.expireObject(object.id), {ok: true});
  assert.deepEqual(calls.map(c => c.init.method), ["POST", "POST", "PATCH", "PATCH"]);
  assert.equal(calls[1].body.rotatingBarcode.type, "QR_CODE");
  assert.equal(calls[2].body.rotatingBarcode, undefined);
  assert.deepEqual(calls[3].body, {state: "EXPIRED"});
  assert.ok(calls.every(c => c.init.signal instanceof AbortSignal));
});

test("signale quota et résultat de création ambigu sans rejouer la requête", async () => {
  let calls = 0;
  const client = createGoogleWalletClient(auth, async () => { calls++; return new Response(null, {status: 429, headers: {"Retry-After": "12"}}); });
  assert.deepEqual(await client.expireObject("123.object"), {ok: false, status: 429, retryable: true, retryAfterSeconds: 12});
  const offline = createGoogleWalletClient(auth, async () => { calls++; throw Error("sensitive response"); });
  const obj = loyaltyObject({id: "123.object", classId: "123.class", rotatingBarcode, projection});
  assert.deepEqual(await offline.insertObject(obj), {ok: false, status: 0, retryable: true, ambiguous: true});
  assert.equal(calls, 2);
});

test("le lien signé ne contient que la référence de l’objet et aucune clé tournante", async () => {
  const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const signer = { ...auth, sign: async data => sign("RSA-SHA256", Buffer.from(data), privateKey).toString("base64url") };
  const link = await createGoogleWalletSaveUrl({ objectId: "123.object", issuerEmail: "fixture@example.test", origins: ["https://example.test"], issuedAt: 1700000000 }, signer);
  const jwt = link.split("/").at(-1);
  const [header, payload, signature] = jwt.split(".");
  assert.ok(verify("RSA-SHA256", Buffer.from(`${header}.${payload}`), publicKey, Buffer.from(signature, "base64url")));
  const decoded = JSON.parse(Buffer.from(payload, "base64url").toString());
  assert.deepEqual(decoded.payload, {loyaltyObjects: [{id: "123.object"}]});
  assert.equal(JSON.stringify(decoded).includes(rotatingBarcode.totpDetails.parameters[0].key), false);
  await assert.rejects(() => createGoogleWalletSaveUrl({objectId: "123.object", issuerEmail: "fixture@example.test", origins: ["http://example.test"], issuedAt: 1}, signer));
});

test("la reprise peut sonder un objet sans lire ni journaliser sa réponse", async () => {
  const client = createGoogleWalletClient(auth, async (_url, init) => {
    assert.equal(init.method, "GET");
    assert.equal(init.body, undefined);
    return new Response(JSON.stringify({rotatingBarcode: {key: "synthetic-secret"}}), {status: 200});
  });
  assert.deepEqual(await client.objectExists("123.object"), {ok: true});
});

test("un délai dépassé renvoie un résultat ambigu sans nouvelle insertion", async () => {
  let calls = 0;
  const client = createGoogleWalletClient(auth, async (_url, init) => {
    calls++;
    await new Promise((resolve, reject) => { init.signal.addEventListener("abort", () => reject(new Error("timeout")), { once: true }); setTimeout(resolve, 1000); });
    return new Response(null, {status: 200});
  }, 5);
  const object = loyaltyObject({id: "123.object", classId: "123.class", rotatingBarcode, projection});
  assert.deepEqual(await client.insertObject(object), {ok: false, status: 0, retryable: true, ambiguous: true});
  assert.equal(calls, 1);
});
