import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {performance} from 'node:perf_hooks';
import pg from 'pg';

const volume=Number(process.env.CONTACTS_BENCH_VOLUME);
const scenarioGroup=process.env.CONTACTS_BENCH_GROUP ?? 'all';
if (process.env.GITHUB_ACTIONS!=='true' || process.env.OKADO_CONTACTS_CI!=='true' ||
    process.env.PGHOST!=='127.0.0.1' || process.env.PGDATABASE!=='okado_contacts_benchmark_ci' ||
    ![1000,10000,100000,300000].includes(volume) ||
    !['all','list','page','search','export'].includes(scenarioGroup)) throw new Error('Dedicated synthetic CI benchmark required');
const options={host:'127.0.0.1',port:Number(process.env.PGPORT),user:process.env.PGUSER,
  password:process.env.PGPASSWORD,database:process.env.PGDATABASE};
const pool=new pg.Pool({...options,max:2});
const file=path=>readFile(new URL(`../../../${path}`,import.meta.url),'utf8');
const query=(text,values)=>pool.query(text,values);
const params=['user-a','wa','site-a','',1,25,true,null,'all','all','recent'];
const rpc='select public.contacts_history_list_1091($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) result';
const set=(changes)=>Object.assign([...params],changes);
const scenarios=[
  ['liste',params],['pagination',set({4:2})],['recherche',set({3:'synthetic-10'})],
  ['ancien_prenom',set({3:'Jean-Pierre'})],['detail',set({7:'legacy:a1'})],['export_1000',set({5:1001})],
];
function median(values){const sorted=[...values].sort((a,b)=>a-b);return sorted[Math.floor(sorted.length/2)];}
function rounded(n){return Math.round(n*10)/10;}
function comparable(row){
  if(!row?.result)return row;
  const {loyaltyIncomplete,...result}=row.result;
  assert.equal(loyaltyIncomplete,false);
  return {...row,result};
}
function bodyOf(sql){
  let body=sql.match(/as \$\$\s*(with permitted[\s\S]*?)\$\$;/i)?.[1];
  assert.ok(body);
  ['p_user','p_workspace','p_location','p_query','p_page','p_limit','p_crm_verified','p_anchor','p_source','p_marketing','p_sort'].forEach((name,index)=>{
    body=body.replace(new RegExp(`\\b${name}\\b`,'g'),()=>`$${index+1}`);
  });
  return body;
}
function indicatorsSql(body){
  const marker='\nselect jsonb_build_object(';
  const i=body.lastIndexOf(marker); assert.ok(i>0);
  return body.slice(0,i)+'\nselect count(*)::int as contacts, coalesce(sum(participations),0) as participations from filtered';
}
function summarizePlan(root){
  const nodes=[];
  function walk(n){nodes.push({type:n['Node Type'],relation:n['Relation Name'],join:n['Join Type'],
    rows:n['Actual Rows'],loops:n['Actual Loops'],removed:n['Rows Removed by Join Filter'],
    totalMs:rounded((n['Actual Total Time']??0)*(n['Actual Loops']??0)),
    tempRead:n['Temp Read Blocks'],tempWritten:n['Temp Written Blocks']});for(const child of n.Plans??[])walk(child);}
  walk(root);
  return {slowest:[...nodes].sort((a,b)=>b.totalMs-a.totalMs).slice(0,12),
    scansAndJoins:nodes.filter(node=>/scan|join|sort|loop|hash/i.test(node.type))};
}

