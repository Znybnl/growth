import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { setTimeout as delay } from 'node:timers/promises';

if (process.env.PGHOST !== '127.0.0.1' || process.env.PGDATABASE !== 'okado_loyalty_ci' || process.env.OKADO_LOYALTY_CI !== 'true') throw new Error('Disposable local loyalty CI database required');
function psql(sql, name, allowFailure = false) {
  const child = spawn('psql', ['-X', '-qAt', '-v', 'ON_ERROR_STOP=1'], { env: { ...process.env, PGAPPNAME: name }, stdio: ['pipe', 'pipe', 'pipe'] });
  let output = '', error = '';
  child.stdout.on('data', chunk => output += chunk);
  child.stderr.on('data', chunk => error += chunk);
  child.stdin.end(sql);
  return new Promise((resolve, reject) => {
    child.on('error', reject);
    child.on('close', code => code === 0 || allowFailure ? resolve({ code, output: output.trim(), error }) : reject(new Error(`Synthetic PostgreSQL operation failed: ${error}`)));
  });
}
const check = async sql => (await psql(sql, 'wallet-observer')).output;
await check(`create table public.loyalty_identity_contacts_1058(workspace_id text, scope_id uuid, identity_id uuid, primary key(workspace_id,scope_id,identity_id));
create table public.loyalty_programs_1051(workspace_id text, scope_id uuid, id uuid, primary key(workspace_id,scope_id,id));
insert into public.loyalty_identity_contacts_1058 values ('synthetic','00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000002');
insert into public.loyalty_programs_1051 values ('synthetic','00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000003');`);
await check(readFileSync(new URL('../../../supabase/migrations/20261225100000_wallet_cards_1076.sql', import.meta.url), 'utf8'));
const insert = digest => `insert into public.wallet_cards_1076(workspace_id,scope_id,identity_id,program_id,provider,reference_digest) values ('synthetic','00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000003','apple','${digest.repeat(64)}');`;
const first = psql(`begin; ${insert('a')} select pg_sleep(5); commit;`, 'wallet-first');
let sleeping = false;
for (let i = 0; i < 80; i++) {
  if (await check("select count(*) from pg_stat_activity where application_name='wallet-first' and wait_event='PgSleep'") === '1') { sleeping = true; break; }
  await delay(100);
}
if (!sleeping) throw new Error('First wallet transaction did not acquire its lock');
const second = psql(insert('b'), 'wallet-second', true);
let waiting = false;
for (let i = 0; i < 35; i++) {
  if (await check("select count(*) from pg_stat_activity where application_name='wallet-second' and wait_event_type='Lock'") === '1') { waiting = true; break; }
  await delay(100);
}
const [, result] = await Promise.all([first, second]);
if (!waiting || result.code === 0 || !result.error.includes('wallet_cards_one_active_1076') || await check('select count(*) from wallet_cards_1076 where revoked_at is null') !== '1') throw new Error('Concurrent wallet uniqueness invariant failed');
console.log('Concurrent wallet issuance: lock observed and exactly one active card committed.');
