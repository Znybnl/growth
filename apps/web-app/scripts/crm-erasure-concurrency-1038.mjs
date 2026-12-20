import { randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { realpathSync } from 'node:fs';
import { isAbsolute } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { calculateErasureHead, loadErasureGuard, historyReplayDisposition } from '../src/lib/crm-history-erasure-guard.mjs';

// Real independent PostgreSQL sessions; disposable local database only.
// Never pass a connection string or password as a process argument or log it.
let connection;
try { connection = new URL(process.env.P103_TEST_DATABASE_URL ?? ''); } catch { throw new Error('Local test database configuration required'); }
if (!['postgres:','postgresql:'].includes(connection.protocol) || connection.hostname !== '127.0.0.1' || connection.pathname !== '/okado_p103_test' || connection.search || connection.hash || !connection.username || !/^\d{1,5}$/.test(connection.port || '5432') || Number(connection.port || '5432') > 65535) throw new Error('Only 127.0.0.1/okado_p103_test without URL options is allowed');
const dataDirectory = process.env.P103_TEST_DATA_DIRECTORY;
if (!dataDirectory || !isAbsolute(dataDirectory)) throw new Error('Absolute local PostgreSQL test data directory required');
let expectedDataDirectory;
try { expectedDataDirectory = realpathSync(dataDirectory); } catch { throw new Error('Local PostgreSQL test data directory unavailable'); }
const baseEnv = Object.fromEntries(Object.entries(process.env).filter(([name]) => !/^PG/i.test(name) && !['P103_TEST_DATABASE_URL','P103_TEST_DATA_DIRECTORY'].includes(name)));
Object.assign(baseEnv,{PGHOST:'127.0.0.1',PGPORT:connection.port || '5432',PGDATABASE:'okado_p103_test',PGUSER:decodeURIComponent(connection.username),PGPASSWORD:decodeURIComponent(connection.password)});
const suffix = randomUUID();
const workspace = `p103-${suffix}`;
const scope = randomUUID();
const firstApp = `p103-a-${suffix}`;
const secondApp = `p103-b-${suffix}`;
let first;
let second;

function run(sql,applicationName,database='okado_p103_test') {
  const child = spawn('psql',['-X','-v','ON_ERROR_STOP=1','-qAt','-c',sql],{env:{...baseEnv,PGDATABASE:database,PGAPPNAME:applicationName},windowsHide:true,stdio:['ignore','pipe','pipe']});
  let output = '';
  child.stdout.on('data',chunk => { if (output.length < 4096) output += chunk.toString(); });
  child.stderr.resume();
  const done = new Promise((resolve,reject) => { child.on('error',()=>reject(new Error('Cannot start local psql'))); child.on('close',code=>resolve({code,output:output.trim()})); });
  return {child,done};
}
async function check(sql,database) {
  const result = await run(sql,`p103-check-${suffix}`,database).done;
  if (result.code !== 0) throw new Error('Local fixture setup or observation failed');
  return result.output;
}
function binary(program,args,database,input) {
  const child = spawn(program,args,{env:{...baseEnv,PGDATABASE:database},windowsHide:true,stdio:['pipe','pipe','pipe']});
  const chunks = [];
  let size = 0;
  child.stdout.on('data',chunk => {size += chunk.length; if (size <= 64 * 1024 * 1024) chunks.push(chunk); else child.kill();});
  child.stderr.resume();
  child.stdin.on('error',()=>undefined);
  if (input) child.stdin.end(input); else child.stdin.end();
  return new Promise((resolve,reject) => {
    child.on('error',()=>reject(new Error('Cannot start local PostgreSQL utility')));
    child.on('close',code => code === 0 && size <= 64 * 1024 * 1024 ? resolve(Buffer.concat(chunks)) : reject(new Error('Local PostgreSQL utility failed')));
  });
}
const journalSql = `select json_build_object('revision',h.revision,'entries',coalesce(
  json_agg(json_build_object('revision',j.revision,'kind','erasure','workspaceId',j.workspace_id,'scopeId',j.scope_id::text,'sourceToken',j.source_token,'identityToken',j.identity_token) order by j.revision)
  filter(where j.revision is not null),'[]'::json))
  from public.crm_erasure_journal_head h left join public.crm_erasure_journal j on true where h.singleton group by h.revision`;
async function waitFor(sql) {
  for (let n=0;n<40;n++) { if (await check(sql) === '1') return; await delay(200); }
  throw new Error('Could not establish concurrent lock observation');
}

try {
  let actualDataDirectory;
  try { actualDataDirectory = realpathSync(await check("select current_setting('data_directory')")); } catch { throw new Error('Local PostgreSQL data directory verification failed'); }
  const normalize = value => process.platform === 'win32' ? value.toLowerCase() : value;
  if (normalize(actualDataDirectory) !== normalize(expectedDataDirectory)) throw new Error('Local PostgreSQL data directory mismatch');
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

  // Synthetic backup before the next erasure; archive and watermark are kept
  // outside the restored database only in this test, not a production provider.
  const snapshot = await binary('pg_dump',['--format=custom'],'okado_p103_test');
  await check(`select public.append_crm_erasure_1038(1,'${workspace}','${scope}','${'e'.repeat(64)}','${'f'.repeat(64)}')`);
  const archive = JSON.parse(await check(journalSql));
  const integrityKey = new Uint8Array(32).fill(17);
  const protectedHead = calculateErasureHead({journal:archive,integrityKey});
  if (!protectedHead || protectedHead.revision !== 2) throw new Error('Fixture archive invalid');
  if (await check("select count(*) from pg_database where datname='okado_p103_restore_test'",'postgres') !== '0') throw new Error('Disposable restore database already exists');
  await check('create database okado_p103_restore_test','postgres');
  await binary('pg_restore',['--exit-on-error','-d','okado_p103_restore_test'],'okado_p103_restore_test',snapshot);
  const before = JSON.parse(await check(journalSql,'okado_p103_restore_test'));
  if (loadErasureGuard({journal:before,protectedHead,integrityKey}) !== null) throw new Error('Old snapshot was not blocked');
  await check(`select public.append_crm_erasure_1038(1,'${workspace}','${scope}','${'e'.repeat(64)}','${'f'.repeat(64)}')`,'okado_p103_restore_test');
  const after = JSON.parse(await check(journalSql,'okado_p103_restore_test'));
  const guard = loadErasureGuard({journal:after,protectedHead,integrityKey});
  if (historyReplayDisposition({guard,sourceState:'active',workspaceId:workspace,scopeId:scope,sourceToken:'e'.repeat(64),identityToken:'f'.repeat(64)}) !== 'hold_erased') throw new Error('Restored erasure protection failed');
  process.stdout.write('Real PostgreSQL snapshot: stale journal blocked, synthetic independent journal reapplied, erased source held.\n');
} finally {
  if (first?.child.exitCode === null) first.child.kill();
  if (second?.child.exitCode === null) second.child.kill();
}
