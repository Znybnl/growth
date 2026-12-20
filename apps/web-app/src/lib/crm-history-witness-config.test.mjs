import assert from 'node:assert/strict';
import test from 'node:test';
import { createConfiguredWitness, readWitnessConfig } from './crm-history-witness-config.mjs';

const env = {NEXT_PUBLIC_SUPABASE_URL:'https://primaryfixture12345.supabase.co',OKADO_ERASURE_WITNESS_PROJECT_REF:'witnessfixture12345',OKADO_ERASURE_WITNESS_DATABASE_URL:'postgresql://p103_erasure_app.witnessfixture12345:syntheticsecret@aws-0-eu-west-1.pooler.supabase.com:6543/postgres',OKADO_ERASURE_TOKEN_KEY:Buffer.alloc(32,1).toString('base64'),OKADO_ERASURE_INTEGRITY_KEY:Buffer.alloc(32,2).toString('base64')};
test('configuration requires distinct 32-byte keys and forbids connection overrides',()=>{
  assert.equal(readWitnessConfig(env).tokenKey.length,32);
  for (const bad of [{...env,OKADO_ERASURE_TOKEN_KEY:env.OKADO_ERASURE_INTEGRITY_KEY},{...env,OKADO_ERASURE_TOKEN_KEY:'short'},{...env,OKADO_ERASURE_WITNESS_DATABASE_URL:env.OKADO_ERASURE_WITNESS_DATABASE_URL+'?sslmode=disable'},{...env,OKADO_ERASURE_WITNESS_DATABASE_URL:''},{...env,OKADO_ERASURE_WITNESS_PROJECT_REF:'primaryfixture12345'},{...env,OKADO_ERASURE_WITNESS_DATABASE_URL:env.OKADO_ERASURE_WITNESS_DATABASE_URL.replace('.pooler.supabase.com','.attacker.test')}]) {
    assert.throws(()=>readWitnessConfig(bad),error=>!error.message.includes('syntheticsecret'));
  }
});
test('configured pool requires verified TLS, remains lazy and sanitizes errors',async()=>{
  let options; let calls=0; let ended=false;
  class FixturePool {constructor(value){options=value;} on(){} async query(){calls++;throw Error('syntheticsecret');} async end(){ended=true;}}
  const configured = createConfiguredWitness({config:readWitnessConfig(env),PoolClass:FixturePool});
  assert.equal(calls,0);
  assert.equal(options.ssl.rejectUnauthorized,true);
  await assert.rejects(()=>configured.witness.read(),error=>!error.message.includes('syntheticsecret'));
  await configured.close();
  assert.equal(ended,true);
});
