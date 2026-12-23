import { test } from "node:test";
import assert from "node:assert/strict";
import { generate } from "otplib";
import { googleRotatingBarcode, newWalletMaterial, protectWalletSecret, unprotectWalletSecret, syntheticGoogleCode, validateGooglePresentation, walletReferenceDigest } from "./google-wallet-rotating.ts";

const policy = { periodSeconds: 30, maxAgeSeconds: 30, futureSkewSeconds: 3 };
const key = Buffer.alloc(32, 7);
function fixture() {
  const material = newWalletMaterial();
  const digest = walletReferenceDigest(material.reference);
  const scope = "scope-a";
  const row = { cardId: "card-a", version: "v1", sealedSecret: protectWalletSecret(material.secretHex, key, `${scope}:${digest}`), scope, active: true };
  const claims = new Map();
  const store = {
    async resolve(s, d) { return s === scope && d === digest && row.active ? row : null; },
    async claim(c) {
      if (!row.active || row.version !== c.version || c.scope !== scope || c.siteId !== "site-a" || c.actorId !== "actor-a") return false;
      const k = `${c.cardId}:${c.step}`;
      const holder = `${c.scope}:${c.siteId}:${c.actorId}:${c.passageId}`;
      if (claims.has(k)) return claims.get(k) === holder;
      claims.set(k, holder); return true;
    },
  };
  const unwrap = async (sealed, s, d) => unprotectWalletSecret(sealed, key, `${s}:${d}`);
  const input = {scope, actorId: "actor-a", siteId: "site-a", passageId: "passage-a", nowSeconds: 120, policy};
  return { material, digest, row, store, unwrap, input };
}
const scan = (f, code, override = {}) => validateGooglePresentation({...f.input, code, ...override}, f.store, f.unwrap);

test("matériel distinct et chiffrement authentifié lié au contexte", () => {
  const a = newWalletMaterial(), b = newWalletMaterial();
  assert.notEqual(a.reference, b.reference); assert.notEqual(a.secretHex, b.secretHex);
  const sealed = protectWalletSecret(a.secretHex, key, "scope-a");
  assert.equal(unprotectWalletSecret(sealed, key, "scope-a"), a.secretHex);
  assert.throws(() => unprotectWalletSecret(sealed, key, "scope-b"));
  assert.throws(() => protectWalletSecret(a.secretHex, Buffer.alloc(0), "scope-a"));
  const model = googleRotatingBarcode(a.reference, a.secretHex, policy);
  assert.equal(model.totpDetails.periodMillis, "30000");
  assert.equal(model.valuePattern, `okg1.${a.reference}.{totp_timestamp_seconds}.{totp_value_0}`);
});

test("le calcul TOTP utilise le vecteur RFC 6238 SHA-1", async () => {
  const secret = Buffer.from("12345678901234567890");
  assert.equal(await generate({secret, algorithm: "sha1", digits: 8, period: 30, epoch: 59}), "94287082");
});

test("vérifie code, bornes temporelles, dérive et format", async () => {
  for (const [timestamp, accepted] of [[89, false], [90, true], [120, true], [123, true], [124, false]]) {
    const f = fixture(); const code = await syntheticGoogleCode(f.material.reference, f.material.secretHex, timestamp, policy);
    assert.equal(Boolean(await scan(f, code)), accepted, `timestamp ${timestamp}`);
  }
  const f = fixture(); const code = await syntheticGoogleCode(f.material.reference, f.material.secretHex, 120, policy);
  assert.equal(await scan(f, code.slice(0, -8) + "xxxxxxxx"), null);
  assert.equal(await scan(f, code.slice(0, -8) + "00000000"), null);
  assert.equal(await scan(f, code, {nowSeconds: 151}), null);
  assert.equal(await scan(f, code, {policy: {...policy, periodSeconds: 0}}), null);
});

