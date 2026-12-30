import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {PGlite} from '@electric-sql/pglite';

const file=path=>readFile(new URL(`../../../../${path}`,import.meta.url),'utf8');
test('stockage dérivé vide, privé et retour arrière protégé',async()=>{
  const db=new PGlite();
  try {
    await db.exec('create role anon; create role authenticated; create role service_role');
    const pre=await file('scripts/precheck-contacts-projection-storage-1091.sql');
    const post=await file('scripts/check-contacts-projection-storage-1091.sql');
    const sql=await file('supabase/migrations/20261229220000_contacts_projection_storage_1091.sql');
    const rollback=await file('supabase/rollback/20261229220000_contacts_projection_storage_1091.sql');
    assert.ok(Object.values((await db.query(pre)).rows[0]).every(Boolean));
    await db.exec(sql);assert.ok(Object.values((await db.query(post)).rows[0]).every(Boolean));
    await db.exec("insert into contacts_projection_groups_1091 values ('wa','site-a','group-fictif',null,'Camille','2026-01-01','2026-01-02',1,1,0)");
    await db.exec('set role service_role');
    await assert.rejects(()=>db.query('select * from contacts_projection_groups_1091'),{code:'42501'});
    await db.exec('reset role');
    await assert.rejects(()=>db.exec(rollback),/Reconcile and preserve projection data/);await db.exec('rollback');
    await db.exec('delete from contacts_projection_groups_1091');await db.exec(rollback);
    assert.ok(Object.values((await db.query(pre)).rows[0]).every(Boolean));
  } finally {await db.close();}
});
