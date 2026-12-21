import assert from "node:assert/strict";
import { test } from "node:test";
import { parseLoyaltyProgram } from "./loyalty-program.ts";

const valid = { threshold: 10, reward: " Café offert ", conditions: " Sur place ", locationIds: ["site-1"] };

test("accepte les bornes et normalise les libellés", () => {
  assert.deepEqual(parseLoyaltyProgram(valid), { ...valid, reward: "Café offert", conditions: "Sur place" });
  assert.ok(parseLoyaltyProgram({ ...valid, threshold: 3 }));
  assert.ok(parseLoyaltyProgram({ ...valid, threshold: 20 }));
});

test("refuse les seuils invalides et les récompenses vides", () => {
  for (const threshold of [2, 21, 3.5, "10", NaN]) assert.equal(parseLoyaltyProgram({ ...valid, threshold }), null);
  assert.equal(parseLoyaltyProgram({ ...valid, reward: "  " }), null);
  assert.equal(parseLoyaltyProgram({ ...valid, reward: "x".repeat(201) }), null);
});

test("exige une sélection explicite et sans doublon", () => {
  assert.equal(parseLoyaltyProgram({ ...valid, locationIds: [] }), null);
  assert.equal(parseLoyaltyProgram({ ...valid, locationIds: ["site-1", "site-1"] }), null);
  assert.equal(parseLoyaltyProgram({ ...valid, locationIds: [42] }), null);
  assert.equal(parseLoyaltyProgram(null), null);
});
