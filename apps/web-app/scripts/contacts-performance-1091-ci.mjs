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
} finally {await pool.end();}
