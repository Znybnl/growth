import assert from "node:assert/strict";
import { test } from "node:test";

import { normalizeMerchantSignupNames } from "./merchant-signup-contract.ts";

test("email signup keeps missing profile names genuinely empty", () => {
  assert.deepEqual(normalizeMerchantSignupNames({}), { firstName: "", lastName: "" });
});

test("email signup trims names when a caller still supplies them", () => {
  assert.deepEqual(
    normalizeMerchantSignupNames({ firstName: " Camille ", lastName: " Martin " }),
    { firstName: "Camille", lastName: "Martin" },
  );
});
