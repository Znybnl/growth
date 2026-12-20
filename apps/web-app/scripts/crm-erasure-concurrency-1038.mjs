import { randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { setTimeout as delay } from 'node:timers/promises';

// Real independent PostgreSQL sessions; disposable local database only.
// Never pass a connection string or password as a process argument or log it.
let connection;
try { connection = new URL(process.env.P103_TEST_DATABASE_URL ?? ''); } catch { throw new Error('Local test database configuration required'); }
if (!['postgres:','postgresql:'].includes(connection.protocol) || connection.hostname !== '127.0.0.1' || connection.pathname !== '/okado_p103_test' || connection.search || connection.hash || !connection.username || !/^\d{1,5}$/.test(connection.port || '5432') || Number(connection.port || '5432') > 65535) throw new Error('Only 127.0.0.1/okado_p103_test without URL options is allowed');
const baseEnv = Object.fromEntries(Object.entries(process.env).filter(([name]) => !/^PG/i.test(name) && name !== 'P103_TEST_DATABASE_URL'));
Object.assign(baseEnv,{PGHOST:'127.0.0.1',PGPORT:connection.port || '5432',PGDATABASE:'okado_p103_test',PGUSER:decodeURIComponent(connection.username),PGPASSWORD:decodeURIComponent(connection.password)});
const suffix = randomUUID();
const workspace = `p103-${suffix}`;
const scope = randomUUID();
const firstApp = `p103-a-${suffix}`;
const secondApp = `p103-b-${suffix}`;
let first;
let second;

function run(sql,applicationName) {
  const child = spawn('psql',['-X','-v','ON_ERROR_STOP=1','-qAt','-c',sql],{env:{...baseEnv,PGAPPNAME:applicationName},windowsHide:true,stdio:['ignore','pipe','pipe']});
  let output = '';
  child.stdout.on('data',chunk => { if (output.length < 4096) output += chunk.toString(); });
  child.stderr.resume();
  const done = new Promise((resolve,reject) => { child.on('error',()=>reject(new Error('Cannot start local psql'))); child.on('close',code=>resolve({code,output:output.trim()})); });
  return {child,done};
}
async function check(sql) {
  const result = await run(sql,`p103-check-${suffix}`).done;
  if (result.code !== 0) throw new Error('Local fixture setup or observation failed');
  return result.output;
}
async function waitFor(sql) {
  for (let n=0;n<40;n++) { if (await check(sql) === '1') return; await delay(200); }
  throw new Error('Could not establish concurrent lock observation');
}

try {
  if (await check('select revision from public.crm_erasure_journal_head where singleton') !== '0') throw new Error('Disposable test journal must be empty');
  await check(`insert into public.merchant_workspaces(id,name,slug) values ('${workspace}','fixture','${workspace}');
    insert into public.customer_scopes(id,workspace_id,display_name,legal_controller_label) values ('${scope}','${workspace}','fixture','fixture');`);
  const append = (source,identity) => `select public.append_crm_erasure_1038(0,'${workspace}','${scope}','${source}','${identity}')`;
  first = run(`begin; ${append('a'.repeat(64),'b'.repeat(64))}; select pg_sleep(15); commit;`,firstApp);
  await waitFor(`select count(*) from pg_locks l join pg_stat_activity a on a.pid=l.pid where a.application_name='${firstApp}' and l.relation='public.crm_erasure_journal_head'::regclass and l.mode='RowShareLock' and l.granted`);
  second = run(`begin; ${append('c'.repeat(64),'d'.repeat(64))}; commit;`,secondApp);
  await waitFor(`select count(*) from pg_stat_activity where application_name='${secondApp}' and wait_event_type='Lock'`);
  const [a,b] = await Promise.all([first.done,second.done]);
  if (a.code !== 0 || b.code === 0 || await check('select revision from public.crm_erasure_journal_head where singleton') !== '1' || await check('select count(*) from public.crm_erasure_journal') !== '1') throw new Error('Concurrent journal invariant failed');
  process.stdout.write('Independent PostgreSQL sessions: lock observed, one append committed, one stale append rejected.\n');
} finally {
  if (first?.child.exitCode === null) first.child.kill();
  if (second?.child.exitCode === null) second.child.kill();
}