// Compare the page sort inside the isolated benchmark before proposing
// any production SQL change. Keep the same filters, counts and order.
async function compareB2PageSort(migration, scope) {
  const name = "contacts_projection_b2_list_1091";
  const variant = name + "_page_benchmark";
  const memoryVariant = name + "_memory_benchmark";
  const declaration = migration.match(/create (?:or replace )?function public\.contacts_projection_b2_list_1091\([\s\S]*?\n\$\$;/)?.[0];
  assert.ok(declaration);
  const oldPage = /\), page_rows as materialized \(\s*select \*,row_number\(\) over\(order by([\s\S]+?)\) as sort_rank\s*from filtered order by sort_rank limit p_limit offset \(p_page-1\)\*p_limit\n\), page_cards as \(/;
  assert.ok(oldPage.test(declaration));
  const alternative = declaration.replace(name, variant).replace(oldPage, (_page, keys) => `), selected_page as materialized (
    select * from filtered order by${keys} limit p_limit offset (p_page-1)*p_limit
  ), page_rows as materialized (
    select *, row_number() over(order by${keys}) as sort_rank from selected_page
  ), page_cards as (`);
  await query(alternative);
  const memoryAlternative = alternative.replace(variant, memoryVariant).replace(" as $$", () => " set work_mem='24MB' as $$");
  assert.notEqual(memoryAlternative, alternative.replace(variant, memoryVariant));
  await query(memoryAlternative);
  await query(`revoke all on function public.${variant}(text,text,text,text,integer,integer,text,text,text,uuid) from public,anon,authenticated,service_role`);
  await query(`revoke all on function public.${memoryVariant}(text,text,text,text,integer,integer,text,text,text,uuid) from public,anon,authenticated,service_role`);

  const statement = reader => `select public.${reader}('user-a','wa','site-a',$1,$2,$3,$4,'all',$5,$6) result`;
  const scenarios = [
    ["liste", "", 1, 25, "all", "recent"],
    ["pagination", "", 2, 25, "all", "recent"],
    ["recherche", "synthetic-10", 1, 25, "all", "recent"],
    ["ancien_prenom", "Jean-Pierre", 1, 25, "manual", "name"],
    ["export_1000", "", 1, 1000, "all", "recent"],
    ...["first", "participations", "gains"].map(sort => ["tri_" + sort, "", 2, 25, "all", sort]),
  ];
  for (const [operation, ...params] of scenarios) {
    const read = async reader => {
      const start = performance.now();
      const { result } = (await query(statement(reader), [...params, scope])).rows[0];
      return { result, duration: performance.now() - start };
    };
    const readers = [name, variant, memoryVariant];
    const timings = new Map(readers.map(reader => [reader, []]));
    for (let iteration = 0; iteration < 7; iteration++) {
      const start = iteration % readers.length;
      const results = new Map();
      for (const reader of [...readers.slice(start), ...readers.slice(0, start)]) {
        const output = await read(reader);
        results.set(reader, output.result);
        if (iteration > 1) timings.get(reader).push(output.duration);
      }
      assert.equal(results.get(name).ready, true);
      assert.deepEqual(results.get(name), results.get(variant), operation);
      assert.deepEqual(results.get(name), results.get(memoryVariant), operation);
    }
    const p75 = times => [...times].sort((a,b) => a-b)[Math.ceil(times.length * 0.75) - 1];
    const baselineTimes = timings.get(name);
    for (const [label, candidate] of [["projection_b2_page_first", variant], ["projection_b2_page_first_24mb", memoryVariant]]) {
      const candidateTimes = timings.get(candidate);
      console.log(JSON.stringify({volume,variant:label,operation,samples:baselineTimes.length,
        baselineMedianMs:rounded(median(baselineTimes)),candidateMedianMs:rounded(median(candidateTimes)),
        baselineP75Ms:rounded(p75(baselineTimes)),candidateP75Ms:rounded(p75(candidateTimes))}));
    }
  }
}

try {
  assert.equal((await query('select current_database() name')).rows[0].name,'okado_contacts_benchmark_ci');
  assert.equal((await query("select count(*)::int n from pg_tables where schemaname='public'")).rows[0].n,0);
  await query(await file('apps/web-app/src/lib/fixtures/contacts-history-1091-synthetic.sql'));
  const metrics=await file('supabase/migrations/20261211120000_pre_game_contacts_and_visits_981.sql');
  const view=metrics.match(/create or replace view public\.campaign_participations[\s\S]*?grant select on public\.campaign_participations to service_role;/i)?.[0];
  const consent=await file('supabase/migrations/20261220180000_crm_consent_1033.sql');
  const consentView=consent.match(/create view public\.crm_consent_preferences[\s\S]*?grant select on public\.crm_consent_preferences to service_role;/i)?.[0];
  assert.ok(view && consentView);await query(view);await query(consentView);
  const variants=[['avant',await file('apps/web-app/src/lib/fixtures/contacts-history-1091-before.sql')],
    ['apres',await file('supabase/migrations/20261229190000_contacts_history_read_1091.sql')]];
  const rollback=await file('supabase/rollback/20261229190000_contacts_history_read_1091.sql');
  // Independent expected detail from the baseline before unrelated volume is
  // added. This remains a correctness assertion when the large baseline is
  // censored by the explicit query timeout below.
  let baselineDetail;
  if (volume===300000 && scenarioGroup==='search') {
    await query(variants[0][1]);
    baselineDetail=(await query(rpc,set({7:'legacy:a1'}))).rows[0];
    await query(rollback);
  }
  await query(`insert into leads(id,campaign_id,first_name,email,created_at,status)
    select 'bench-'||n,'game-a','Nom synthétique','synthetic-'||(n/10)||'@example.test',
      '2026-01-01'::timestamptz,'lost' from generate_series(0,$1::int-1) n`,[volume]);
  await query('analyze leads; analyze campaign_events; analyze campaigns');
  const version=(await query("select version() as version, current_setting('jit') as jit, current_setting('work_mem') as work_mem")).rows[0];
  console.log(JSON.stringify({volume,scenarioGroup,environment:version,cache:'new sessions and warm sessions; OS/shared cache not flushed',coldSessions:3,warmSamples:5}));
  const expected=new Map();
  for(const [variant,sql] of variants){
    await query(sql); const body=bodyOf(sql), allOperations=[...scenarios,['indicateurs',params]];
    const groups={all:['liste','pagination','recherche','ancien_prenom','detail','export_1000','indicateurs'],
      list:['liste'],page:['pagination'],search:['recherche','ancien_prenom','detail','indicateurs'],export:['export_1000']};
    const operations=allOperations.filter(([name])=>groups[scenarioGroup].includes(name));
    for(const [name,args] of operations){
      const statement=name==='indicateurs'?indicatorsSql(body):rpc;
      const cold=[],warm=[];let result;
      if (volume===300000 && variant==='avant' && name==='detail') {
        const client=new pg.Client(options);await client.connect();
        try {
          await client.query("set statement_timeout='30s'");
          try {await client.query(statement,args);}
          catch(error) {
            if (error.code!=='57014') throw error;
            expected.set(name,baselineDetail);
            console.log(JSON.stringify({volume,variant,operation:name,timeoutMs:30000,
              comparison:'censored; optimized detail must match baseline fixture before unrelated volume'}));
            continue;
          }
        } finally {await client.end();}
      }
      for(let i=0;i<3;i++){
        const client=new pg.Client(options);await client.connect();
        try {const start=performance.now();result=(await client.query(statement,args)).rows[0];cold.push(performance.now()-start);}
        finally {await client.end();}
      }
      const client=await pool.connect();
      try {for(let i=0;i<5;i++){const start=performance.now();result=(await client.query(statement,args)).rows[0];warm.push(performance.now()-start);}}
      finally {client.release();}
      if(variant==='avant')expected.set(name,result);else assert.deepEqual(comparable(result),expected.get(name),`Mismatch for ${name}`);
      warm.sort((a,b)=>a-b);
      console.log(JSON.stringify({volume,variant,operation:name,coldSessionMs:cold.map(rounded),coldSessionMedianMs:rounded(median(cold)),
        medianMs:rounded(median(warm)),p95IndicativeMs:rounded(warm[Math.ceil(warm.length*0.95)-1]),samples:warm.length}));
    }
    if (scenarioGroup==='all' || scenarioGroup==='list') {
      const planClient=await pool.connect();
      try {
        for(const jit of ['on','off']) {
          await planClient.query(`set jit=${jit}`);
          const plan=(await planClient.query(`explain (analyze,buffers,format json) ${body}`,params)).rows[0]['QUERY PLAN'][0];
          console.log(JSON.stringify({volume,variant,jit,plan:{executionMs:rounded(plan['Execution Time']),
            planningMs:rounded(plan['Planning Time']),jitMs:plan.JIT?.Timing?.Total,nodes:summarizePlan(plan.Plan)}}));
        }
      } finally {await planClient.query('reset jit');planClient.release();}
    }
    await query(rollback);
  }
  if (scenarioGroup==='all' || scenarioGroup==='list') {
    // Measure the real candidate reader against bulk-loaded synthetic source
    // rows. This deliberately does not claim to measure initialization,
    // refresh latency, real proof, detail or export.
    await query(variants[1][1]);
    await query(await file('supabase/migrations/20261229210000_contacts_projection_queue_1091.sql'));
    await query(await file('supabase/migrations/20261229220000_contacts_projection_storage_1091.sql'));
    await query(await file('supabase/migrations/20261229230000_contacts_projection_lead_ingest_1091.sql'));
    const projectionMigration=await file('supabase/migrations/20261229240000_contacts_projection_reader_1091.sql');
    await query(projectionMigration);
    await query(await file('supabase/migrations/20261229260000_contacts_projection_wake_1091.sql'));
    await query('update contacts_projection_capture_1091 set enabled=true');
    await query('create or replace function public.contacts_projection_readiness_1091(p_workspace text,p_location text) returns boolean language sql stable as $$ select true $$');
    await query("insert into contacts_projection_bootstrap_1091(workspace_id,location_id,scan_complete) values ('wa','site-a',true)");
    await query(`insert into contacts_projection_sources_1091(workspace_id,location_id,source_kind,source_id,group_key,source_revision,source_at,first_name,email,source_parent_id)
      select 'wa','site-a','lead',l.id,case when public.contacts_history_email_1091(l.email) is null then 'source:legacy:'||l.id
        else 'email:'||public.contacts_history_email_1091(l.email) end,1,l.created_at,l.first_name,l.email,l.campaign_id
      from leads l join campaigns c on c.id=l.campaign_id and c.merchant_id='site-a'
      where not exists(select 1 from archived_leads a where a.id=l.id);
      insert into contacts_projection_groups_1091(workspace_id,location_id,group_key,email,first_name,first_source_at,last_source_at,source_count,participation_count,prize_count)
      select s.workspace_id,s.location_id,s.group_key,(array_agg(s.email order by s.source_at desc,s.source_id desc))[1],
        (array_agg(btrim(s.first_name) order by s.source_at desc,s.source_id desc) filter(where length(btrim(coalesce(s.first_name,'')))>0))[1],
        min(s.source_at),max(s.source_at),count(*),count(*) filter(where not l.contact_pending),count(*) filter(where l.prize_id is not null)
      from contacts_projection_sources_1091 s join leads l on l.id=s.source_id
      group by s.workspace_id,s.location_id,s.group_key;
      analyze contacts_projection_sources_1091; analyze contacts_projection_groups_1091;`);
    // The bulk fixture uses revision 1 without consuming the real queue
    // sequence; advance it so a later synthetic event is newer than the load.
    await query("select setval('public.contacts_projection_revision_1091',1,true)");
    const projected='select public.contacts_projection_list_1091($1,$2,$3,$4,$5,$6) result';
    const checks=[['liste',['user-a','wa','site-a','',1,25]],['pagination',['user-a','wa','site-a','',2,25]],
      ['recherche',['user-a','wa','site-a','synthetic-10',1,25]],['ancien_prenom',['user-a','wa','site-a','Jean-Pierre',1,25]]];
    for (const [operation,args] of checks) {
      const cold=[],warm=[];let result;
      for(let i=0;i<3;i++){const client=new pg.Client(options);await client.connect();try{const start=performance.now();result=(await client.query(projected,args)).rows[0].result;cold.push(performance.now()-start);}finally{await client.end();}}
      for(let i=0;i<5;i++){const start=performance.now();result=(await query(projected,args)).rows[0].result;warm.push(performance.now()-start);}
      assert.equal(result.ready,true);assert.equal(result.authorized,true);assert.equal(result.crmIncomplete,true);
      if(operation==='liste')assert.equal(result.total,expected.get('liste').result.total);
      if(operation==='ancien_prenom'){assert.equal(result.total,1);assert.equal(result.rows[0].firstName,'Jean');}
      warm.sort((a,b)=>a-b);
      console.log(JSON.stringify({volume,variant:'projection_candidate',operation,fixture:'bulk synthetic; no production witness or initialization measurement',
        coldSessionMs:cold.map(rounded),coldSessionMedianMs:rounded(median(cold)),medianMs:rounded(median(warm)),
        p95IndicativeMs:rounded(warm[Math.ceil(warm.length*0.95)-1]),samples:warm.length}));
    }
    const plan=(await query(`explain (analyze,buffers,format json) ${projected}`,['user-a','wa','site-a','',1,25])).rows[0]['QUERY PLAN'][0];
    console.log(JSON.stringify({volume,variant:'projection_candidate',operation:'liste_plan',executionMs:rounded(plan['Execution Time']),
      note:'SQL function boundary; detailed internal plan not exposed by this explain'}));
    let projectionBody=projectionMigration.match(/as \$\$\s*(with permitted[\s\S]*?)\$\$;/i)?.[1];assert.ok(projectionBody);
    ['p_user','p_workspace','p_location','p_query','p_page','p_limit'].forEach((name,index)=>{
      projectionBody=projectionBody.replace(new RegExp(`\\b${name}\\b`,'g'),()=>`$${index+1}`);
    });
    const detailPlan=(await query(`explain (analyze,buffers,format json) ${projectionBody}`,['user-a','wa','site-a','',1,25])).rows[0]['QUERY PLAN'][0];
    console.log(JSON.stringify({volume,variant:'projection_candidate',operation:'liste_plan_interne',executionMs:rounded(detailPlan['Execution Time']),
      planningMs:rounded(detailPlan['Planning Time']),nodes:summarizePlan(detailPlan.Plan)}));
    const directWake=[];
    for(let i=0;i<5;i++) {
      const name=`Nom synthétique actualisé ${i}`;
      const start=performance.now();
      await query("update leads set first_name=$1 where id='bench-0'",[name]);
      const tick=(await query("select public.contacts_projection_tick_1091('site-a',1,1) result")).rows[0].result;
      assert.equal(tick.status,'progress');assert.equal(tick.processed,1);
      assert.equal((await query("select first_name from contacts_projection_sources_1091 where source_kind='lead' and source_id='bench-0'")).rows[0].first_name,name);
      directWake.push(performance.now()-start);
    }
    directWake.sort((a,b)=>a-b);
    console.log(JSON.stringify({volume,variant:'projection_candidate',operation:'mise_a_jour_tick_direct',samples:directWake.length,
      medianMs:rounded(median(directWake)),p95IndicativeMs:rounded(directWake[Math.ceil(directWake.length*0.95)-1]),
      note:'synthetic committed change followed immediately by direct tick; excludes after scheduling and queue delays'}));
    // Measure committed game fact -> transactional capture -> actual worker ->
    // projected list, including a simulated interruption before the worker.
    // This is a PostgreSQL-path measurement, not an HTTP or scheduler SLA.
    const availability=[];
    for(let i=0;i<3;i++) {
      const id=`freshness-${i}`,email=`freshness-${i}@example.test`;
      const start=performance.now();
      await query("insert into leads(id,campaign_id,first_name,email,created_at,status) values($1,'game-a','Recette fictive',$2,now(),'lost')",[id,email]);
      const blocked=(await query(projected,['user-a','wa','site-a',email,1,25])).rows[0].result;
      assert.equal(blocked.ready,false);assert.equal(blocked.total,0);
      const tick=(await query("select public.contacts_projection_tick_1091('site-a',1,1) result")).rows[0].result;
      assert.equal(tick.status,'progress');assert.equal(tick.processed,1);
      const displayed=(await query(projected,['user-a','wa','site-a',email,1,25])).rows[0].result;
      availability.push(performance.now()-start);
      assert.equal(displayed.ready,true);assert.equal(displayed.total,1);
      assert.equal(displayed.rows[0].email,email);assert.equal(displayed.rows[0].participations,1);
      const dynamic=(await query(rpc,set({3:email}))).rows[0].result;
      assert.equal(dynamic.total,displayed.total);assert.equal(dynamic.participations,displayed.participations);
      const denied=(await query(projected,['user-b','wb','site-a',email,1,25])).rows[0].result;
      assert.equal(denied.authorized,false);assert.equal(denied.total,0);
    }
    // B1 uses the same bulk fixture, with the representative references that
    // the real ingestion worker writes for each group.
    await query(`update contacts_projection_groups_1091 g set
      representative_id=(select 'legacy:'||s.source_id from contacts_projection_sources_1091 s
        where s.workspace_id=g.workspace_id and s.location_id=g.location_id and s.group_key=g.group_key
        order by s.source_at desc,s.source_id desc limit 1),
      first_participation_at=case when participation_count>0 then first_source_at end,
      last_participation_at=case when participation_count>0 then last_source_at end`);
    await query(await file('supabase/migrations/20261229290000_contacts_projection_crm_queue_1091.sql'));
    await query(await file('supabase/migrations/20261230010000_contacts_projection_b1_list_1091.sql'));
    await query(`insert into customer_scopes values ('00000000-0000-4000-8000-000000000101','wa','active');
      insert into customer_scope_locations values ('00000000-0000-4000-8000-000000000101','wa','site-a','2020-01-01',null);
      insert into crm_contacts values ('00000000-0000-4000-8000-000000000102','wa','00000000-0000-4000-8000-000000000101','manual',now());
      insert into crm_contact_points values ('00000000-0000-4000-8000-000000000103','wa','00000000-0000-4000-8000-000000000101','00000000-0000-4000-8000-000000000102','email','person@example.test');
      select public.contacts_projection_tick_1091('site-a',100,20)`);
    const b1Sql="select public.contacts_projection_b1_list_1091('user-a','wa','site-a',$1,$2,25,$3,'all','recent') result";
    for (const [operation,input] of [['liste',['',1,'all']],['pagination',['',2,'all']],['ancien_prenom',['Jean-Pierre',1,'manual']]]) {
      const cold=[],warm=[];
      const measure=async(client,times)=>{
        const start=performance.now();
        const result=(await client.query(b1Sql,input)).rows[0].result;
        times.push(performance.now()-start);
        assert.equal(result.ready,true);assert.equal(result.crmIncomplete,false);
        if(operation==='ancien_prenom') assert.deepEqual(result.rows[0].sourceTypes,['game','manual']);
      };
      for(let i=0;i<3;i++){const client=new pg.Client(options);await client.connect();try{await measure(client,cold);}finally{await client.end();}}
      for(let i=0;i<5;i++) await measure(pool,warm);
      console.log(JSON.stringify({volume,variant:'projection_b1',operation,coldSessionMedianMs:rounded(median(cold)),
        medianMs:rounded(median(warm)),p95IndicativeMs:rounded(Math.max(...warm)),samples:warm.length}));
    }
    let leadCheck=projectionMigration.match(/set enable_nestloop=off set jit=off set work_mem='24MB' as \$\$([\s\S]*?)\$\$;/i)?.[1];
    assert.ok(leadCheck);
    leadCheck=leadCheck.replace(/\bp_workspace\b/g,'$1').replace(/\bp_location\b/g,'$2');
    const planSession=await pool.connect();
    try {
      await planSession.query('begin');await planSession.query("set local enable_nestloop=off; set local jit=off; set local work_mem='24MB'");
      const measured=(await planSession.query(`explain (analyze,buffers,format json) ${leadCheck}`,['wa','site-a'])).rows[0]['QUERY PLAN'][0];
      console.log(JSON.stringify({volume,variant:'projection_b1',operation:'coherence_plan',executionMs:rounded(measured['Execution Time']),
        planningMs:rounded(measured['Planning Time']),nodes:summarizePlan(measured.Plan)}));
    } finally {await planSession.query('rollback');planSession.release();}
    if (volume >= 100000) {
      const sc='00000000-0000-4000-8000-000000000101';
      const measureInsert=async()=>{
        const client=await pool.connect();const elapsed=[];
        try {
          for(let index=0;index<5;index++){
            await client.query('begin');
            const start=performance.now();
            await client.query("insert into leads(id,campaign_id,first_name,email,created_at,status) values ('b2-insert-cost','game-a','Fictif','benchmark@example.test',now(),'lost')");
            elapsed.push(performance.now()-start);
            await client.query('rollback');
          }
        } finally {await client.query('rollback');client.release();}
        return rounded(median(elapsed));
      };
      const insertBefore=await measureInsert();
      await query(`alter table crm_contacts alter column id set default gen_random_uuid(), alter column created_at set default now();
        alter table crm_contact_points alter column id set default gen_random_uuid(),
        add constraint crm_contact_points_kind_check check (kind='email');`);
      await query(await file('supabase/migrations/20261230110000_contacts_manual_editor_b2.sql'));
      await query(await file('apps/web-app/src/lib/fixtures/contacts-loyalty-b2-synthetic.sql'));
      const b2Migration=await file('supabase/migrations/20261230111000_contacts_loyalty_reader_b2.sql');
      await query(b2Migration);
      const presentation=await file('supabase/migrations/20270102120000_contacts_loyalty_presentation_groups.sql');
      await query(presentation);
      await query(`insert into public.loyalty_identities values ('00000000-0000-4000-8000-000000000104','wa','${sc}','person@example.test',now());
        insert into public.loyalty_identity_contacts_1058 values ('wa','${sc}','00000000-0000-4000-8000-000000000104','00000000-0000-4000-8000-000000000102');
        insert into public.loyalty_programs_1051 values ('00000000-0000-4000-8000-000000000105','wa','${sc}',true,10,'{"reward":"Fictif"}');
        insert into public.loyalty_program_sites_1051 values ('wa','${sc}','00000000-0000-4000-8000-000000000105','site-a',true,true);`);
      const b2List="select public.contacts_projection_b2_list_1091('user-a','wa','site-a',$1,$2,$3,$4,'all','recent',$5) result";
      const b2Detail="select public.contacts_history_detail_b2('user-a','wa','site-a',1,25,true,'legacy:a1','all',$1) result";
      const b2Scenarios=[
        ['liste',b2List,['',1,25,'all',sc]],['pagination',b2List,['',2,25,'all',sc]],
        ['recherche',b2List,['synthetic-10',1,25,'all',sc]],['ancien_prenom',b2List,['Jean-Pierre',1,25,'manual',sc]],
        ['detail',b2Detail,[sc]],['export_1000',b2List,['',1,1000,'all',sc]],
      ];
      for (const [operation,statement,values] of b2Scenarios) {
        const cold=[],warm=[];
        const measure=async(client,times)=>{
          const start=performance.now();
          const result=(await client.query(statement,values)).rows[0].result;
          times.push(performance.now()-start);
          if (operation==='detail') {assert.equal(result.detailProjected,true);assert.equal(result.rows[0].participations,2);}
          else assert.equal(result.ready,true);
          if (operation==='export_1000') assert.equal(result.rows.length,1000);
          if (operation==='ancien_prenom') assert.deepEqual(result.rows[0].sourceTypes,['game','manual','loyalty']);
        };
        for(let i=0;i<3;i++){const client=new pg.Client(options);await client.connect();try{await measure(client,cold);}finally{await client.end();}}
        for(let i=0;i<5;i++) await measure(pool,warm);
        console.log(JSON.stringify({volume,variant:'projection_b2',operation,coldSessionMedianMs:rounded(median(cold)),
          medianMs:rounded(median(warm)),p95IndicativeMs:rounded(Math.max(...warm)),samples:warm.length}));
      }
      if (volume === 300000 && scenarioGroup === 'list') {
        await compareB2PageSort(presentation, sc);
        // Same rows, connection pool and B2 reader for both source comparisons.
        await query(`create schema crm_source_recovery;
          create table crm_source_recovery.erasure(source_token text primary key,observed boolean);
          create function crm_source_recovery.contacts_covered(text) returns boolean language sql stable as 'select true';`);
        const recovery=await file('supabase/migrations/20261231120000_crm_source_recovery_1098.sql');
        const keyDefinition=recovery.match(/^create function crm_source_recovery\.source_key\([\s\S]+?^\$\$;/m)?.[0];
        assert.ok(keyDefinition);
        await query(keyDefinition);
        const source=await file('supabase/migrations/20261231121000_contacts_source_recovery_1098.sql');
        const prior=source.match(/^create or replace function public\.contacts_projection_leads_current_1091\([\s\S]+?^\$\$;/m)?.[0];
        assert.ok(prior);
        const versions=[prior, `
create or replace function public.contacts_projection_leads_current_1091(p_workspace text, p_location text)
returns boolean language sql stable set search_path = pg_catalog, public
set enable_nestloop = off set jit = off set work_mem = '24MB' as $$
  select crm_source_recovery.contacts_covered(p_workspace) and not exists (
    select 1 from crm_source_recovery.erasure e
    cross join lateral (
      select 1 from public.contacts_projection_sources_1091 s
      where s.workspace_id = p_workspace and s.location_id = p_location and s.source_kind = 'lead'
        and crm_source_recovery.source_key(s.source_id, s.source_at) = e.source_token
      limit 1
    ) blocked where e.observed
  ) and not exists (
    select 1 from public.contacts_projection_sources_1091 s
    left join public.leads l on l.id=s.source_id
    left join public.campaigns c on c.id=l.campaign_id and c.merchant_id=p_location
    left join public.archived_leads a on a.id=l.id
    where s.workspace_id=p_workspace and s.location_id=p_location and s.source_kind='lead'
      and (l.id is null or c.id is null or a.id is not null
        or l.campaign_id is distinct from s.source_parent_id
        or l.first_name is distinct from s.first_name or l.email is distinct from s.email
        or l.created_at is distinct from s.source_at or not isfinite(l.created_at) or btrim(l.id)='')
  )
$$;
`];
        for (const [operation,statement,values] of b2Scenarios.slice(0,3)) {
          const samples=[[],[]];
          for(let index=0;index<4;index++){
            const outputs=[];
            for(const version of index%2===0?[0,1]:[1,0]){
              await query(versions[version]);
              const start=performance.now();
              outputs[version]=(await query(statement,values)).rows[0].result;
              if(index>0) samples[version].push(performance.now()-start);
            }
            assert.equal(outputs[0].ready,true);
            assert.deepEqual(outputs[0],outputs[1]);
          }
          console.log(JSON.stringify({volume,variant:'contacts_source_comparison_ab',operation,
            previousMedianMs:rounded(median(samples[0])),candidateMedianMs:rounded(median(samples[1]))}));
        }
      }
      console.log(JSON.stringify({volume,variant:'projection_b2',operation:'coût_insertion_lead',beforeMs:insertBefore,
        afterMs:await measureInsert(),samples:5,fixture:'single synthetic lead insert with capture; full game duration excluded'}));
    }
    availability.sort((a,b)=>a-b);
    console.log(JSON.stringify({volume,variant:'projection_candidate',operation:'disponibilite_sql_apres_participation',samples:availability.length,
      medianMs:rounded(median(availability)),maxMs:rounded(availability.at(-1)),
      note:'committed insert, interruption check, direct worker and list; excludes HTTP and scheduler delays; synthetic readiness adapter'}));
  }
} finally {await pool.end();}
