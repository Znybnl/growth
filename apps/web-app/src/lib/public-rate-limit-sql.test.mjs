import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";

const migration = readFileSync(new URL("../../../../supabase/migrations/20260710_security_p0_hardening.sql", import.meta.url), "utf8");
const functionStart = migration.indexOf("create or replace function public.consume_public_rate_limit(");
const functionEnd = migration.indexOf("create or replace function public.claim_daily_participation_lock(", functionStart);
const rateLimitFunction = migration.slice(functionStart, functionEnd).trim();
assert.ok(functionStart >= 0 && functionEnd > functionStart, "rate limit function exists in security migration");

async function createDatabase() {
  const db = new PGlite();
  await db.exec(`
    create table public.public_rate_limits (
      key text primary key,
      count integer not null default 0,
      reset_at timestamptz not null,
      created_at timestamptz not null default timezone('utc', now()),
      updated_at timestamptz not null default timezone('utc', now())
    );
  `);
  await db.exec(rateLimitFunction);
  return db;
}

test("la RPC partagée reste atomique en appels concurrents et n'applique pas un verrou par gain", async () => {
  const db = await createDatabase();
  try {
    const clientAKey = "public-redemption-lookup:client-a-hash";
    const clientBKey = "public-redemption-lookup:client-b-hash";
    const clientARequests = await Promise.all(Array.from({ length: 20 }, () =>
      db.query("select * from public.consume_public_rate_limit($1, $2, $3)", [clientAKey, 8, 300]),
    ));
    const allowed = clientARequests.map((result) => result.rows[0].allowed);

    assert.equal(allowed.filter(Boolean).length, 8);
    assert.equal(allowed.filter((value) => !value).length, 12);
    assert.equal((await db.query("select count from public.public_rate_limits where key = $1", [clientAKey])).rows[0].count, 20);

    const clientB = await db.query("select * from public.consume_public_rate_limit($1, $2, $3)", [clientBKey, 8, 300]);
    assert.equal(clientB.rows[0].allowed, true);
    assert.equal((await db.query("select count(*)::int as count from public.public_rate_limits")).rows[0].count, 2);
  } finally {
    await db.close();
  }
});

test("les paramètres invalides sont refusés par la RPC", async () => {
  const db = await createDatabase();
  try {
    await assert.rejects(
      db.query("select * from public.consume_public_rate_limit($1, $2, $3)", [" ", 60, 300]),
      /Paramètres de rate limit invalides/,
    );
  } finally {
    await db.close();
  }
});
