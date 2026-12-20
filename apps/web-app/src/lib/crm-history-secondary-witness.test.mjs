import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import { PGlite } from '@electric-sql/pglite';
import { createSecondaryErasureWitness } from './crm-history-secondary-witness.mjs';

const migration = new URL('../../../../supabase/secondary/20261220200000_erasure_witness_1038.sql',import.meta.url);
const integrityKey = new Uint8Array(32).fill(22);
const op = '00000000-0000-4000-8000-000000000001';
const scopeId = '00000000-0000-4000-8000-000000000002';
const entry = {operationId:op,workspaceId:'fixture-w',scopeId,sourceToken:'a'.repeat(64),identityToken:'b'.repeat(64)};

test('secondary witness atomically records event and authenticated head, with idempotent retry',async()=>{
  const db = new PGlite();
  try {
    await db.exec('create role anon; create role authenticated; create role service_role bypassrls');
    await db.exec(await readFile(migration,'utf8'));
    await db.exec(await readFile(new URL('../../../../supabase/secondary/role_p103_erasure_app.sql',import.meta.url),'utf8'));
    let loseResponse = false;
    const witness = createSecondaryErasureWitness({integrityKey,query:async(sql,params)=>{
      const result = await db.query(sql,params);
      if (loseResponse && sql.includes('p103_erasure.append')) {loseResponse=false;throw Error('synthetic timeout');}
      return result;
    }});
    await db.exec('set role service_role');
    await assert.rejects(()=>db.query('select * from p103_erasure.events'),{code:'42501'});
    await witness.initialize();
    await witness.initialize();
    const initial = await witness.read();
    assert.equal(initial.head.revision,0);
    loseResponse = true;
    assert.deepEqual(await witness.appendAndSeal({...entry,expectedHead:initial.head}),{revision:1,replayed:false});
    assert.deepEqual(await witness.appendAndSeal({...entry,expectedHead:initial.head}),{revision:1,replayed:true});
    await assert.rejects(()=>witness.appendAndSeal({...entry,sourceToken:'c'.repeat(64),expectedHead:initial.head}),/operation conflict/);
    await assert.rejects(()=>witness.appendAndSeal({...entry,operationId:'00000000-0000-4000-8000-000000000003',expectedHead:initial.head}),/revision conflict/);
    assert.equal((await witness.read()).journal.entries.length,1);
    await db.exec('reset role');
    await db.exec('set role p103_erasure_app');
    await db.query('select p103_erasure.snapshot()');
    await assert.rejects(()=>db.query('select p103_erasure.initialize($1)',['0'.repeat(64)]),{code:'42501'});
    await assert.rejects(()=>db.query('select * from p103_erasure.events'),{code:'42501'});
    await db.exec('reset role');
    for (const role of ['anon','authenticated']) {
      await db.exec(`set role ${role}`);
      await assert.rejects(()=>db.query('select p103_erasure.snapshot()'),{code:'42501'});
      await db.exec('reset role');
    }
    await db.query("update p103_erasure.events set identity_token=$1 where revision=1",['f'.repeat(64)]);
    await db.exec('set role service_role');
    await assert.rejects(()=>witness.read(),/authentication failed/);
    await db.exec('reset role');
  } finally {await db.close();}
});

test('failed append rolls back event and head together',async()=>{
  const db = new PGlite();
  try {
    await db.exec('create role anon; create role authenticated; create role service_role bypassrls');
    await db.exec(await readFile(migration,'utf8'));
    const witness = createSecondaryErasureWitness({integrityKey,query:(sql,params)=>db.query(sql,params)});
    await witness.initialize();
    const before = await witness.read();
    await assert.rejects(()=>db.query('select p103_erasure.append($1,$2,$3,$4,$5,$6,$7,$8)',[0,before.head.tag,op,'fixture-w',scopeId,'bad','b'.repeat(64),'a'.repeat(64)]),{code:'23514'});
    assert.deepEqual((await witness.read()).head,before.head);
    assert.equal((await witness.read()).journal.entries.length,0);
  } finally {await db.close();}
});
