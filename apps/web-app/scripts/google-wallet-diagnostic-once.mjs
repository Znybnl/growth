import { pathToFileURL } from 'node:url';

// Diagnostic ponctuel, jamais appelé par le build ou un endpoint.
// Les services et le journal sont injectables pour les tests locaux synthétiques.
const flags = ['OKADO_LOYALTY_ENABLED', 'OKADO_LOYALTY_CHECKOUT_ENABLED', 'OKADO_LOYALTY_GOOGLE_WALLET_ENABLED', 'OKADO_LOYALTY_WALLET_SYNC_ENABLED'];
const expectedFunctions = [
  'public.google_checkout_attempt_1077(uuid)',
  'public.google_checkout_lock_1077(uuid,text,text,uuid,text)',
  'public.google_checkout_resume_1077(uuid,text,text,uuid,text,text)',
  'public.google_checkout_claim_1077(uuid,text,text,uuid,uuid,uuid,text,text,text,bigint,bigint,bigint,text)',
];

async function checkDatabase(env, Pool) {
  let pool;
  try {
    const raw = env.OKADO_GOOGLE_WALLET_VALIDATOR_DATABASE_URL;
    const url = new URL(raw);
    const invalidSslOption = [...url.searchParams.keys()].some((key) => /^(sslmode|sslcert|sslkey|sslrootcert|sslnegotiation)$/i.test(key));
    if (!['postgres:', 'postgresql:'].includes(url.protocol) || url.hostname !== 'aws-0-eu-west-1.pooler.supabase.com' || url.port !== '5432' || url.pathname !== '/postgres' || decodeURIComponent(url.username) !== 'okado_google_validator_login.aeespnvqrfgzuuhchnnp' || invalidSslOption) return false;
    pool = new Pool({ connectionString: raw, ssl: { rejectUnauthorized: true }, max: 1, connectionTimeoutMillis: 5000, statement_timeout: 5000, idle_in_transaction_session_timeout: 10000 });
    const client = await pool.connect();
    try {
      if (client.connection?.stream?.encrypted !== true || client.connection?.stream?.authorized !== true) return false;
      await client.query('BEGIN READ ONLY');
      await client.query('SET LOCAL ROLE okado_google_validator_1077');
      const query = "SELECT current_user='okado_google_validator_1077' AS role_ok, has_function_privilege(current_user,$1,'EXECUTE') AS attempt_ok, has_function_privilege(current_user,$2,'EXECUTE') AS lock_ok, has_function_privilege(current_user,$3,'EXECUTE') AS resume_ok, has_function_privilege(current_user,$4,'EXECUTE') AS claim_ok";
      const result = await client.query(query, expectedFunctions);
      await client.query('ROLLBACK');
      const row = result.rows?.[0];
      return !!row && ['role_ok', 'attempt_ok', 'lock_ok', 'resume_ok', 'claim_ok'].every((key) => row[key] === true);
    } finally { client.release(); }
  } catch { return false; }
  finally { if (pool) await pool.end().catch(() => {}); }
}

async function checkGoogle(env, GoogleAuth, fetchImpl) {
  try {
    const credentials = JSON.parse(env.GOOGLE_WALLET_SERVICE_ACCOUNT_JSON || 'null');
    if (!credentials || credentials.type !== 'service_account' || credentials.project_id !== 'ookado-499710' || credentials.client_email !== 'okado-google-wallet@ookado-499710.iam.gserviceaccount.com' || env.GOOGLE_WALLET_ISSUER_EMAIL !== credentials.client_email || env.GOOGLE_WALLET_ISSUER_ID !== '3388000000023279003') return false;
    const auth = new GoogleAuth({ credentials, scopes: ['https://www.googleapis.com/auth/wallet_object.issuer'] });
    const token = await auth.getAccessToken();
    if (!token) return false;
    const url = new URL('https://walletobjects.googleapis.com/walletobjects/v1/loyaltyClass');
    url.searchParams.set('issuerId', env.GOOGLE_WALLET_ISSUER_ID);
    url.searchParams.set('maxResults', '1');
    const response = await fetchImpl(url, { headers: { authorization: `Bearer ${token}` }, signal: AbortSignal.timeout(10000), redirect: 'error' });
    return response.ok === true;
  } catch { return false; }
}

async function run(env, dependencies, emit) {
  if (env.VERCEL_ENV !== 'production' || flags.some((flag) => env[flag] === 'true')) {
    emit('Diagnostic refuse : environnement ou flags non conformes');
    return false;
  }
  const db = await checkDatabase(env, dependencies.Pool);
  emit(`PostgreSQL_TLS_et_role: ${db ? 'OK' : 'ECHEC'}`);
  const google = await checkGoogle(env, dependencies.GoogleAuth, dependencies.fetch);
  emit(`Google_Wallet_lecture_seule: ${google ? 'OK' : 'ECHEC'}`);
  return db && google;
}

export { run };
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.argv.length !== 3 || process.argv[2] !== '--execution-ponctuelle') {
    console.log('Diagnostic refuse : confirmation ponctuelle absente');
    process.exitCode = 1;
  } else {
    try {
      const pg = await import('pg');
      const Pool = pg.default?.Pool ?? pg.Pool;
      const { GoogleAuth } = await import('google-auth-library');
      run(process.env, { Pool, GoogleAuth, fetch }, (line) => console.log(line)).then((ok) => { if (!ok) process.exitCode = 1; }).catch(() => { console.log('Diagnostic: ECHEC'); process.exitCode = 1; });
    } catch { console.log('Diagnostic: ECHEC'); process.exitCode = 1; }
  }
}
