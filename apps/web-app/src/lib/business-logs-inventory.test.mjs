import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const inventory = readFileSync(new URL("../../../../supabase/maintenance/issue-866-business-logs-inventory.sql", import.meta.url), "utf8");
const legacyEmail = "fictional-player@example.test";
const legacyCode = "SORA-AB12CD34";

async function createDatabase() {
  const db = new PGlite();
  await db.exec(`
    create table public.business_logs (
      id text primary key,
      merchant_id text,
      campaign_id text,
      lead_id text,
      email text,
      redemption_code text,
      level text not null,
      event text not null,
      summary text,
      payload jsonb not null default '{}'::jsonb,
      created_at timestamptz not null
    );
  `);
  await db.query(`insert into public.business_logs
    (id,merchant_id,campaign_id,lead_id,email,redemption_code,level,event,summary,payload,created_at)
    values ($1,$2,$3,$4,$5,$6,'error','cashier_redemption_failed',$7,$8::jsonb,'2026-07-01T10:00:00Z'),
           ('scheduled',null,null,null,null,null,'info','gain_notification_scheduled_run',
            'Acceptés : 4 ; échecs : 1 ; limite atteinte : oui.','{}'::jsonb,'2026-07-02T10:00:00Z'),
           ('ordinary','merchant-2','campaign-2',null,null,null,'info','draw_started',
            'Détail libre à retirer','{"campaignId":"campaign-2","status":"started"}'::jsonb,'2026-07-03T10:00:00Z')`,
    ["support", "merchant-1", "campaign-1", "lead-fiction", legacyEmail, legacyCode,
      `Échec pour ${legacyEmail} avec code ${legacyCode} et PIN 1234`,
      JSON.stringify({ detail: { leadId: "lead-fiction", email: legacyEmail, redemptionCode: legacyCode,
        forceReason: "motif fictif", status: "redeemed", message: `Échec ${legacyEmail} ${legacyCode}`,
        [legacyCode]: "clé fictive dynamique" } })],
  );
  return db;
}

test("l'inventaire agrège les volumes et périodes sans restituer de valeur sensible", async () => {
  const db = await createDatabase();
  try {
    const result = await db.query(inventory);
    const serialized = JSON.stringify(result.rows);

    assert.ok(result.rows.some((row) => row.category === "column:email" && row.row_count === 1 && row.earliest_at && row.latest_at));
    assert.ok(result.rows.some((row) => row.category === "payload-key:email:depth:2" && row.row_count === 1));
    assert.ok(result.rows.some((row) => row.category === "summary:email-like" && row.row_count === 1));
    assert.doesNotMatch(serialized, new RegExp(`${legacyEmail}|${legacyCode}|lead-fiction|1234`));
    assert.ok(result.rows.every((row) => typeof row.row_count === "number"));
  } finally {
    await db.close();
  }
});
