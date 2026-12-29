import { randomUUID } from 'node:crypto';
import { spawn } from 'node:child_process';
import { realpathSync } from 'node:fs';
import { isAbsolute } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';

// Dedicated disposable local instance only. No connection values are logged.
let connection;
try { connection = new URL(process.env.P104_TEST_DATABASE_URL ?? ''); } catch { throw new Error('Local test database required'); }
if (!['postgres:', 'postgresql:'].includes(connection.protocol) || connection.hostname !== '127.0.0.1' || connection.pathname !== '/p104_test' || connection.search || connection.hash || !connection.username || !/^\d{1,5}$/.test(connection.port) || Number(connection.port) > 65535) throw new Error('Only a dedicated local p104_test database is allowed');
const dataDirectory = process.env.P104_TEST_DATA_DIRECTORY;
const psql = process.env.P104_PSQL;
if (!dataDirectory || !isAbsolute(dataDirectory) || !psql || !isAbsolute(psql)) throw new Error('Local data directory and psql executable required');
const expected = realpathSync(dataDirectory);
const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !/^PG/i.test(name) && !name.startsWith('P104_')));
Object.assign(env, { PGHOST:'127.0.0.1', PGPORT:connection.port, PGDATABASE:'p104_test', PGUSER:decodeURIComponent(connection.username), PGPASSWORD:decodeURIComponent(connection.password) });
const suffix = randomUUID();
const workspace = `fixture-${suffix}`; const location = `site-${suffix}`; const member = `member-${suffix}`; const user = `user-${suffix}`; const scope = randomUUID();
function run(sql, name) {
  const child = spawn(psql, ['-X','-v','ON_ERROR_STOP=1','-qAt','-c',sql], { env: {...env, PGAPPNAME:name}, windowsHide:true, stdio:['ignore','pipe','pipe'] });
  let output = ''; child.stdout.on('data', chunk => { output += chunk.toString(); }); child.stderr.resume();
  return new Promise((resolve,reject) => { child.on('error', () => reject(new Error('Cannot start local psql'))); child.on('close', code => resolve({code, output:output.trim()})); });
}
async function check(sql) { const result = await run(sql, `p104-check-${suffix}`); if (result.code !== 0) throw new Error('Local PostgreSQL fixture or query failed'); return result.output; }
async function waitFor(sql) { for (let i=0;i<40;i++) { if (await check(sql) === '1') return; await delay(100); } throw new Error('Concurrent lock was not observed'); }

const normalize = value => process.platform === 'win32' ? value.toLowerCase() : value;
if (normalize(realpathSync(await check("select current_setting('data_directory')"))) !== normalize(expected)) throw new Error('Local PostgreSQL data directory mismatch');
if (await check('select count(*) from merchant_workspaces') !== '0') throw new Error('Disposable fixture database must be empty');
await check(`insert into merchant_workspaces values ('${workspace}');
  insert into merchants values ('${location}','${workspace}','active');
  insert into merchant_workspace_memberships values ('${member}','${workspace}','${user}','owner','active');
  insert into merchant_membership_locations values ('${member}','${location}');
  insert into customer_scopes(id,workspace_id,display_name,legal_controller_label,status,verified_config_at) values ('${scope}','${workspace}','fixture','fixture','active',now());
  insert into customer_scope_locations(workspace_id,scope_id,location_id,valid_from) values ('${workspace}','${scope}','${location}',now()-interval '1 day');`);

for (const revocation of ['membership','location','scope']) for (const action of ['list','export','create']) {
  await check(`update merchant_workspace_memberships set status='active' where id='${member}'`);
  await check(`insert into merchant_membership_locations select '${member}','${location}' where not exists (select 1 from merchant_membership_locations where membership_id='${member}' and merchant_id='${location}'); update customer_scope_locations set valid_until=null where scope_id='${scope}'`);
  const writerName = `p104-w-${revocation}-${action}-${suffix.slice(0,8)}`; const readerName = `p104-r-${revocation}-${action}-${suffix.slice(0,8)}`;
  const revoke = revocation === 'membership' ? `update merchant_workspace_memberships set status='suspended' where id='${member}'`
    : revocation === 'location' ? `delete from merchant_membership_locations where membership_id='${member}' and merchant_id='${location}'`
    : `update customer_scope_locations set valid_until=now() where scope_id='${scope}' and location_id='${location}'`;
  const writer = run(`begin; ${revoke}; select pg_sleep(3); commit;`, writerName);
  await waitFor(`select count(*) from pg_stat_activity where application_name='${writerName}' and wait_event='PgSleep'`);
  const operation = action !== 'create'
    ? `select list_crm_contacts_1044('${user}','${workspace}','${location}','${scope}','','all','all',1,25,${action === 'export' ? 'true' : 'false'},null)->>'authorized'`
    : `select coalesce(create_crm_contact_1044('${user}','${workspace}','${location}','${scope}','fixture@example.test')::text,'denied')`;
  const reader = run(operation, readerName);
  await waitFor(`select count(*) from pg_stat_activity where application_name='${readerName}' and wait_event_type='Lock'`);
  const [written, observed] = await Promise.all([writer, reader]);
  if (written.code !== 0 || observed.code !== 0 || observed.output !== (action !== 'create' ? 'false' : 'denied')) throw new Error(`Concurrent ${revocation} revocation did not deny ${action}`);
  process.stdout.write(`${action}: concurrent ${revocation} revocation committed; access denied.\n`);
}
if (await check('select count(*) from crm_contacts') !== '0') throw new Error('Denied creation modified contacts');
