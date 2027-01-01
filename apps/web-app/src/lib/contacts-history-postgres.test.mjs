import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { PGlite } from '@electric-sql/pglite';
import ts from 'typescript';
import { normalizeHistoricalEmail } from './crm-history-dry-run.mjs';

test('lecture historique filtrée et regroupée en SQL sans scope, avec refus intersite', async () => {
  const db = new PGlite();
  try {
    await db.exec(await readFile(new URL('./fixtures/contacts-history-1091-synthetic.sql', import.meta.url), 'utf8'));
    const metrics = await readFile(new URL('../../../../supabase/migrations/20261211120000_pre_game_contacts_and_visits_981.sql', import.meta.url), 'utf8');
    const view = metrics.match(/create or replace view public\.campaign_participations[\s\S]*?grant select on public\.campaign_participations to service_role;/i)?.[0];
    assert.ok(view);
    await db.exec(view);
    const consent = await readFile(new URL('../../../../supabase/migrations/20261220180000_crm_consent_1033.sql', import.meta.url), 'utf8');
    const consentView=consent.match(/create view public\.crm_consent_preferences[\s\S]*?grant select on public\.crm_consent_preferences to service_role;/i)?.[0];
    assert.ok(consentView);
    await db.exec(consentView);
    const pre = await readFile(new URL('../../../../scripts/precheck-contacts-history-read-1091.sql', import.meta.url), 'utf8');
    const post = await readFile(new URL('../../../../scripts/check-contacts-history-read-1091.sql', import.meta.url), 'utf8');
    const rollback = await readFile(new URL('../../../../supabase/rollback/20261229190000_contacts_history_read_1091.sql', import.meta.url), 'utf8');
    assert.ok(Object.values((await db.query(pre)).rows[0]).every(Boolean));
    const sql = await readFile(new URL('../../../../supabase/migrations/20261229190000_contacts_history_read_1091.sql', import.meta.url), 'utf8');
    const before = await readFile(new URL('./fixtures/contacts-history-1091-before.sql', import.meta.url), 'utf8');
    await db.exec(`insert into campaign_events values
      ('event-3','game-a','a2','game_played','{"sessionId":"session-2"}','2026-02-01T10:00:00Z'),
      ('event-4','game-a','a2','lead_created','{"sessionId":"session-2"}','2026-02-01T10:00:00Z');`);
    const equalityQuery = `select public.contacts_history_list_1091($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) result`;
    const comparable=result=>{const {loyaltyIncomplete,...value}=result;assert.equal(loyaltyIncomplete,false);return value;};
    const equalityArgs = [
      ['user-a','wa','site-a','',1,25,true,null,'all','all','recent'],
      ['user-a','wa','site-a','Jean-Pierre',1,25,true,null,'all','all','recent'],
      ['user-a','wa','site-a','',1,25,true,'legacy:a1','all','all','recent'],
      ['user-a','wa','site-b','',1,25,true,null,'all','all','recent'],
    ];
    await db.exec(before);
    const expected=[];
    for (const args of equalityArgs) expected.push((await db.query(equalityQuery,args)).rows[0].result);
    // Benchmark oracle: unrelated contacts must not alter this anchored
    // detail, even when the large baseline timing is censored by timeout.
    await db.exec('begin');
    await db.exec("insert into leads(id,campaign_id,first_name,email,created_at,status) select 'bench-'||n,'game-a','Nom synthétique','synthetic-'||(n/10)||'@example.test','2026-01-01'::timestamptz,'lost' from generate_series(0,999) n");
    assert.deepEqual((await db.query(equalityQuery,equalityArgs[2])).rows[0].result,expected[2]);
    await db.exec('rollback');
    await db.exec(rollback);
    await db.exec(sql);
    for (let i=0;i<equalityArgs.length;i++) assert.deepEqual(comparable((await db.query(equalityQuery,equalityArgs[i])).rows[0].result),expected[i]);
    await db.exec('begin');
    await db.exec("insert into leads(id,campaign_id,first_name,email,created_at,status) select 'bench-'||n,'game-a','Nom synthétique','synthetic-'||(n/10)||'@example.test','2026-01-01'::timestamptz,'lost' from generate_series(0,999) n");
    assert.deepEqual(comparable((await db.query(equalityQuery,equalityArgs[2])).rows[0].result),expected[2]);
    await db.exec('rollback');
    assert.ok(Object.values((await db.query(post)).rows[0]).every(Boolean));
    const cases = [' Alice@EXAMPLE.com ', 'a+b@example.test', 'a.b@example.test', 'bad', 'x..y@example.test', 'x@-bad.test', 'x@xn--name.test', 'X@example.test'];
    for (const value of cases) {
      const {rows:[row]} = await db.query('select public.contacts_history_email_1091($1) as value', [value]);
      assert.equal(row.value, normalizeHistoricalEmail(value.trim())?.canonical ?? null);
    }
    const query = `select public.contacts_history_list_1091($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) as result`;
    const call = async (...args) => (await db.query(query,[...args,true,null,'all','all','recent'])).rows[0].result;
    const result = await call('user-a','wa','site-a','',1,25);
    assert.equal(result.authorized,true);
    assert.equal(result.total,3);
    assert.equal(result.sources,4);
    const jean = result.rows.find(row => row.firstName === 'Jean');
    assert.equal(jean.sources,2);
    assert.equal(jean.participations,2);
    assert.equal(result.participations,2);
    assert.equal(jean.prizeSources,1);
    const detail1=(await db.query(query,['user-a','wa','site-a','',1,1,true,'legacy:a1','all','all','recent'])).rows[0].result;
    const detail2=(await db.query(query,['user-a','wa','site-a','',2,1,true,'legacy:a1','all','all','recent'])).rows[0].result;
    assert.equal(detail1.history[0].firstName,'Jean');
    assert.equal(detail2.history[0].firstName,'Jean-Pierre');
    assert.equal(detail1.history[0].campaignTitle,'Jeu');
    assert.equal(detail1.history[0].prizeLabel,'Récompense fictive');
    assert.equal((await db.query(query,['user-a','wa','site-a','',1,25,true,'legacy:b1','all','all','recent'])).rows[0].result.history.length,0);
    await db.exec('begin');
    await db.exec("insert into reward_email_deliveries values ('mail-sent','game-a','a2','2026-03-01'),('mail-not-sent','game-a','a1',null),('mail-other','game-b','b1','2026-03-01')");
    const sent=(await db.query(query,['user-a','wa','site-a','',1,25,true,'legacy:a1','all','all','recent'])).rows[0].result;
    assert.equal(sent.historyTotal,3);assert.equal(sent.history[0].kind,'email');assert.equal(sent.history[0].campaignTitle,'Jeu');
    assert.ok(!JSON.stringify(sent.history).includes('mail-not-sent'));assert.ok(!JSON.stringify(sent.history).includes('mail-other'));
    await db.exec("insert into archived_leads values ('a2')");
    const archived=(await db.query(query,['user-a','wa','site-a','',1,25,true,'legacy:a1','all','all','recent'])).rows[0].result;
    assert.ok(archived.history.every(event=>event.kind!=='email'));
    await db.exec('rollback');
    assert.equal((await call('user-a','wa','site-a','Jean-Pierre',1,25)).rows[0].firstName,'Jean');
    assert.deepEqual((await call('user-a','wa','site-b','',1,25)).rows,[]);
    assert.equal((await call('user-a','wa','site-b','',1,25)).authorized,false);
    // Exercise the real server adapter against SQL with a legacy Auth link
    // resolved by the existing email fallback. No scope or CRM read is needed.
    const calls=[];
    const deps={
      'server-only':{},
      '@/lib/loyalty-scope-server':{resolveLoyaltyContext:async()=>null},
      '@/lib/contacts-loyalty-card-b2':{parseProgramGroups:value=>value},
      '@/lib/billing':{assertMerchantBillingAccess:()=>{}},
      '@/lib/auth':{getAuthenticatedSession:async()=>({workspace:{id:'wa'},activeLocationId:'site-a',user:{id:'user-a',email:'fixture@example.test'}})},
      '@/lib/supabase-server':{createAppRouterSupabaseServerClient:async()=>({auth:{getUser:async()=>({error:null,data:{user:{email:'fixture@example.test',app_metadata:{}}}})}})},
      '@/lib/team-identity-server':{getVerifiedTeamMerchantUserId:async()=>null},
      '@/lib/supabase':{getSupabaseAdmin:()=>({rpc:async(name,p)=>{
        calls.push(p.p_crm_verified);
        const values=[p.p_user,p.p_workspace,p.p_location,p.p_query,p.p_page,p.p_limit,p.p_crm_verified,p.p_anchor,p.p_source,p.p_marketing,p.p_sort];
        try {return {data:(await db.query(query,values)).rows[0].result,error:null};} catch {return {data:null,error:{}};}
      }})},
    };
    deps['@/lib/crm-source-recovery-reader.mjs']={readCrmSourceRecoveryLease:async()=>null};
    deps['@/lib/contacts-pilot-server']={contactsSiteEnabled:()=>true,isContactsPilot:()=>false};
    deps['@/lib/customer-scope-server']={resolveContactsContext:async()=>null};
    deps['@/lib/contacts-recovery-rpc']={createContactsRecoveryRpc:async()=>deps['@/lib/supabase'].getSupabaseAdmin().rpc};
    const mod={exports:{}}, require=createRequire(import.meta.url);
    const server=ts.transpileModule(await readFile(new URL('./contacts-history-server.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
    vm.runInNewContext(server,{module:mod,exports:mod.exports,process:{env:{OKADO_CRM_UI_ENABLED:'true'}},require:name=>deps[name]??require(name)});
    const integrated=await mod.exports.readHistoricalContacts({q:'Jean-Pierre',page:1,perPage:25});
    assert.equal(integrated.total,1); assert.equal(integrated.rows[0].firstName,'Jean'); assert.deepEqual(calls,[false]);
    await db.exec(`insert into customer_scopes values ('00000000-0000-4000-8000-000000000001','wa','active');
      insert into customer_scope_locations values ('00000000-0000-4000-8000-000000000001','wa','site-a','2020-01-01',null);
      insert into crm_contacts values ('00000000-0000-4000-8000-000000000002','wa','00000000-0000-4000-8000-000000000001','manual','2026-04-01');
      insert into crm_contact_points values ('00000000-0000-4000-8000-000000000003','wa','00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002','email','person@example.test');
      insert into crm_consent_events(id,workspace_id,scope_id,contact_id,contact_point_id,purpose,action,notice_version,source,occurred_at,recorded_at) values ('00000000-0000-4000-8000-000000000004','wa','00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000003','marketing_email','opposed','v1','manual','2026-04-02','2026-04-02');`);
    const unified=await call('user-a','wa','site-a','',1,25);
    assert.equal(unified.total,3);
    assert.equal(unified.sources,5);
    assert.deepEqual(unified.rows.find(row=>row.firstName==='Jean').sourceTypes,['game','manual']);
    assert.equal(unified.rows.find(row=>row.firstName==='Jean').marketing,'opposed');
    const detailBeforeLoyalty=(await db.query(equalityQuery,equalityArgs[2])).rows[0].result;
    await db.exec(`insert into crm_contacts values
      ('00000000-0000-4000-8000-000000000008','wa','00000000-0000-4000-8000-000000000001','loyalty','2026-05-01'),
      ('00000000-0000-4000-8000-000000000009','wa','00000000-0000-4000-8000-000000000001','loyalty','2026-05-02');
      insert into crm_contact_points values
      ('00000000-0000-4000-8000-000000000010','wa','00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000008','email','person@example.test'),
      ('00000000-0000-4000-8000-000000000011','wa','00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000009','email','loyaltyonly@example.test');`);
    const protectedResult=await call('user-a','wa','site-a','',1,25);
    assert.equal(protectedResult.loyaltyIncomplete,true);assert.equal(protectedResult.total,unified.total);assert.equal(protectedResult.sources,unified.sources);
    assert.deepEqual(protectedResult.rows.find(row=>row.firstName==='Jean').sourceTypes,['game','manual']);
    assert.equal((await call('user-a','wa','site-a','loyaltyonly',1,25)).total,0);
    const protectedDetail=(await db.query(equalityQuery,equalityArgs[2])).rows[0].result;
    assert.equal(protectedDetail.historyTotal,detailBeforeLoyalty.historyTotal);
    await db.exec("delete from crm_contact_points where id in ('00000000-0000-4000-8000-000000000010','00000000-0000-4000-8000-000000000011'); delete from crm_contacts where id in ('00000000-0000-4000-8000-000000000008','00000000-0000-4000-8000-000000000009')");
    const crmEqualityArgs=[
      ['user-a','wa','site-a','',1,25,true,null,'manual','all','name'],
      ['user-a','wa','site-a','',1,25,true,null,'all','opposed','recent'],
      ['user-a','wa','site-a','',1,25,true,'crm:00000000-0000-4000-8000-000000000002:00000000-0000-4000-8000-000000000003','all','all','recent'],
      ['user-a','wa','site-a','',1,25,false,null,'all','all','recent'],
    ];
    const optimized=[];
    for (const args of crmEqualityArgs) optimized.push(comparable((await db.query(equalityQuery,args)).rows[0].result));
    await db.exec(rollback); await db.exec(before);
    for (let i=0;i<crmEqualityArgs.length;i++) assert.deepEqual((await db.query(equalityQuery,crmEqualityArgs[i])).rows[0].result,optimized[i]);
    await db.exec(rollback); await db.exec(sql);
    // #1043 is optional. Once its journal/links are present, this reader has
    // no independent freshness proof yet: suppress the historical segment,
    // and exclude the bridge projection before grouping, detail and counts.
    let bridgeMigration;
    try { bridgeMigration=await readFile(new URL('../../../../supabase/migrations/20261229170000_crm_history_bridge_1038.sql', import.meta.url),'utf8'); }
    catch (error) {
      if (error.code !== 'ENOENT') throw error;
      bridgeMigration=await readFile(new URL('./fixtures/crm-history-links-1038-696c9f7.sql',import.meta.url),'utf8');
    }
    const bridgeDdl=bridgeMigration.match(/create table public\.crm_history_links_1038 \([\s\S]*?grant select, insert, delete on public\.crm_history_links_1038 to service_role;/i)?.[0];
    assert.ok(bridgeDdl);
    await db.exec('create table public.crm_erasure_journal(revision bigint primary key)');
    await db.exec(bridgeDdl);
    await db.exec(`insert into public.crm_history_links_1038(workspace_id,scope_id,source_id,source_token,identity_token,location_id,occurred_at,contact_id)
      values ('wa','00000000-0000-4000-8000-000000000001','a1',repeat('a',64),repeat('b',64),'site-a','2026-01-01','00000000-0000-4000-8000-000000000002');
      insert into crm_contacts values ('00000000-0000-4000-8000-000000000006','wa','00000000-0000-4000-8000-000000000001','manual','2026-04-01');
      insert into crm_contact_points values ('00000000-0000-4000-8000-000000000007','wa','00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000006','email','independent@example.test');`);
    const bridgeBeforeErase=await call('user-a','wa','site-a','',1,25);
    assert.equal(bridgeBeforeErase.historicalIncomplete,true);
    assert.equal(bridgeBeforeErase.total,1);
    assert.equal(bridgeBeforeErase.sources,1);
    assert.equal(bridgeBeforeErase.rows[0].email,'independent@example.test');
    assert.equal((await call('user-a','wa','site-a','person@example.test',1,25)).total,0);
    const bridgeDetail=(await db.query(query,['user-a','wa','site-a','',1,25,true,'legacy:a1','all','all','recent'])).rows[0].result;
    assert.deepEqual(bridgeDetail.history,[]);
    const projectionDetail=(await db.query(query,['user-a','wa','site-a','',1,25,true,'crm:00000000-0000-4000-8000-000000000002:00000000-0000-4000-8000-000000000003','all','all','recent'])).rows[0].result;
    assert.deepEqual(projectionDetail.history,[]);
    // Simulate an erased projection while the historical lead still exists;
    // lack of coverage cannot make it reappear through the legacy source.
    await db.exec('insert into public.crm_erasure_journal values (1); delete from public.crm_history_links_1038');
    await db.exec("delete from crm_consent_events; delete from crm_contact_points; delete from crm_contacts");
    const afterErase=await call('user-a','wa','site-a','Jean',1,1);
    assert.equal(afterErase.historicalIncomplete,true);
    assert.equal(afterErase.total,0);
    assert.deepEqual(afterErase.rows,[]);
    assert.equal((await call('user-a','wa','site-b','',1,25)).authorized,false);
    // Restore the synthetic fixture for the remaining compatibility cases.
    await db.exec(`drop table public.crm_history_links_1038; drop table public.crm_erasure_journal;
      insert into crm_contacts values ('00000000-0000-4000-8000-000000000002','wa','00000000-0000-4000-8000-000000000001','manual','2026-04-01');
      insert into crm_contact_points values ('00000000-0000-4000-8000-000000000003','wa','00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002','email','person@example.test');
      insert into crm_consent_events(id,workspace_id,scope_id,contact_id,contact_point_id,purpose,action,notice_version,source,occurred_at,recorded_at) values ('00000000-0000-4000-8000-000000000004','wa','00000000-0000-4000-8000-000000000001','00000000-0000-4000-8000-000000000002','00000000-0000-4000-8000-000000000003','marketing_email','opposed','v1','manual','2026-04-02','2026-04-02');`);
    const withConsent=(await db.query(query,['user-a','wa','site-a','',1,25,true,'legacy:a1','all','all','recent'])).rows[0].result;
    assert.equal(withConsent.history.find(e=>e.kind==='consent').consentAction,'opposed');
    const withoutCrmDetail=(await db.query(query,['user-a','wa','site-a','',1,25,false,'legacy:a1','all','all','recent'])).rows[0].result;
    assert.equal(withoutCrmDetail.history.some(e=>e.kind==='consent'),false);
    const noCrm=(await db.query(query,['user-a','wa','site-a','',1,25,false,null,'all','all','recent'])).rows[0].result;
    assert.equal(noCrm.sources,4);
    assert.equal(noCrm.crmIncomplete,true);
    const opposed=(await db.query(query,['user-a','wa','site-a','',1,25,true,null,'all','opposed','recent'])).rows[0].result;
    assert.equal(opposed.total,1);
    assert.equal(opposed.participations,2);
    const manual=(await db.query(query,['user-a','wa','site-a','',1,25,true,null,'manual','all','name'])).rows[0].result;
    assert.equal(manual.total,1);
    await db.exec("insert into customer_scopes values ('00000000-0000-4000-8000-000000000005','wa','active'); insert into customer_scope_locations values ('00000000-0000-4000-8000-000000000005','wa','site-a','2020-01-01',null)");
    const ambiguous=await call('user-a','wa','site-a','',1,25);
    assert.equal(ambiguous.sources,4);
    assert.equal(ambiguous.crmIncomplete,true);
    await db.exec("delete from customer_scope_locations where scope_id='00000000-0000-4000-8000-000000000005'; delete from customer_scopes where id='00000000-0000-4000-8000-000000000005'");
    await db.exec("update merchant_workspace_memberships set role='cashier' where id='ma'");
    assert.equal((await call('user-a','wa','site-a','',1,25)).sources,4);
    await db.exec("update merchant_workspace_memberships set role='owner' where id='ma'");
    await db.exec("insert into customer_scope_locations values ('00000000-0000-4000-8000-000000000001','wa','former-site','2010-01-01','2011-01-01')");
    const inaccessible=await call('user-a','wa','site-a','',1,25);
    assert.equal(inaccessible.sources,4);
    assert.equal(inaccessible.crmIncomplete,true);
    await db.exec("delete from customer_scope_locations where location_id='former-site'");
    await db.exec('set role service_role');
    assert.equal((await call('user-a','wa','site-a','',1,25)).authorized,true);
    await assert.rejects(() => db.query("select public.contacts_history_email_1091('a@example.test')"));
    await db.exec('reset role');
    await db.exec("update merchant_workspace_memberships set status='suspended' where id='ma'");
    assert.equal((await call('user-a','wa','site-a','',1,25)).authorized,false);
    await db.exec("update merchant_workspace_memberships set status='active' where id='ma'");
    await db.exec(`insert into leads(id,campaign_id,first_name,email,created_at,prize_id,status)
      select 'fixture-' || n, 'game-a', 'Prénom', 'u' || (n / 10)::text || '@example.test',
        '2026-01-01'::timestamptz, null, 'lost'
      from generate_series(0,9999) n`);
    await db.exec('analyze leads; analyze campaign_events; analyze campaigns');
    const volume=await call('user-a','wa','site-a','',1,25);
    assert.equal(volume.total,1003);
    assert.equal(volume.sources,10005);
    assert.equal(volume.rows.length,25);
    const plan=await db.query(`explain (format json) ${query}`,['user-a','wa','site-a','',1,25,true,null,'all','all','recent']);
    assert.ok(plan.rows.length);
    if (process.env.OKADO_CONTACTS_PROFILE==='1') {
      // Only this in-memory synthetic fixture is reduced for a bounded plan analysis.
      await db.exec("delete from leads where id like 'fixture-%' and substring(id from 9)::integer >= 1000; analyze leads");
      let body=sql.match(/as \$\$\s*(with permitted[\s\S]*?)\$\$;/i)?.[1];
      assert.ok(body);
      ['p_user','p_workspace','p_location','p_query','p_page','p_limit','p_crm_verified','p_anchor','p_source','p_marketing','p_sort'].forEach((name,index)=>{
        body=body.replace(new RegExp(`\\b${name}\\b`,'g'),()=>`$${index+1}`);
      });
      const profiled=await db.query(`explain (analyze,format json) ${body}`,['user-a','wa','site-a','',1,25,true,null,'all','all','recent']);
      const nodes=[];
      function collect(node){nodes.push({node:node['Node Type'],relation:node['Relation Name'],join:node['Join Type'],rows:node['Actual Rows'],loops:node['Actual Loops'],ms:Math.round((node['Actual Total Time']??0)*(node['Actual Loops']??0))});for(const child of node.Plans??[])collect(child);}
      collect(profiled.rows[0]['QUERY PLAN'][0].Plan);
      console.log('Synthétique PGlite — temps cumulés des principaux nœuds :',JSON.stringify(nodes.sort((a,b)=>b.ms-a.ms).slice(0,8)));
      const loops=[];
      function collectLoops(node){if(node['Node Type']==='Nested Loop')loops.push({join:node['Join Type'],rows:node['Actual Rows'],loops:node['Actual Loops'],removed:node['Rows Removed by Join Filter'],ms:Math.round((node['Actual Total Time']??0)*(node['Actual Loops']??0)),children:(node.Plans??[]).map(child=>({node:child['Node Type'],rows:child['Actual Rows'],loops:child['Actual Loops']}))});for(const child of node.Plans??[])collectLoops(child);}
      collectLoops(profiled.rows[0]['QUERY PLAN'][0].Plan);
      console.log('Synthétique PGlite — jointures imbriquées :',JSON.stringify(loops));
    }
    const {rows:[acl]} = await db.query(`select
      has_function_privilege('anon','public.contacts_history_list_1091(text,text,text,text,integer,integer,boolean,text,text,text,text)','execute') as anon,
      has_function_privilege('authenticated','public.contacts_history_list_1091(text,text,text,text,integer,integer,boolean,text,text,text,text)','execute') as authenticated,
      has_function_privilege('service_role','public.contacts_history_list_1091(text,text,text,text,integer,integer,boolean,text,text,text,text)','execute') as service`);
    assert.deepEqual(acl,{anon:false,authenticated:false,service:true});
    await db.exec(rollback);
    assert.ok(Object.values((await db.query(pre)).rows[0]).every(Boolean));
  } finally { await db.close(); }
});
