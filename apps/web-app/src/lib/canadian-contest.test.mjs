import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { getCanadianContestPublicationError, getCanadianPrizeValueCents, isCanadianEstablishment, resolveCanadianContest, toPublicCanadianContest } from "./canadian-contest.ts";
import { parseCampaignSetupInput } from "./merchant-input.ts";

test("le règlement est explicite et sa projection n’emporte pas les coordonnées privées", () => {
  const merchant = { city: "Montréal", timeZone: "America/Toronto", restaurantEmail: "private@example.test" };
  assert.equal(toPublicCanadianContest(undefined, merchant).contactEmail, "");
  assert.equal(toPublicCanadianContest({ contactEmail: "jeu@example.test" }, { timeZone: "Europe/Paris" }), undefined);
  assert.deepEqual(toPublicCanadianContest({ contactEmail: "jeu@example.test" }, merchant), {
    contactEmail: "jeu@example.test", city: "Montréal", timeZone: "America/Toronto", publishedAt: undefined,
  });
});

test("le fuseau ou la fiche Google déterminent le Canada et les champs sont préremplis", () => {
  assert.equal(isCanadianEstablishment({ timeZone: "America/Moncton" }), true);
  assert.equal(isCanadianEstablishment({ timeZone: "Canada/Eastern" }), true);
  assert.equal(isCanadianEstablishment({ timeZone: "America/Shiprock", googlePlaceAddress: "Rue du Canada, Paris" }), false);
  assert.equal(isCanadianEstablishment({ timeZone: "Europe/Paris", googlePlaceAddress: "1 rue, Montréal, Canada" }), true);
  assert.equal(isCanadianEstablishment({ googlePlaceAddress: "1 rue, Montréal, QC H2X 1Y1" }), true);
  const merchant = { timeZone: "America/Halifax" };
  assert.deepEqual(resolveCanadianContest(merchant, null, "contact@example.test"), {
    contactEmail: "contact@example.test", timeZone: "America/Halifax",
  });
  const manualSettings = { contactEmail: "jeu@example.test", timeZone: "America/Toronto" };
  assert.deepEqual(resolveCanadianContest(merchant, manualSettings, "contact@example.test"), manualSettings);
  assert.equal(getCanadianPrizeValueCents({ estimatedUnitCost: 3.25 }), 325);
  assert.equal(getCanadianPrizeValueCents({ estimatedUnitCost: 0 }), 0);
  assert.equal(getCanadianPrizeValueCents({ estimatedUnitCost: 3.25, estimatedUnitCostKnown: false }), undefined);
  assert.equal(getCanadianPrizeValueCents({ estimatedUnitCost: 3.25, canadianRetailValueCents: 500 }), 500);
  assert.equal(getCanadianPrizeValueCents({ estimatedUnitCost: 3.25, canadianRetailValueCents: null }), null);
});

test("le formulaire sépare valeur marchande en CAD, coût de revient et brouillon", () => {
  const baseDraft = {
    presentation: {
      logo: {}, background: {}, heading: {}, button: {}, layout: {}, wheel: {},
      poster: { wheel: {} }, email: {},
    },
    rewardRules: {},
    accent: {},
  };
  const draft = { ...baseDraft, canadianContest: { contactEmail: " JEU@example.test ", timeZone: "America/Halifax" }, prizes: [
    { label: "Café", estimatedUnitCost: 1, canadianRetailValueCents: 295 },
  ] };
  const parsed = parseCampaignSetupInput(draft, "canadian-shop");
  assert.deepEqual(parsed.canadianContest, { contactEmail: "jeu@example.test", timeZone: "America/Halifax" });
  assert.equal(parsed.prizes[0].estimatedUnitCost, 1);
  assert.equal(parsed.prizes[0].canadianRetailValueCents, 295);
  assert.equal(getCanadianContestPublicationError(parsed.canadianContest, parsed.prizes), undefined);
  assert.match(getCanadianContestPublicationError({ contactEmail: "" }, parsed.prizes), /courriel public/);
  assert.match(getCanadianContestPublicationError(parsed.canadianContest, [{ label: "Café" }]), /valeur marchande/);
  assert.throws(() => parseCampaignSetupInput({ ...baseDraft, prizes: [{ canadianRetailValueCents: 2.95 }] }, "canadian-shop"), /valeur marchande/);
  assert.equal(parseCampaignSetupInput(baseDraft, "legacy-shop").canadianContest, undefined);
  assert.equal(parseCampaignSetupInput({ ...baseDraft, canadianContest: null }, "canadian-shop").canadianContest, null);
});

test("la publication est horodatée une fois sur les créations ou activations canadiennes", async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      create role anon;
      create role authenticated;
      create table public.campaigns (
        id text primary key, is_active boolean not null, campaign_local_settings jsonb
      );
      create table public.prizes (id text primary key, campaign_id text not null);
    `);
    const migration = new URL("../../../../supabase/migrations/20261229120000_canadian_contest_publication_1096.sql", import.meta.url);
    await db.exec(await readFile(migration, "utf8"));
    await db.exec(`
      insert into prizes values ('p-draft', 'draft'), ('p-direct', 'direct'), ('p-fr', 'fr');
      insert into campaigns values
        ('fr', true, '{"compliance":{"publishedAt":"2026-12-27T18:00:00Z"}}'),
        ('draft', false, '{"canadianContest":{"contactEmail":"jeu@example.test"}}'),
        ('direct', true, '{"canadianContest":{"contactEmail":"jeu@example.test"},"prizeSettings":{"p-direct":{"canadianRetailValueCents":500}}}');
    `);
    const publication = async (id) => (await db.query(
      "select campaign_local_settings #>> '{canadianContest,publishedAt}' as dt from campaigns where id = $1", [id],
    )).rows[0].dt;
    assert.equal(await publication("fr"), null);
    assert.equal(await publication("draft"), null);
    assert.ok(Date.parse(await publication("direct")));
    await assert.rejects(db.exec("update campaigns set is_active = true where id = 'draft'"), /valeur marchande/);
    await db.exec(`
      begin;
      update campaigns set is_active = true where id = 'draft';
      update campaigns set campaign_local_settings = campaign_local_settings ||
        '{"prizeSettings":{"p-draft":{"canadianRetailValueCents":100}}}' where id = 'draft';
      commit;
    `);
    const original = await publication("draft");
    assert.ok(Date.parse(original));
    await db.exec(`
      update campaigns set campaign_local_settings = campaign_local_settings ||
        '{"canadianContest":{"contactEmail":"nouveau@example.test"}}' where id = 'draft';
      update campaigns set is_active = false where id = 'draft';
      update campaigns set is_active = true where id = 'draft';
      update campaigns set campaign_local_settings = campaign_local_settings ||
        '{"canadianContest":{"contactEmail":"jeu@example.test"},"prizeSettings":{"p-fr":{"canadianRetailValueCents":200}}}' where id = 'fr';
    `);
    assert.equal(await publication("draft"), original);
    assert.equal(await publication("fr"), "2026-12-27T18:00:00Z");
  } finally {
    await db.close();
  }
});
