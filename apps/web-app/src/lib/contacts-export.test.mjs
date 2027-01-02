import assert from "node:assert/strict";
import test from "node:test";
import { CONTACTS_EXPORT_MAX_ROWS, serializeContactsCsv, serializeUnifiedContactsCsv } from "./contacts-export.mjs";

test("CSV escapes separators and quotes, and does not export unlisted fields", () => {
  const csv = serializeContactsCsv([{ email: 'a,"b"@example.test', source: "manual", marketing: "unknown", createdAt: "2026-01-01", secret: "not-exported" }]);
  assert.match(csv, /^\uFEFF/);
  assert.match(csv, /"a,""b""@example\.test"/);
  assert.ok(!csv.includes("not-exported"));
  assert.ok(csv.endsWith("\r\n"));
});

test("l'export unifié limite les champs et neutralise les valeurs interprétables", () => {
  const csv=serializeUnifiedContactsCsv([{firstName:'=FORMULA()',email:'a@example.test',participations:2,prizeSources:1,sourceTypes:['game'],marketing:'unknown',secret:'must-not-appear'}]);
  assert.ok(csv.includes("'=FORMULA()"));
  assert.ok(!csv.includes('must-not-appear'));
  assert.match(csv, /"Nom";"Adresse e-mail";"Téléphone"/);
  assert.match(csv, /"Sans accord"/);
  assert.equal(serializeUnifiedContactsCsv(Array(1101).fill({})).split("\r\n").length,1103);
});

test("CSV neutralizes formulas even with leading whitespace or control characters", () => {
  for (const value of ["=1+1", "+cmd", "-1", "@SUM(A1)", "  =1", "\t=1", "\r=1"]) {
    assert.ok(serializeContactsCsv([{ email: value }]).includes(`"'${value}"`), value);
  }
});

test("CSV rejects exports above the limit instead of silently truncating them", () => {
  assert.doesNotThrow(() => serializeContactsCsv(Array(CONTACTS_EXPORT_MAX_ROWS).fill({})));
  assert.throws(() => serializeContactsCsv(Array(CONTACTS_EXPORT_MAX_ROWS + 1).fill({})), RangeError);
  assert.throws(() => serializeContactsCsv([null]), TypeError);
});
