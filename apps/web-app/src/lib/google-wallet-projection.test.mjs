import { test } from "node:test";
import assert from "node:assert/strict";
import { projectGoogleWallet } from "./google-wallet-projection.ts";

test("projette les tampons et seules les récompenses disponibles sans modifier le registre", () => {
  const input = { commerce: "Commerce test", program: "Fidélité", stamps: 3, threshold: 10, rewards: [{ reward: "Café", status: "available" }, { reward: "Thé", status: "used" }] };
  const before = structuredClone(input);
  const projection = projectGoogleWallet(input);
  assert.equal(projection.loyaltyPoints.balance.string, "3 / 10");
  assert.equal(projection.textModulesData[1].body, "Café");
  assert.deepEqual(input, before);
});

test("refuse une progression incohérente", () => {
  for (const stamps of [-1, 11, 1.5, NaN]) assert.throws(() => projectGoogleWallet({ commerce: "Test", program: "Test", stamps, threshold: 10, rewards: [] }));
});
