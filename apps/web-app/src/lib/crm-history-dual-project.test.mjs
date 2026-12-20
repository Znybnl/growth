import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { btree_gist } from '@electric-sql/pglite/contrib/btree_gist';
import { createPostgresErasureJournal } from './crm-history-erasure-postgres.mjs';
import { createSecondaryErasureWitness } from './crm-history-secondary-witness.mjs';
import { eraseWithSecondaryWitness } from './crm-history-bridge-integration.mjs';

const file = path => new URL(`../../../../${path}`,import.meta.url);
const integrityKey = new Uint8Array(32).fill(22);
const tokenKey = new Uint8Array(32).fill(11);
const operationId = '00000000-0000-4000-8000-000000000001';

test('secondary witness commits before primary reconciliation and conditional deletion; failures retry safely',async()=>{
  const main = new PGlite({extensions:{btree_gist}});
  const secondary = new PGlite();
  try {
    await main.exec(`create role anon; create role authenticated; create role service_role bypassrls;
      create table merchant_workspaces(id text primary key);
      create table merchants(id text primary key,workspace_id text not null references merchant_workspaces(id));
      insert into merchant_workspaces values ('wa');`);
    await secondary.exec('create role anon; create role authenticated; create role service_role bypassrls');
    await main.exec(await readFile(file('supabase/migrations/20261219170000_customer_scope_foundation_1022.sql'),'utf8'));
    await main.exec(await readFile(file('supabase/migrations/20261220190000_crm_erasure_journal_1038.sql'),'utf8'));
    await secondary.exec(await readFile(file('supabase/secondary/20261220200000_erasure_witness_1038.sql'),'utf8'));
    const [{id:scopeId}] = (await main.query("insert into customer_scopes(workspace_id,display_name,legal_controller_label) values ('wa','A','A') returning id")).rows;
    await main.exec('set role service_role');
    await secondary.exec('set role service_role');
    const witness = createSecondaryErasureWitness({integrityKey,query:(sql,params)=>secondary.query(sql,params)});
    await witness.initialize();
    const primary = createPostgresErasureJournal({query:(sql,params)=>main.query(sql,params)});
    const sourceId='fixture-source';
    const targetReader={read:async()=>({sourceId,workspaceId:'wa',scopeId,email:'a@example.test',version:'v1'})};
    let deletes=0;
    const deleteIfUnchanged=async args=>{deletes++;assert.equal(args.recordedRevision,1);assert.equal((await primary.read()).revision,1);assert.equal((await witness.read()).head.revision,1);return true;};
    const input={targetReader,deleteIfUnchanged,witness,primary,integrityKey,tokenKey,sourceId,operationId};
    const failingPrimary={read:()=>primary.read(),appendDurably:async()=>{throw Error('fixture offline');}};
    await assert.rejects(()=>eraseWithSecondaryWitness({...input,primary:failingPrimary}),/reconciliation write failed/);
    assert.equal(deletes,0);
    assert.equal((await witness.read()).head.revision,1);
    assert.equal((await primary.read()).revision,0);
    assert.deepEqual(await eraseWithSecondaryWitness(input),{state:'erased'});
    assert.equal(deletes,1);
    assert.equal((await primary.read()).revision,1);
  } finally {await main.close();await secondary.close();}
});
