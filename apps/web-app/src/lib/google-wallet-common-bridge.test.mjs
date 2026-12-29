import { test } from "node:test";
import assert from "node:assert/strict";
import { createGoogleWalletClient } from "./google-wallet-adapter.ts";
import { createGoogleWalletProvider, googleProjectionFromShared, GoogleWalletSyncError } from "./google-wallet-common-bridge.ts";

const snapshot = { version: "v1", card: { commerce: "Commerce synthétique", stamps: 2, threshold: 5, reward: "Café", conditions: "Sur place", availableRewards: 2 } };

test("projette fidèlement les termes figés et le nombre de récompenses du contrat commun", () => {
  const projection = googleProjectionFromShared(snapshot);
  assert.equal(projection.loyaltyPoints.balance.string, "2 / 5");
  assert.deepEqual(projection.textModulesData.map(m => m.body), ["Commerce synthétique", "Café", "Sur place", "2"]);
  assert.throws(() => googleProjectionFromShared({...snapshot, card: {...snapshot.card, stamps: 5}}));
  assert.throws(() => googleProjectionFromShared({...snapshot, card: {...snapshot.card, availableRewards: -1}}));
});

test("le contrat fournisseur transmet uniquement la projection d’une association Google active", async () => {
  const calls = [];
  const provider = createGoogleWalletProvider({resolve: async reference => reference === "card-a" ? {objectId: "123.object", active: true, provider: "google"} : null, updateObject: async (...args) => {calls.push(args); return {ok: true};}});
  assert.equal(provider.provider, "google");
  await provider.synchronize("card-a", snapshot);
  assert.equal(calls.length, 1); assert.equal(calls[0][0], "123.object");
  await assert.rejects(() => provider.synchronize("other", snapshot), GoogleWalletSyncError);
  assert.equal(calls.length, 1);
});

test("refuse les cartes révoquées ou Apple et masque les erreurs fournisseur", async () => {
  for (const association of [{objectId: "123.object", active: false, provider: "google"}, {objectId: "123.object", active: true, provider: "apple"}]) {
    const provider = createGoogleWalletProvider({resolve: async () => association, updateObject: async () => {throw Error("should not update");}});
    await assert.rejects(() => provider.synchronize("card", snapshot), e => e instanceof GoogleWalletSyncError && !e.retryable);
  }
  const provider = createGoogleWalletProvider({resolve: async () => ({objectId: "123.object", active: true, provider: "google"}), updateObject: async () => {throw Error("sensitive");}});
  await assert.rejects(() => provider.synchronize("card", snapshot), e => e instanceof GoogleWalletSyncError && e.retryable && !e.message.includes("sensitive"));
});

test("propage le caractère récupérable des erreurs sans réponse fournisseur", async () => {
  for (const retryable of [true, false]) {
    const provider = createGoogleWalletProvider({resolve: async () => ({objectId: "123.object", active: true, provider: "google"}), updateObject: async () => ({ok: false, retryable, status: 503})});
    await assert.rejects(() => provider.synchronize("card", snapshot), e => e instanceof GoogleWalletSyncError && e.retryable === retryable);
  }
});

test("la projection commune traverse le transport Google synthétique sans exposer de QR", async () => {
  const calls = [];
  const client = createGoogleWalletClient({accessToken: async () => "synthetic", sign: async () => "synthetic"}, async (url, init) => {calls.push({url, init}); return new Response(null, {status: 200});});
  const provider = createGoogleWalletProvider({resolve: async () => ({objectId: "123.object", active: true, provider: "google"}), updateObject: client.updateObject});
  await provider.synchronize("synthetic-reference", snapshot);
  assert.equal(calls.length, 1);
  const body = JSON.parse(calls[0].init.body);
  assert.equal(body.loyaltyPoints.balance.string, "2 / 5");
  assert.equal(body.rotatingBarcode, undefined);
  assert.equal(body.barcode, undefined);
});
