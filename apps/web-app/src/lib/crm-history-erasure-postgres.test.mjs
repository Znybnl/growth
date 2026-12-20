import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import test from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { btree_gist } from '@electric-sql/pglite/contrib/btree_gist';
import { calculateErasureHead, loadErasureGuard, historyReplayDisposition, recordErasure } from './crm-history-erasure-guard.mjs';
import { createPostgresErasureJournal, deriveErasureTokens } from './crm-history-erasure-postgres.mjs';
import { createReplicatedErasureJournal, reconcileRestoredErasureJournal } from './crm-history-erasure-recovery.mjs';

const file = path => new URL(`../../../../${path}`,import.meta.url);
const key = new Uint8Array(32).fill(11);
const integrityKey = new Uint8Array(32).fill(22);

test('real-session test refuses nonlocal databases and connection overrides without exposing credentials', () => {
  const script = fileURLToPath(new URL('../../scripts/crm-erasure-concurrency-1038.mjs',import.meta.url));
  for (const url of ['postgresql://fixture:syntheticsecret@192.0.2.1:5432/okado_p103_test','postgresql://fixture:syntheticsecret@127.0.0.1:5432/other','postgresql://fixture:syntheticsecret@127.0.0.1:5432/okado_p103_test?host=192.0.2.1']) {
    const result = spawnSync(process.execPath,[script],{env:{...process.env,P103_TEST_DATABASE_URL:url},encoding:'utf8'});
    assert.notEqual(result.status,0);
    assert.match(result.stderr,/Only 127\.0\.0\.1/);
    assert.doesNotMatch(result.stdout + result.stderr,/syntheticsecret/);
  }
  const env = {...process.env,P103_TEST_DATABASE_URL:'postgresql://fixture:syntheticsecret@127.0.0.1:5432/okado_p103_test'};
  delete env.P103_TEST_DATA_DIRECTORY;
  const missingDirectory = spawnSync(process.execPath,[script],{env,encoding:'utf8'});
  assert.notEqual(missingDirectory.status,0);
  assert.match(missingDirectory.stderr,/test data directory required/);
  assert.doesNotMatch(missingDirectory.stdout + missingDirectory.stderr,/syntheticsecret/);
});

test('keyed opaque tokens are scoped, distinguish token types, and group local-case variants conservatively', () => {
  const scopeId = '00000000-0000-4000-8000-000000000001';
  const x = deriveErasureTokens({key,workspaceId:'wa',scopeId,sourceId:'lead-a',email:'Alice+foo@EXAMPLE.test'});
  const y = deriveErasureTokens({key,workspaceId:'wa',scopeId,sourceId:'lead-b',email:'alice+foo@example.test'});
  const z = deriveErasureTokens({key,workspaceId:'wb',scopeId,sourceId:'lead-a',email:'alice+foo@example.test'});
  assert.equal(x.identityToken,y.identityToken);
  assert.notEqual(x.sourceToken,y.sourceToken);
  assert.notEqual(x.identityToken,x.sourceToken);
  assert.notEqual(x.identityToken,z.identityToken);
  assert.throws(() => deriveErasureTokens({key:new Uint8Array(2),workspaceId:'wa',scopeId,sourceId:'id',email:'a@example.test'}));
  assert.throws(() => deriveErasureTokens({key,workspaceId:'wa',scopeId,sourceId:'id',email:'é@example.test'}));
});

