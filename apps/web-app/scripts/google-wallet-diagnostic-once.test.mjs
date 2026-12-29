import test from 'node:test';
import assert from 'node:assert/strict';
import { run } from './google-wallet-diagnostic-once.mjs';

const env = () => ({ VERCEL_ENV: 'production', OKADO_GOOGLE_WALLET_VALIDATOR_DATABASE_URL: 'postgresql://okado_google_validator_login.aeespnvqrfgzuuhchnnp:dummy@aws-0-eu-west-1.pooler.supabase.com:5432/postgres', GOOGLE_WALLET_SERVICE_ACCOUNT_JSON: JSON.stringify({ type: 'service_account', project_id: 'ookado-499710', client_email: 'okado-google-wallet@ookado-499710.iam.gserviceaccount.com', private_key: 'synthetic-only' }), GOOGLE_WALLET_ISSUER_EMAIL: 'okado-google-wallet@ookado-499710.iam.gserviceaccount.com', GOOGLE_WALLET_ISSUER_ID: '3388000000023279003' });
function fixture(options = {}) {
  const calls = [];
  class Pool {
    constructor(config) { calls.push(['pool', config.ssl.rejectUnauthorized]); }
    async connect() { if (options.dbError) throw Error('SYNTHETIC_SECRET_DO_NOT_LOG'); return { connection: { stream: { encrypted: true, authorized: !options.badTls } }, async query(sql) { calls.push(['query', sql]); return { rows: [{ role_ok: true, attempt_ok: true, lock_ok: true, resume_ok: true, claim_ok: !options.deniedPrivilege }] }; }, release() { calls.push(['release']); } }; }
    async end() { calls.push(['end']); }
  }
  class GoogleAuth { async getAccessToken() { if (options.authError) throw Error('SYNTHETIC_SECRET_DO_NOT_LOG'); return 'synthetic-token'; } }
  async function fetch(url, opts) { calls.push(['fetch', url.hostname, opts.redirect]); return { ok: !options.httpError }; }
  return { dependencies: { Pool, GoogleAuth, fetch }, calls };
}
test('exécute uniquement les lectures autorisées et ferme la transaction', async () => {
  const f = fixture(), logs = [];
  assert.equal(await run(env(), f.dependencies, (x) => logs.push(x)), true);
  assert.deepEqual(logs, ['PostgreSQL_TLS_et_role: OK', 'Google_Wallet_lecture_seule: OK']);
  const sql = f.calls.filter((x) => x[0] === 'query').map((x) => x[1]);
  assert.equal(sql[0], 'BEGIN READ ONLY'); assert.equal(sql[1], 'SET LOCAL ROLE okado_google_validator_1077'); assert.match(sql[2], /^SELECT /); assert.equal(sql[3], 'ROLLBACK');
  assert.deepEqual(f.calls.find((x) => x[0] === 'fetch'), ['fetch', 'walletobjects.googleapis.com', 'error']);
});
test('refuse les flags actifs et une cible autre que Production sans appel externe', async () => {
  for (const change of [{ VERCEL_ENV: 'preview' }, { OKADO_LOYALTY_GOOGLE_WALLET_ENABLED: 'true' }, { OKADO_LOYALTY_WALLET_SYNC_ENABLED: 'true' }, { OKADO_LOYALTY_ENABLED: 'true' }, { OKADO_LOYALTY_CHECKOUT_ENABLED: 'true' }]) {
    const f = fixture(), logs = [];
    assert.equal(await run({ ...env(), ...change }, f.dependencies, (x) => logs.push(x)), false);
    assert.deepEqual(f.calls, []); assert.equal(logs.length, 1);
  }
});
test('refuse les paramètres SSL pouvant remplacer la vérification TLS', async () => {
  const f = fixture(), e = env(); e.OKADO_GOOGLE_WALLET_VALIDATOR_DATABASE_URL += '?sslmode=require';
  assert.equal(await run(e, f.dependencies, () => {}), false);
  assert.equal(f.calls.some((x) => x[0] === 'pool'), false);
});
test('refuse un certificat non vérifié et ne divulgue pas les erreurs sensibles', async () => {
  for (const options of [{ badTls: true }, { deniedPrivilege: true }, { dbError: true, authError: true }, { httpError: true }]) {
    const f = fixture(options), logs = [];
    assert.equal(await run(env(), f.dependencies, (x) => logs.push(x)), false);
    assert.doesNotMatch(logs.join(' '), /SYNTHETIC_SECRET|synthetic-token|dummy/);
  }
});
test('refuse un émetteur Google inattendu avant toute requête Google', async () => {
  const f = fixture();
  assert.equal(await run({ ...env(), GOOGLE_WALLET_ISSUER_ID: '999' }, f.dependencies, () => {}), false);
  assert.equal(f.calls.some((x) => x[0] === 'fetch'), false);
});
