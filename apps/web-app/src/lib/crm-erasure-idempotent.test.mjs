import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {PGlite} from '@electric-sql/pglite';
import {btree_gist} from '@electric-sql/pglite/contrib/btree_gist';
import {createPostgresErasureJournal} from './crm-history-erasure-postgres.mjs';

const file = path => new URL(`../../../../${path}`, import.meta.url);
test('idempotent erasure append preserves tenant scope and existing journal across retries', async () => {
  const db = new PGlite({extensions:{btree_gist}});
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
      create table merchant_workspaces(id text primary key);
      create table merchants(id text primary key,workspace_id text not null references merchant_workspaces(id));
      insert into merchant_workspaces values ('wa'),('wb');`);
    for (const migration of ['20261219170000_customer_scope_foundation_1022.sql','20261220190000_crm_erasure_journal_1038.sql','20261220210000_crm_erasure_idempotent_1038.sql'])
      await db.exec(await readFile(file(`supabase/migrations/${migration}`),'utf8'));
    const [{id:a}] = (await db.query("insert into customer_scopes(workspace_id,display_name,legal_controller_label) values ('wa','A','A') returning id")).rows;
    const [{id:b}] = (await db.query("insert into customer_scopes(workspace_id,display_name,legal_controller_label) values ('wb','B','B') returning id")).rows;
    const call = (workspace,scope) => db.query('select public.record_crm_erasure_idempotent_1038($1,$2,$3,$4)::int n',[workspace,scope,'a'.repeat(64),'b'.repeat(64)]);
    assert.equal((await call('wa',a)).rows[0].n,1);
    assert.equal((await call('wa',a)).rows[0].n,1);
    await assert.rejects(() => call('wa',b), {code:'23503'});
    assert.equal((await call('wb',b)).rows[0].n,2);
    const journal = createPostgresErasureJournal({query:(sql,values)=>db.query(sql,values)});
    const entry = {kind:'erasure',workspaceId:'wa',scopeId:a,sourceToken:'a'.repeat(64),identityToken:'b'.repeat(64)};
    assert.equal(await journal.recordIdempotently(entry),1);
    await assert.rejects(() => journal.recordIdempotently({...entry,scopeId:b}), /append failed/);
    assert.equal((await db.query('select revision::int n from crm_erasure_journal_head')).rows[0].n,2);
    assert.equal((await db.query('select count(*)::int n from crm_erasure_journal')).rows[0].n,2);
    await db.exec('set role anon');
    await assert.rejects(() => call('wa',a), {code:'42501'});
    await db.exec('reset role');
    await db.exec(await readFile(file('supabase/rollback/20261220210000_crm_erasure_idempotent_1038.sql'),'utf8'));
    assert.equal((await db.query('select count(*)::int n from crm_erasure_journal')).rows[0].n,2);
  } finally { await db.close(); }
});
