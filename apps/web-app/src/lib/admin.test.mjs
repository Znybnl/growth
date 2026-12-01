import assert from "node:assert/strict";
import test from "node:test";
import { isSaasAdminEmail } from "./admin.ts";

test("les administrateurs plateforme autorisés sont reconnus sans tenir compte de la casse", () => {
  assert.equal(isSaasAdminEmail("perols.conseil@gmail.com"), true);
  assert.equal(isSaasAdminEmail("  PEROLS.CONSEIL@GMAIL.COM "), true);
  assert.equal(isSaasAdminEmail("pierreh.brunelle@gmail.com"), true);
});

test("un compte ordinaire et les valeurs absentes ne sont pas administrateurs", () => {
  assert.equal(isSaasAdminEmail("autre@example.com"), false);
  assert.equal(isSaasAdminEmail(null), false);
  assert.equal(isSaasAdminEmail(undefined), false);
});
