import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { normalizeHistoricalEmail } from './crm-history-dry-run.mjs';

test('lecture historique filtrée et regroupée en SQL sans scope, avec refus intersite', async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      create role anon; create role authenticated; create role service_role;
      create table public.merchants(id text primary key,workspace_id text not null,location_status text not null);
      create table public.merchant_workspace_memberships(id text primary key,workspace_id text not null,merchant_user_id text not null,role text not null,status text not null);
      create table public.merchant_membership_locations(membership_id text not null,merchant_id text not null);
      create table public.campaigns(id text primary key,merchant_id text not null);
      create table public.leads(id text primary key,campaign_id text not null,first_name text,email text,created_at timestamptz not null,prize_id text,status text);
      create table public.archived_leads(id text primary key);
      create table public.customer_scopes(id text primary key,workspace_id text not null,status text not null);
      create table public.customer_scope_locations(scope_id text not null,workspace_id text not null,location_id text not null,valid_from timestamptz not null,valid_until timestamptz);
      create table public.crm_contacts(id text primary key,workspace_id text not null,scope_id text not null,source text,created_at timestamptz not null);
      create table public.crm_contact_points(id text primary key,workspace_id text not null,scope_id text not null,contact_id text not null,kind text not null,value text not null);
      insert into merchants values ('site-a','wa','active'),('site-b','wb','active');
      insert into merchant_workspace_memberships values ('ma','wa','user-a','owner','active'),('mb','wb','user-b','owner','active');
      insert into merchant_membership_locations values ('ma','site-a'),('mb','site-b');
      insert into campaigns values ('game-a','site-a'),('game-b','site-b');
      insert into leads values
        ('a1','game-a','Jean-Pierre','person@EXAMPLE.test','2026-01-01T10:00:00Z',null,'lost'),
        ('a2','game-a','Jean',' person@example.test ','2026-02-01T10:00:00Z','prize','claimed'),
        ('a3','game-a','','bad','2026-03-01T10:00:00Z',null,'lost'),
        ('a4','game-a','','bad','2026-03-02T10:00:00Z',null,'lost'),
        ('b1','game-b','Autre','person@example.test','2026-04-01T10:00:00Z',null,'lost'),
        ('deleted','game-a','Ancien','deleted@example.test','2026-01-01T10:00:00Z',null,'lost');
      insert into archived_leads values ('deleted');
    `);
    const pre = await readFile(new URL('../../../../scripts/precheck-contacts-history-read-1091.sql', import.meta.url), 'utf8');
    const post = await readFile(new URL('../../../../scripts/check-contacts-history-read-1091.sql', import.meta.url), 'utf8');
    const rollback = await readFile(new URL('../../../../supabase/rollback/20261229120000_contacts_history_read_1091.sql', import.meta.url), 'utf8');
    assert.ok(Object.values((await db.query(pre)).rows[0]).every(Boolean));
    const sql = await readFile(new URL('../../../../supabase/migrations/20261229120000_contacts_history_read_1091.sql', import.meta.url), 'utf8');
    await db.exec(sql);
    assert.ok(Object.values((await db.query(post)).rows[0]).every(Boolean));
    const cases = [' Alice@EXAMPLE.com ', 'a+b@example.test', 'a.b@example.test', 'bad', 'x..y@example.test', 'x@-bad.test', 'x@xn--name.test', 'X@example.test'];
    for (const value of cases) {
      const {rows:[row]} = await db.query('select public.contacts_history_email_1091($1) as value', [value]);
      assert.equal(row.value, normalizeHistoricalEmail(value.trim())?.canonical ?? null);
    }
    const query = `select public.contacts_history_list_1091($1,$2,$3,$4,$5,$6,$7) as result`;
    const call = async (...args) => (await db.query(query,[...args,true])).rows[0].result;
    const result = await call('user-a','wa','site-a','',1,25);
    assert.equal(result.authorized,true);
    assert.equal(result.total,3);
    assert.equal(result.sources,4);
    const jean = result.rows.find(row => row.firstName === 'Jean');
    assert.equal(jean.sources,2);
    assert.equal(jean.prizeSources,1);
    assert.equal((await call('user-a','wa','site-a','Jean-Pierre',1,25)).rows[0].firstName,'Jean');
    assert.deepEqual((await call('user-a','wa','site-b','',1,25)).rows,[]);
    assert.equal((await call('user-a','wa','site-b','',1,25)).authorized,false);
    await db.exec(`insert into customer_scopes values ('scope-a','wa','active');
      insert into customer_scope_locations values ('scope-a','wa','site-a','2020-01-01',null);
      insert into crm_contacts values ('crm-a','wa','scope-a','manual','2026-04-01');
      insert into crm_contact_points values ('point-a','wa','scope-a','crm-a','email','person@example.test');`);
    const unified=await call('user-a','wa','site-a','',1,25);
    assert.equal(unified.total,3);
    assert.equal(unified.sources,5);
    assert.deepEqual(unified.rows.find(row=>row.firstName==='Jean').sourceTypes,['game','manual']);
    const noCrm=(await db.query(query,['user-a','wa','site-a','',1,25,false])).rows[0].result;
    assert.equal(noCrm.sources,4);
    await db.exec("update merchant_workspace_memberships set role='cashier' where id='ma'");
    assert.equal((await call('user-a','wa','site-a','',1,25)).sources,4);
    await db.exec("update merchant_workspace_memberships set role='owner' where id='ma'");
    await db.exec("insert into customer_scope_locations values ('scope-a','wa','former-site','2010-01-01','2011-01-01')");
    assert.equal((await call('user-a','wa','site-a','',1,25)).sources,4);
    await db.exec("delete from customer_scope_locations where location_id='former-site'");
    await db.exec('set role service_role');
    assert.equal((await call('user-a','wa','site-a','',1,25)).authorized,true);
    await assert.rejects(() => db.query("select public.contacts_history_email_1091('a@example.test')"));
    await db.exec('reset role');
    await db.exec("update merchant_workspace_memberships set status='suspended' where id='ma'");
    assert.equal((await call('user-a','wa','site-a','',1,25)).authorized,false);
    await db.exec("update merchant_workspace_memberships set status='active' where id='ma'");
    await db.exec(`insert into leads
      select 'fixture-' || n, 'game-a', 'Prénom', 'u' || (n / 10)::text || '@example.test',
        '2026-01-01'::timestamptz, null, 'lost'
      from generate_series(0,9999) n`);
    const volume=await call('user-a','wa','site-a','',1,25);
    assert.equal(volume.total,1003);
    assert.equal(volume.sources,10005);
    assert.equal(volume.rows.length,25);
    const plan=await db.query(`explain (format json) ${query}`,['user-a','wa','site-a','',1,25,true]);
    assert.ok(plan.rows.length);
    const {rows:[acl]} = await db.query(`select
      has_function_privilege('anon','public.contacts_history_list_1091(text,text,text,text,integer,integer,boolean)','execute') as anon,
      has_function_privilege('authenticated','public.contacts_history_list_1091(text,text,text,text,integer,integer,boolean)','execute') as authenticated,
      has_function_privilege('service_role','public.contacts_history_list_1091(text,text,text,text,integer,integer,boolean)','execute') as service`);
    assert.deepEqual(acl,{anon:false,authenticated:false,service:true});
    await db.exec(rollback);
    assert.ok(Object.values((await db.query(pre)).rows[0]).every(Boolean));
  } finally { await db.close(); }
});
