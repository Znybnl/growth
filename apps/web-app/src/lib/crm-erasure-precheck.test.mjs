import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { btree_gist } from '@electric-sql/pglite/contrib/btree_gist';
const file = path => new URL(`../../../../${path}`,import.meta.url);
test('one-row precheck detects absent prerequisites and existing migration objects',async()=>{
  const db = new PGlite({extensions:{btree_gist}});
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
      create table merchant_workspaces(id text primary key);
      create table merchants(id text primary key,workspace_id text not null references merchant_workspaces(id));`);
    const sql = await readFile(file('scripts/precheck-crm-erasure-journal-1038.sql'),'utf8');
    assert.equal((await db.query(sql)).rows[0].scope_composite_valide,false);
    await db.exec(await readFile(file('supabase/migrations/20261219170000_customer_scope_foundation_1022.sql'),'utf8'));
    const before = (await db.query(sql)).rows[0];
    assert.ok(Object.values(before).every(value=>value === true));
    await db.exec(await readFile(file('supabase/migrations/20261220190000_crm_erasure_journal_1038.sql'),'utf8'));
    assert.equal((await db.query(sql)).rows[0].nouveaux_objets_absents,false);
  } finally { await db.close(); }
});
