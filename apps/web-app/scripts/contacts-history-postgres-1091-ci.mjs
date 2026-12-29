import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import pg from 'pg';

// This runner deliberately refuses anything except its dedicated ephemeral CI
// database. It never accepts a supplied production connection string.
if (process.env.GITHUB_ACTIONS !== 'true' || process.env.OKADO_CONTACTS_CI !== 'true' ||
    process.env.PGHOST !== '127.0.0.1' || process.env.PGDATABASE !== 'okado_contacts_1091_ci') {
  throw new Error('Dedicated synthetic GitHub Actions database required');
}
const pool = new pg.Pool({host:'127.0.0.1',port:Number(process.env.PGPORT),user:process.env.PGUSER,
  password:process.env.PGPASSWORD,database:process.env.PGDATABASE,max:3});
const file = path => readFile(new URL(`../../../${path}`,import.meta.url),'utf8');
const query = (text, values) => pool.query(text,values);
const list = `select public.contacts_history_list_1091($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) result`;
const params = ['user-a','wa','site-a','',1,25,true,null,'all','all','recent'];
try {
  // The runner connects through loopback, while the PostgreSQL service sees
  // its own Docker-network address. The latter is not the connection target.
  const identity = await query("select current_database() name");
  assert.equal(identity.rows[0].name,'okado_contacts_1091_ci');
  assert.equal((await query("select count(*)::int n from pg_tables where schemaname='public'")).rows[0].n,0);
  await query(await file('apps/web-app/src/lib/fixtures/contacts-history-1091-synthetic.sql'));
  const metrics = await file('supabase/migrations/20261211120000_pre_game_contacts_and_visits_981.sql');
  const view = metrics.match(/create or replace view public\.campaign_participations[\s\S]*?grant select on public\.campaign_participations to service_role;/i)?.[0];
  const consent = await file('supabase/migrations/20261220180000_crm_consent_1033.sql');
  const consentView = consent.match(/create view public\.crm_consent_preferences[\s\S]*?grant select on public\.crm_consent_preferences to service_role;/i)?.[0];
  assert.ok(view && consentView);
  await query(view); await query(consentView);
  const migration = await file('supabase/migrations/20261229120000_contacts_history_read_1091.sql');
  await query(migration);
  let planSql=migration.match(/as \$\$\s*(with permitted[\s\S]*?)\$\$;/i)?.[1];
  assert.ok(planSql);
  ['p_user','p_workspace','p_location','p_query','p_page','p_limit','p_crm_verified','p_anchor','p_source','p_marketing','p_sort'].forEach((name,index)=>{
    planSql=planSql.replace(new RegExp(`\\b${name}\\b`,'g'),()=>`$${index+1}`);
  });
  const service=await pool.connect();
  const second=await pool.connect();
  try {
    await service.query('set role service_role');
    assert.equal((await service.query(list,params)).rows[0].result.authorized,true);
    const outsider=[...params]; outsider[2]='site-b';
    assert.equal((await service.query(list,outsider)).rows[0].result.authorized,false);
    await service.query('reset role'); await service.query('set role anon');
    await assert.rejects(() => service.query(list,params),{code:'42501'});
    await service.query('reset role');

    // Independent sessions: an authorized read holds its membership lock
    // until transaction end, so a concurrent revocation cannot pass it.
    await service.query('begin');
    await service.query(list,params);
    await second.query('begin'); await second.query("set local lock_timeout='300ms'");
    await assert.rejects(() => second.query("update merchant_workspace_memberships set status='suspended' where id='ma'"),{code:'55P03'});
    await second.query('rollback'); await service.query('rollback');
    await second.query("update merchant_workspace_memberships set status='suspended' where id='ma'");
    assert.equal((await service.query(list,params)).rows[0].result.authorized,false);
    await second.query("update merchant_workspace_memberships set status='active' where id='ma'");
  } finally { service.release(); second.release(); }
  const insert = async (lo,hi) => query(`insert into leads(id,campaign_id,first_name,email,created_at,status)
    select 'volume-'||n,'game-a','Nom synthétique','synthetic-'||(n/10)||'@example.test',
      '2026-01-01'::timestamptz,'lost' from generate_series($1::int,$2::int) n`,[lo,hi]);
  for (const [lo,hi,expected] of [[0,9999,1003],[10000,99999,10003]]) {
    await insert(lo,hi); await query('analyze leads; analyze campaign_events; analyze campaigns');
    const start=performance.now();
    const first=(await query(list,params)).rows[0].result;
    assert.equal(first.total,expected); assert.equal(first.rows.length,25);
    const later=[...params]; later[4]=2;
    const page=(await query(list,later)).rows[0].result;
    assert.equal(page.total,expected); assert.equal(page.rows.length,25);
    assert.notEqual(page.rows[0].id,first.rows[0].id);
    const searched=[...params]; searched[3]='Nom synthétique';
    assert.equal((await query(list,searched)).rows[0].result.total,expected-3);
    searched[3]='Jean-Pierre';
    const formerName=(await query(list,searched)).rows[0].result;
    assert.equal(formerName.total,1); assert.equal(formerName.rows[0].firstName,'Jean');
    const exportArgs=[...params]; exportArgs[5]=1001;
    const exportResult=(await query(list,exportArgs)).rows[0].result;
    assert.equal(exportResult.total,expected); assert.equal(exportResult.rows.length,1001);
    const plan=(await query(`explain (analyze, buffers, format json) ${planSql}`,params)).rows[0]['QUERY PLAN'][0];
    const nodes=[];
    function collect(node) {
      nodes.push({node:node['Node Type'],relation:node['Relation Name'],rows:node['Actual Rows'],loops:node['Actual Loops'],
        elapsedMs:Math.round((node['Actual Total Time']??0)*(node['Actual Loops']??0)),sharedHits:node['Shared Hit Blocks']});
      for (const child of node.Plans??[]) collect(child);
    }
    collect(plan.Plan);
    console.log(JSON.stringify({volume:hi+1,rows:first.total,elapsedMs:Math.round(performance.now()-start),
      explainExecutionMs:plan['Execution Time'],explainPlanningMs:plan['Planning Time'],
      nodes:nodes.sort((a,b)=>b.elapsedMs-a.elapsedMs).slice(0,8)}));
  }
  await query(await file('supabase/rollback/20261229120000_contacts_history_read_1091.sql'));
  assert.equal((await query("select to_regprocedure('public.contacts_history_list_1091(text,text,text,text,integer,integer,boolean,text,text,text,text)') is null ok")).rows[0].ok,true);
  console.log('Synthetic PostgreSQL Contacts checks completed.');
} finally { await pool.end(); }