test("isole les scopes, sites et acteurs et refuse une carte révoquée ou réémise", async () => {
  const f = fixture(); const code = await syntheticGoogleCode(f.material.reference, f.material.secretHex, 120, policy);
  assert.equal(await scan(f, code, {scope: "scope-b"}), null);
  assert.equal(await scan(f, code, {siteId: "site-b"}), null);
  assert.equal(await scan(f, code, {actorId: "actor-b"}), null);
  f.row.active = false; assert.equal(await scan(f, code), null);
  const next = fixture(); const newCode = await syntheticGoogleCode(next.material.reference, next.material.secretHex, 120, policy);
  assert.equal(await scan(next, code), null);
  assert.deepEqual(await scan(next, newCode), {cardId: "card-a"});
});

test("idempotence du même passage, concurrence et capture rejouée", async () => {
  const f = fixture(); const code = await syntheticGoogleCode(f.material.reference, f.material.secretHex, 120, policy);
  const results = await Promise.all([scan(f, code, {passageId: "p1"}), scan(f, code, {passageId: "p2"})]);
  assert.equal(results.filter(Boolean).length, 1);
  const winner = results[0] ? "p1" : "p2", loser = results[0] ? "p2" : "p1";
  assert.ok(await scan(f, code, {passageId: winner}));
  assert.equal(await scan(f, code, {passageId: loser}), null);
  const next = await syntheticGoogleCode(f.material.reference, f.material.secretHex, 150, policy);
  assert.ok(await scan(f, next, {nowSeconds: 150, passageId: "p3"}));
});

test("refuse si le stockage, le secret ou le contrôle atomique échouent", async () => {
  const f = fixture(); const code = await syntheticGoogleCode(f.material.reference, f.material.secretHex, 120, policy);
  assert.equal(await validateGooglePresentation({...f.input, code}, {...f.store, resolve: async () => {throw Error("failure");}}, f.unwrap), null);
  assert.equal(await validateGooglePresentation({...f.input, code}, f.store, async () => {throw Error("no key");}), null);
  assert.equal(await validateGooglePresentation({...f.input, code}, {...f.store, claim: async () => false}, f.unwrap), null);
});

test("la révocation entre résolution et réservation provoque un refus", async () => {
  const f = fixture(); const code = await syntheticGoogleCode(f.material.reference, f.material.secretHex, 120, policy);
  const store = {...f.store, resolve: async (scope, digest) => {const result = await f.store.resolve(scope, digest); f.row.active = false; return result;}};
  assert.equal(await validateGooglePresentation({...f.input, code}, store, f.unwrap), null);
});

test("l’horloge ne permet pas de rejouer une période déjà réservée sous un autre horodatage", async () => {
  const f = fixture();
  const first = await syntheticGoogleCode(f.material.reference, f.material.secretHex, 120, policy);
  const nextSecond = await syntheticGoogleCode(f.material.reference, f.material.secretHex, 121, policy);
  assert.ok(await scan(f, first));
  assert.equal(await scan(f, nextSecond, {nowSeconds: 121, passageId: "another"}), null);
});

test("une politique commune simulée peut autoriser plusieurs passages distincts sans attendre la rotation", async () => {
  const f = fixture(); const code = await syntheticGoogleCode(f.material.reference, f.material.secretHex, 120, policy);
  const approved = {...f.store, claim: async c => c.scope === "scope-a" && c.siteId === "site-a" && c.actorId === "actor-a" && f.row.active};
  const first = await validateGooglePresentation({...f.input, code, passageId: "first"}, approved, f.unwrap);
  const second = await validateGooglePresentation({...f.input, code, passageId: "second"}, approved, f.unwrap);
  assert.ok(first); assert.ok(second);
});

test("un contexte de passage simulé est réutilisable pour consulter et confirmer deux actions sans nouveau scan", async () => {
  const f = fixture(); const code = await syntheticGoogleCode(f.material.reference, f.material.secretHex, 120, policy);
  let scans = 0; const store = {...f.store, resolve: async (...args) => {scans++; return f.store.resolve(...args);}};
  const context = await validateGooglePresentation({...f.input, code}, store, f.unwrap);
  const operations = [];
  const fakeCheckout = async (card, action) => {assert.equal(card.cardId, "card-a"); operations.push(action);};
  await fakeCheckout(context, "read"); await fakeCheckout(context, "stamp"); await fakeCheckout(context, "reward");
  assert.equal(scans, 1); assert.deepEqual(operations, ["read", "stamp", "reward"]);
});
