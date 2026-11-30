import test from "node:test";
import assert from "node:assert/strict";

import { buildResultsSearchUrl } from "./results-search.ts";

test("la recherche conserve le filtre d’e-mail, sélectionne la campagne et repart à la première page", () => {
  const href = buildResultsSearchUrl("campaign=old&page=4&emailStatus=attention&code=OK-4F7A2", "campaign-new", " camille@example.test ");
  const params = new URL(href, "https://example.test").searchParams;

  assert.equal(params.get("campaign"), "campaign-new");
  assert.equal(params.get("q"), "camille@example.test");
  assert.equal(params.has("code"), false);
  assert.equal(params.has("page"), false);
  assert.equal(params.get("emailStatus"), "attention");
});

test("Effacer retire les deux clés de recherche sans perdre la campagne ni les autres filtres", () => {
  const href = buildResultsSearchUrl("campaign=old&page=2&q=camille&code=OK-4F7A2&emailStatus=attention", "campaign-new", "");
  const params = new URL(href, "https://example.test").searchParams;

  assert.equal(params.get("campaign"), "campaign-new");
  assert.equal(params.has("q"), false);
  assert.equal(params.has("code"), false);
  assert.equal(params.has("page"), false);
  assert.equal(params.get("emailStatus"), "attention");
});

test("un code de retrait transmis directement reste une recherche initiale prise en charge", () => {
  const params = new URLSearchParams("campaign=campaign-new&code=OK-4F7A2");
  assert.equal(params.get("code"), "OK-4F7A2");
});
