import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

const root=path=>new URL(`../../../../${path}`,import.meta.url);
test('version de migration de reprise unique',async()=>{
 const names=(await readdir(root('supabase/migrations/'))).filter(name=>name.startsWith('20261230100000_'));
 assert.deepEqual(names,['20261230100000_loyalty_creation_idempotency_1111.sql']);
});
test('création idempotente, isolation, refus des accès et rollback protégé',async()=>{
 const db=new PGlite();
 try {
  await db.exec(`create role anon; create role authenticated; create role service_role;
   create table loyalty_programs_1051(id uuid primary key default gen_random_uuid(),workspace_id text,scope_id uuid,unique(workspace_id,scope_id,id));
   create table fixture_permissions(user_id text,workspace_id text,scope_id uuid,location_id text,allowed boolean);
   create function loyalty_config_access_1054(u text,w text,l text,s uuid) returns boolean language sql as $$ select exists(select 1 from fixture_permissions where user_id=u and workspace_id=w and scope_id=s and location_id=l and allowed) $$;
   create function loyalty_pilot_site_allowed_1066(w text,s uuid,l text,ro boolean) returns boolean language sql as $$ select exists(select 1 from fixture_permissions where workspace_id=w and scope_id=s and location_id=l and allowed) $$;
   create function loyalty_save_1054(u text,w text,l text,s uuid,p uuid,t integer,r text,c text,sites text[]) returns uuid language plpgsql as $$ declare i uuid; begin insert into loyalty_programs_1051(workspace_id,scope_id) values(w,s) returning id into i; return i; end $$;
   insert into fixture_permissions values('u','w','00000000-0000-4000-8000-000000000001','site',true),
    ('u','w','00000000-0000-4000-8000-000000000001','site-b',true);`);
  const file=async p=>readFile(root(p),'utf8');
  assert.ok(Object.values((await db.query(await file('scripts/precheck-loyalty-creation-1111.sql'))).rows[0]).every(Boolean));
  await db.exec(await file('supabase/migrations/20261230100000_loyalty_creation_idempotency_1111.sql'));
  assert.ok(Object.values((await db.query(await file('scripts/check-loyalty-creation-1111.sql'))).rows[0]).every(Boolean));
  const call=(user='u',reward='Café',scope='00000000-0000-4000-8000-000000000001',location='site',request='00000000-0000-4000-8000-000000000002')=>
   db.query("select loyalty_create_once_1111($1,'w',$4,$2,$5,3,$3,'',array['site','site-b']) id",[user,scope,reward,location,request]);
  const id=(await call()).rows[0].id;
  assert.equal((await call()).rows[0].id,id);
  assert.equal((await db.query('select count(*)::int n from loyalty_programs_1051')).rows[0].n,1);
  await assert.rejects(call('u','Thé'),/creation request mismatch/);
  await assert.rejects(call('u','Café',undefined,'site-b'),/creation request mismatch/);
  const other=(await call('u','Thé',undefined,'site-b','00000000-0000-4000-8000-000000000003')).rows[0].id;
  assert.notEqual(other,id);
  assert.equal((await call()).rows[0].id,id);
  assert.equal((await db.query('select count(*)::int n from loyalty_programs_1051')).rows[0].n,2);
  assert.equal((await call('other')).rows[0].id,null);
  assert.equal((await call('u','Café','00000000-0000-4000-8000-000000000099')).rows[0].id,null);
  await db.exec('set role authenticated'); await assert.rejects(call(),/permission denied/); await db.exec('reset role');
  await assert.rejects(db.exec(await file('supabase/rollback/20261230100000_loyalty_creation_idempotency_1111.sql')),/demandes de création existent/);
  await db.exec('rollback'); await db.exec('delete from loyalty_creation_requests_1111');
  await db.exec(await file('supabase/rollback/20261230100000_loyalty_creation_idempotency_1111.sql'));
 } finally { await db.close(); }
});
