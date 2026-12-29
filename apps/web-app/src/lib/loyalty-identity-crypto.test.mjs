import assert from "node:assert/strict";
import { test } from "node:test";
import { createLoyaltyCode, digestLoyaltyCode, createLoyaltySessionToken, digestLoyaltySessionToken } from "./loyalty-identity-crypto.ts";

test("les codes et les sessions sont distincts et leurs empreintes sont liées à leur contexte", () => {
  const secret = "x".repeat(32);
  const code = createLoyaltyCode();
  assert.match(code, /^\d{6}$/);
  assert.notEqual(digestLoyaltyCode(secret, "a", code), digestLoyaltyCode(secret, "b", code));
  assert.throws(() => digestLoyaltyCode("short", "a", code));
  const token = createLoyaltySessionToken();
  assert.match(token, /^[A-Za-z0-9_-]{43}$/);
  assert.match(digestLoyaltySessionToken(token), /^[0-9a-f]{64}$/);
  assert.throws(() => digestLoyaltySessionToken("invalid"));
});
