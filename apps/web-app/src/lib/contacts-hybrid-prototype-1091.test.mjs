import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {PGlite} from '@electric-sql/pglite';

test('synthetic hybrid projection is isolated, idempotent and keeps erased facts closed',async()=>{
  const db=new PGlite();
  try {
    await db.exec('create role anon; create role authenticated; create role service_role');
    const migration=await readFile(new URL('../../../../supabase/migrations/20261229190000_contacts_history_read_1091.sql',import.meta.url),'utf8');
    const normalize=migration.match(/create function public\.contacts_history_email_1091\(p_value text\)[\s\S]*?end \$body\$;/i)?.[0];
    assert.ok(normalize); await db.exec(normalize);
    await db.exec(await readFile(new URL('./fixtures/contacts-hybrid-prototype-1091.sql',import.meta.url),'utf8'));
    const statement='select contacts_hybrid_fixture_1091.apply_fact($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) result';
    const apply=async p=>(await db.query(statement,p)).rows[0].result;
    const a=['workspace','site-a','game','a','event-a',1,'Jean-Pierre','person@EXAMPLE.test','2026-01-01','unknown',false,true];
    const b=['workspace','site-a','game','b','event-b',1,'Jean','person@example.test','2026-02-01','opposed',false,true];
    assert.equal(await apply(a),'applied');
    assert.equal(await apply(b),'applied');
    const groups=()=>db.query('select workspace_id,location_id,first_name,facts,opposed from contacts_hybrid_fixture_1091.groups order by location_id,group_key');
    assert.deepEqual((await groups()).rows,[{workspace_id:'workspace',location_id:'site-a',first_name:'Jean',facts:2,opposed:true}]);
    assert.equal(await apply(a),'stale');
    const noProof=[...a];noProof[4]='event-no-proof';noProof[5]=2;noProof[11]=false;
    assert.equal(await apply(noProof),'hold_coverage');
    const other=[...a];other[1]='site-b';other[3]='other';other[4]='event-other';
    assert.equal(await apply(other),'applied');
    assert.equal((await groups()).rows.length,2);
    const erase=[...a];erase[4]='event-erase';erase[5]=2;erase[10]=true;
    assert.equal(await apply(erase),'erased');
    const restore=[...a];restore[4]='event-restored';restore[5]=3;
    assert.equal(await apply(restore),'hold_erased');
    const stored=(await db.query("select first_name,group_key,happened_at,marketing_state,erased from contacts_hybrid_fixture_1091.sources where source_id='a'")).rows[0];
    assert.deepEqual(stored,{first_name:null,group_key:null,happened_at:null,marketing_state:null,erased:true});
    const changed=[...b];changed[4]='event-change';changed[5]=2;changed[7]='new@example.test';
    assert.equal(await apply(changed),'applied');
    const aSite=(await groups()).rows.filter(row=>row.location_id==='site-a');
    assert.equal(aSite.length,1);assert.equal(aSite[0].facts,1);
    assert.equal((await db.query("select count(*)::int n from contacts_hybrid_fixture_1091.groups where location_id='site-a' and group_key='email:person@example.test'")).rows[0].n,0);
    await db.exec(`insert into contacts_hybrid_fixture_1091.synthetic_leads
      (workspace_id,location_id,source_id,revision,event_id,first_name,email,happened_at,marketing_state)
      values ('workspace','site-c','queued',1,'queued-1','Camille','queued@example.test','2026-01-01','unknown')`);
    const process=async covered=>(await db.query("select contacts_hybrid_fixture_1091.process_synthetic_next('workspace','site-c',$1) result",[covered])).rows[0].result;
    assert.equal(await process(false),'hold_coverage');
    assert.equal((await db.query("select count(*)::int n from contacts_hybrid_fixture_1091.pending where location_id='site-c' and not processed")).rows[0].n,1);
    assert.equal(await process(true),'applied');
    assert.equal(await process(true),'idle');
    await assert.rejects(()=>db.exec("update contacts_hybrid_fixture_1091.synthetic_leads set revision=2,location_id='site-b' where source_id='queued'"),/relocation requires a separate protocol/);
    await assert.rejects(()=>db.exec("update contacts_hybrid_fixture_1091.synthetic_leads set revision=2,first_name='Changement non enregistré' where source_id='queued'"),{code:'23505'});
    assert.equal((await db.query("select revision from contacts_hybrid_fixture_1091.synthetic_leads where source_id='queued'")).rows[0].revision,1);
    await db.exec("update contacts_hybrid_fixture_1091.synthetic_leads set revision=2,event_id='queued-2',first_name='Camille corrigé' where source_id='queued'");
    assert.equal(await process(true),'applied');
    assert.equal((await db.query("select first_name from contacts_hybrid_fixture_1091.groups where location_id='site-c'")).rows[0].first_name,'Camille corrigé');
    await db.exec("update contacts_hybrid_fixture_1091.synthetic_leads set revision=3,event_id='queued-3',erased=true where source_id='queued'");
    assert.equal(await process(true),'erased');
    assert.equal((await db.query("select count(*)::int n from contacts_hybrid_fixture_1091.groups where location_id='site-c'")).rows[0].n,0);
    await db.exec(`insert into contacts_hybrid_fixture_1091.synthetic_leads
      (workspace_id,location_id,source_id,revision,event_id,first_name,email,happened_at,marketing_state)
      select 'workspace','site-d','initial-'||n,1,'initial-event-'||n,'Client','client'||n||'@example.test','2026-01-01','unknown'
      from generate_series(1,3) n`);
    const batch=async (covered,limit)=>(await db.query("select contacts_hybrid_fixture_1091.process_synthetic_batch('workspace','site-d',$1,$2) result",[covered,limit])).rows[0].result;
    assert.deepEqual(await batch(false,2),{processed:0,status:'hold_coverage'});
    assert.deepEqual(await batch(true,2),{processed:2,status:'limit'});
    assert.equal((await db.query("select count(*)::int n from contacts_hybrid_fixture_1091.groups where location_id='site-d'")).rows[0].n,2);
    assert.deepEqual(await batch(true,2),{processed:1,status:'idle'});
    assert.deepEqual(await batch(true,2),{processed:0,status:'idle'});
    assert.equal((await db.query("select count(*)::int n from contacts_hybrid_fixture_1091.groups where location_id='site-d'")).rows[0].n,3);
    await assert.rejects(()=>batch(true,101),/Invalid synthetic batch size/);
    await db.exec('set role service_role');
    await assert.rejects(()=>db.query('select * from contacts_hybrid_fixture_1091.sources'),{code:'42501'});
    await db.exec('reset role');
    await db.exec('drop function public.contacts_history_email_1091(text)');
  } finally {await db.close();}
});