test('a restored PostgreSQL snapshot fails closed until an independently protected erasure journal is reconciled', async () => {
  const db = new PGlite({extensions:{btree_gist}});
  let restored;
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
      create table merchant_workspaces(id text primary key);
      create table merchants(id text primary key,workspace_id text not null references merchant_workspaces(id));
      insert into merchant_workspaces values ('wa');`);
    await db.exec(await readFile(file('supabase/migrations/20261219170000_customer_scope_foundation_1022.sql'),'utf8'));
    await db.exec(await readFile(file('supabase/migrations/20261220190000_crm_erasure_journal_1038.sql'),'utf8'));
    const rollback = await readFile(file('supabase/rollback/20261220190000_crm_erasure_journal_1038.sql'),'utf8');
    await db.exec(rollback);
    assert.equal((await db.query("select to_regclass('public.crm_erasure_journal') name")).rows[0].name,null);
    await db.exec(await readFile(file('supabase/migrations/20261220190000_crm_erasure_journal_1038.sql'),'utf8'));
    const [{id:scopeId}] = (await db.query("insert into customer_scopes(workspace_id,display_name,legal_controller_label) values ('wa','A','A') returning id")).rows;
    const oldSnapshot = await db.dumpDataDir();
    const primary = createPostgresErasureJournal({query:(sql,params)=>db.query(sql,params)});
    let archived = [];
    const archive = {read:async()=>({revision:archived.length,entries:structuredClone(archived)}),appendDurably:async(row,expected)=>{if(archived.length!==expected)throw Error('conflict');archived.push(structuredClone(row));}};
    const replicated = createReplicatedErasureJournal({primary,archive,integrityKey});
    let head = calculateErasureHead({journal:{revision:0,entries:[]},integrityKey});
    const watermarkStore = {read:async()=>structuredClone(head),advanceDurably:async(next,expected)=>{assert.deepEqual(head,expected);head=structuredClone(next);}};
    const tokens = deriveErasureTokens({key,workspaceId:'wa',scopeId,sourceId:'lead-a',email:'Alice@example.test'});
    await recordErasure({journalStore:replicated,watermarkStore,integrityKey,workspaceId:'wa',scopeId,...tokens});
    restored = new PGlite({loadDataDir:oldSnapshot,extensions:{btree_gist}});
    const oldPrimary = createPostgresErasureJournal({query:(sql,params)=>restored.query(sql,params)});
    assert.equal(loadErasureGuard({journal:await oldPrimary.read(),protectedHead:head,integrityKey}),null);
    assert.deepEqual(await reconcileRestoredErasureJournal({primary:oldPrimary,archive,protectedHead:head,integrityKey}),{restoredEntries:1,revision:1});
    const guard = loadErasureGuard({journal:await oldPrimary.read(),protectedHead:head,integrityKey});
    assert.equal(historyReplayDisposition({guard,sourceState:'active',workspaceId:'wa',scopeId,...tokens}),'hold_erased');
    assert.deepEqual(await reconcileRestoredErasureJournal({primary:oldPrimary,archive,protectedHead:head,integrityKey}),{restoredEntries:0,revision:1});
  } finally { if (restored) await restored.close(); await db.close(); }
});

test('a partial replicated append closes the gate without exposing token details', async () => {
  let entries = [];
  const archive = {read:async()=>({revision:entries.length,entries:structuredClone(entries)}),appendDurably:async(row,expected)=>{assert.equal(entries.length,expected);entries.push(row);}};
  const primary = {read:async()=>({revision:0,entries:[]}),appendDurably:async()=>{throw Error('offline');}};
  const journal = createReplicatedErasureJournal({primary,archive,integrityKey});
  await assert.rejects(() => journal.appendDurably({revision:1,kind:'erasure',workspaceId:'w',scopeId:'s',sourceToken:'a',identityToken:'b'},0),/replica write failed/);
  await assert.rejects(() => journal.read(),/replicas inconsistent/);
});

test('PostgreSQL journal: RLS, scoped append, durable revision, retry and refusal to destroy history', async () => {
  const db = new PGlite({extensions:{btree_gist}});
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
      create table merchant_workspaces(id text primary key);
      create table merchants(id text primary key,workspace_id text not null references merchant_workspaces(id));
      insert into merchant_workspaces values ('wa'),('wb');`);
    await db.exec(await readFile(file('supabase/migrations/20261219170000_customer_scope_foundation_1022.sql'),'utf8'));
    await db.exec(await readFile(file('supabase/migrations/20261220190000_crm_erasure_journal_1038.sql'),'utf8'));
    const check = (await db.query(await readFile(file('scripts/check-crm-erasure-journal-1038.sql'),'utf8'))).rows[0];
    assert.deepEqual([check.rls_active,check.grants_corrects,check.aucune_politique,check.fonction_privee],[true,true,true,true]);
    assert.equal(Number(check.revision),0);
    assert.equal(Number(check.evenements),0);
    const [{id:scopeId}] = (await db.query("insert into customer_scopes(workspace_id,display_name,legal_controller_label) values ('wa','A','A') returning id")).rows;
    const tokens = deriveErasureTokens({key,workspaceId:'wa',scopeId,sourceId:'lead-a',email:'Alice@example.test'});
    const journalStore = createPostgresErasureJournal({query:(sql,params) => db.query(sql,params)});
    let head = calculateErasureHead({journal:{revision:0,entries:[]},integrityKey});
    const watermarkStore = {read:async()=>structuredClone(head),advanceDurably:async(next,expected)=>{assert.deepEqual(head,expected); head=structuredClone(next);}};
    await db.exec('set role service_role');
    await assert.rejects(() => db.query("delete from crm_erasure_journal"),{code:'42501'});
    assert.equal(await recordErasure({journalStore,watermarkStore,integrityKey,workspaceId:'wa',scopeId,...tokens}),1);
    assert.equal(await recordErasure({journalStore,watermarkStore,integrityKey,workspaceId:'wa',scopeId,...tokens}),1);
    const journal = await journalStore.read();
    assert.equal(journal.entries.length,1);
    const guard = loadErasureGuard({journal,protectedHead:head,integrityKey});
    assert.equal(historyReplayDisposition({guard,sourceState:'active',workspaceId:'wa',scopeId,...tokens}),'hold_erased');
    await assert.rejects(() => journalStore.appendDurably({revision:2,kind:'erasure',workspaceId:'wb',scopeId,...tokens},1),/append failed/);
    await assert.rejects(() => journalStore.appendDurably({revision:1,kind:'erasure',workspaceId:'wa',scopeId,...tokens},0),/append failed/);
    await db.exec('reset role');
    for (const role of ['anon','authenticated']) {
      await db.exec(`set role ${role}`);
      await assert.rejects(() => db.query('select * from crm_erasure_journal'),{code:'42501'});
      await assert.rejects(() => db.query('select append_crm_erasure_1038(0,$1,$2,$3,$4)',['wa',scopeId,tokens.sourceToken,tokens.identityToken]),{code:'42501'});
      await db.exec('reset role');
    }
    const rollback = await readFile(file('supabase/rollback/20261220190000_crm_erasure_journal_1038.sql'),'utf8');
    await assert.rejects(() => db.exec(rollback),/Rollback refusé/);
    await db.exec('rollback');
    assert.equal((await db.query('select count(*)::int n from crm_erasure_journal')).rows[0].n,1);
  } finally { await db.close(); }
});
