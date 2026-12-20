import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { btree_gist } from '@electric-sql/pglite/contrib/btree_gist';
import { createActiveLeadReader } from './crm-history-active-source.mjs';
import { planHistoricalBridge } from './crm-history-dry-run.mjs';

const migration = new URL('../../../../supabase/migrations/20261219170000_customer_scope_foundation_1022.sql',import.meta.url);
test('active source only, historical scope in microseconds, missing test proof held and no mutation', async () => {
  const db = new PGlite({extensions:{btree_gist}});
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
      create table merchant_workspaces(id text primary key);
      create table merchants(id text primary key,workspace_id text not null references merchant_workspaces(id));
      create table campaigns(id text primary key,merchant_id text not null references merchants(id));
      create table leads(id text primary key,campaign_id text not null references campaigns(id),email text not null,created_at timestamptz not null,status text);
      create table archived_leads(id text primary key);
      create table preview_participations(id text primary key);
      insert into merchant_workspaces values ('wa'); insert into merchants values ('site','wa');
      insert into campaigns values ('game','site');
      insert into leads values ('active','game','a@example.test','2026-01-01T00:00:00.000499Z','redeemed'),('archived','game','b@example.test','2026-01-01T00:00:00Z',null);
      insert into archived_leads values ('archived');`);
    await db.exec(await readFile(migration,'utf8'));
    await db.exec(await readFile(new URL('../../../../supabase/migrations/20261220220000_crm_lead_qualification_1038.sql',import.meta.url),'utf8'));
    const [{id:oldScope},{id:newScope}] = (await db.query("insert into customer_scopes(workspace_id,display_name,legal_controller_label,verified_config_at) values ('wa','old','old',now()),('wa','new','new',now()) returning id")).rows;
    await db.query("insert into customer_scope_locations(workspace_id,scope_id,location_id,valid_from,valid_until) values ('wa',$1,'site','2025-01-01','2026-01-01T00:00:00.000500Z'),('wa',$2,'site','2026-01-01T00:00:00.000500Z',null)",[oldScope,newScope]);
    const reader = createActiveLeadReader({query:(sql,params)=>db.query(sql,params)});
    const row = await reader.read('active');
    assert.equal(row.fact.occurredAt,'2026-01-01T00:00:00.000499Z');
    assert.equal(row.associations.length,1);
    assert.equal(row.associations[0].scopeId,oldScope);
    assert.equal(planHistoricalBridge({facts:[row.fact],associations:row.associations}).actions[0].reason,'excluded_or_unknown_state');
    await db.query("insert into crm_lead_qualification(lead_id,workspace_id,qualification,evidence_ref,recorded_by) values ('active','wa','reviewed_real','batch-fixture','reviewer-fixture')");
    const qualified = await reader.read('active');
    assert.equal(qualified.fact.test,false);
    assert.equal(planHistoricalBridge({facts:[qualified.fact],associations:qualified.associations}).counts.eligible,1);
    await db.query("update crm_lead_qualification set qualification='excluded' where lead_id='active'");
    assert.equal((await reader.read('active')).fact.test,true);
    await db.query("insert into preview_participations values ('active')");
    assert.equal(await reader.read('active'),null);
    assert.equal(await reader.read('archived'),null);
    assert.equal(await reader.read('missing'),null);
    assert.deepEqual((await db.query('select id,status from leads order by id')).rows,[{id:'active',status:'redeemed'},{id:'archived',status:null}]);
    const fail = createActiveLeadReader({query:async()=>{throw new Error('fixture-private');}});
    await assert.rejects(() => fail.read('active'),error => error.message === 'Active source read failed');
  } finally { await db.close(); }
});
