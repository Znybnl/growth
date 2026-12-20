import { timingSafeEqual } from 'node:crypto';
import pg from 'pg';
import { createSecondaryErasureWitness } from './crm-history-secondary-witness.mjs';

const { Pool } = pg;
function decodeKey(value) {
  if (typeof value !== 'string' || !/^[A-Za-z0-9+/]{43}=$/.test(value)) throw new Error('Invalid erasure key configuration');
  const key = Buffer.from(value,'base64');
  if (key.length !== 32 || key.toString('base64') !== value) throw new Error('Invalid erasure key configuration');
  return key;
}

function verifiedTarget(env,role) {
  let url;
  let primary;
  try { url = new URL(env.OKADO_ERASURE_WITNESS_DATABASE_URL ?? ''); primary = new URL(env.NEXT_PUBLIC_SUPABASE_URL ?? ''); } catch { throw new Error('Invalid erasure witness configuration'); }
  if (!['postgres:','postgresql:'].includes(url.protocol) || !url.hostname || !url.username || !url.password || url.pathname !== '/postgres' || (url.port && !['5432','6543'].includes(url.port)) || url.search || url.hash) throw new Error('Invalid erasure witness configuration');
  const witnessRef = env.OKADO_ERASURE_WITNESS_PROJECT_REF;
  const primaryMatch = primary.protocol === 'https:' && primary.hostname.match(/^([a-z0-9]{10,64})\.supabase\.co$/);
  if (typeof witnessRef !== 'string' || !/^[a-z0-9]{10,64}$/.test(witnessRef) || !primaryMatch || primaryMatch[1] === witnessRef) throw new Error('Invalid erasure witness configuration');
  let user;
  try { user = decodeURIComponent(url.username); } catch { throw new Error('Invalid erasure witness configuration'); }
  const direct = url.hostname === `db.${witnessRef}.supabase.co` && user === role;
  const pooled = url.hostname.endsWith('.pooler.supabase.com') && user === `${role}.${witnessRef}`;
  if (!direct && !pooled) throw new Error('Invalid erasure witness configuration');
  return {url,primary,witnessRef};
}

// No public secret variables, logging, implicit connection or automatic enablement.
export function readWitnessConfig(env) {
  const {url,primary,witnessRef} = verifiedTarget(env,'p103_erasure_app');
  const tokenKey = decodeKey(env.OKADO_ERASURE_TOKEN_KEY);
  const integrityKey = decodeKey(env.OKADO_ERASURE_INTEGRITY_KEY);
  if (timingSafeEqual(tokenKey,integrityKey)) throw new Error('Invalid erasure key configuration');
  return {connectionString:url.toString(),primaryUrl:primary.toString(),witnessRef,tokenKey,integrityKey};
}

// Explicit provisioning only: privileged connection is never used by runtime.
export async function initializeSecondaryWitness({env,PoolClass=Pool}) {
  const {url} = verifiedTarget({...env,OKADO_ERASURE_WITNESS_DATABASE_URL:env.OKADO_ERASURE_WITNESS_ADMIN_DATABASE_URL},'postgres');
  const integrityKey = decodeKey(env.OKADO_ERASURE_INTEGRITY_KEY);
  const pool = new PoolClass({connectionString:url.toString(),ssl:{rejectUnauthorized:true},max:1,connectionTimeoutMillis:5000,idleTimeoutMillis:10000});
  pool.on('error',()=>{});
  try {
    const query = async (text,values) => { try { return await pool.query(text,values); } catch { throw new Error('Secondary erasure database unavailable'); } };
    await createSecondaryErasureWitness({query,integrityKey}).initialize();
  } catch { throw new Error('Secondary witness initialization failed'); }
  finally { await pool.end(); }
}

// Callers must explicitly enable access after authorization and validation.
// TLS certificate verification is mandatory; URL query overrides are forbidden.
export function createConfiguredWitness({config,PoolClass=Pool}) {
  if (!config || !(config.tokenKey instanceof Uint8Array) || !(config.integrityKey instanceof Uint8Array)) throw new TypeError('Invalid erasure witness configuration');
  const checked = readWitnessConfig({OKADO_ERASURE_WITNESS_DATABASE_URL:config.connectionString,OKADO_ERASURE_WITNESS_PROJECT_REF:config.witnessRef,NEXT_PUBLIC_SUPABASE_URL:config.primaryUrl,OKADO_ERASURE_TOKEN_KEY:Buffer.from(config.tokenKey).toString('base64'),OKADO_ERASURE_INTEGRITY_KEY:Buffer.from(config.integrityKey).toString('base64')});
  const pool = new PoolClass({connectionString:checked.connectionString,ssl:{rejectUnauthorized:true},max:2,connectionTimeoutMillis:5000,idleTimeoutMillis:10000});
  pool.on('error',()=>{});
  const query = async (text,values) => {
    try { return await pool.query(text,values); } catch { throw new Error('Secondary erasure database unavailable'); }
  };
  return {witness:createSecondaryErasureWitness({query,integrityKey:checked.integrityKey}),close:async()=>pool.end()};
}
