import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {randomUUID} from 'node:crypto';
import vm from 'node:vm';
import ts from 'typescript';
import {PGlite} from '@electric-sql/pglite';
import {createSyntheticDemo1091,prepareSyntheticContactsB2} from '../../scripts/contacts-pglite-demo-1091.mjs';

test('recette locale : accès uniquement développement, données fictives et lecture SQL',async()=>{
  const original=process.env.NODE_ENV;
  process.env.NODE_ENV='production';
  await assert.rejects(()=>createSyntheticDemo1091(),/Synthetic development database only/);
  process.env.NODE_ENV='development';
  const demo=await createSyntheticDemo1091({inMemory:process.env.OKADO_CONTACTS_TEST_IN_MEMORY==='1'});
  try {
    const query={q:'',page:1,perPage:25};
    const before=await demo.read(query);
    assert.equal(before.reader,'projection');assert.equal(before.partial,false);
    const games=await demo.read({...query,source:'game'});
    assert.equal(games.authorized,true);
    assert.equal(games.partial,false);
    assert.ok(games.total>0);
    const oldName=await demo.read({...query,source:'game',q:'Jean-Pierre'});
    assert.equal(oldName.total,1);
    assert.equal(oldName.rows[0].firstName,'Jean');
    const detail=await demo.read({...query,anchor:oldName.rows[0].id});
    assert.ok(detail.history.length>0);
    await assert.rejects(()=>demo.add('contact@real.example'),/Synthetic address required/);
    await demo.add('ajout@example.test');
    const found=await demo.read({...query,q:'ajout@example.test'});
    assert.equal(found.reader,'projection','manual contacts must not switch the reader');
    assert.equal(found.total,1);
    assert.equal(found.rows[0].email,'ajout@example.test');
    assert.deepEqual(found.rows[0].sourceTypes,['manual']);
    assert.equal((await demo.read(query)).total,before.total+1);
    const id=demo.opaque(found.rows[0].id);
    assert.ok(!id.includes('crm:'));assert.equal(demo.anchor(id),found.rows[0].id);
    assert.equal(demo.anchor('unknown'),null);
    await demo.add('person@example.test');
    const mixed=await demo.read({...query,q:'Jean-Pierre',source:'manual',sort:'participations'});
    assert.equal(mixed.reader,'projection');assert.equal(mixed.total,1);
    assert.deepEqual(mixed.rows[0].sourceTypes,['game','manual']);
    assert.equal(mixed.rows[0].sources,3);assert.equal(mixed.rows[0].participations,2);
    assert.equal((await demo.read({...query,anchor:mixed.rows[0].id})).rows[0].sources,3);
    await demo.edit(mixed.rows[0].id,'separe@example.test');
    const moved=await demo.read({...query,q:'separe@example.test'});
    assert.deepEqual(moved.rows[0].sourceTypes,['manual']);
    assert.deepEqual((await demo.read({...query,q:'Jean-Pierre'})).rows[0].sourceTypes,['game']);
    assert.equal((await demo.read({...query,q:'Jean-Pierre',source:'manual'})).total,0);
    const loyalty=(await demo.read({...query,source:'loyalty'})).rows;
    const only=loyalty.find(row=>row.email==='louise.robert@example.test');
    assert.deepEqual(only.sourceTypes,['loyalty']);
    assert.equal(only.loyaltyPrograms[0][0].stamps,3);
    await demo.add('louise.robert@example.test');
    const sameAddress=await demo.read({...query,q:'louise.robert@example.test'});
    assert.equal(sameAddress.total,1);
    assert.equal(sameAddress.uniqueAddresses,1);
    assert.deepEqual(sameAddress.rows[0].sourceTypes,['manual','loyalty']);
    assert.equal(sameAddress.rows[0].sources,2);
    const card=await demo.readCard(only.id.slice('loyalty:'.length),1,25);
    assert.equal(card.cardOnly,true);
    assert.equal(card.historyTotal,9);
    assert.ok(card.events.some(event=>event.kind==='loyalty_redemption'));
    const camille=(await demo.read({...query,q:'Camille Martin'})).rows[0];
    assert.deepEqual(camille.sourceTypes,['game','manual','loyalty']);
    assert.equal(camille.loyaltyPrograms[0][0].threshold,10);
    assert.equal(camille.loyaltyPrograms[0][0].stamps,7);
    assert.equal(camille.lastActivityKind,'loyalty_stamp');
    const loyaltyHistory=await demo.read({...query,anchor:camille.id,event:'loyalty',perPage:3});
    assert.equal(loyaltyHistory.detailProjected,true);
    assert.equal(loyaltyHistory.historyTotal,8);
    assert.equal(loyaltyHistory.history.length,3);
    assert.ok(loyaltyHistory.history.every(event=>event.kind==='loyalty_stamp'));
    const emails=await demo.read({...query,anchor:camille.id,event:'email'});
    assert.deepEqual(emails.history.map(event=>event.status),['delivered','sent']);
    const gamesHistory=await demo.read({...query,anchor:camille.id,event:'game'});
    assert.ok(gamesHistory.history.some(event=>event.kind==='game_redemption'));
    await demo.recordStamp();
    assert.equal((await demo.read({...query,q:'Camille Martin'})).rows[0].loyaltyPrograms[0][0].stamps,8);
    await demo.recordGame();
    const newGame=(await demo.read({...query,q:'Jeu de recette'})).rows[0];
    assert.equal(newGame.participations,1);
    assert.equal(newGame.lastActivityKind,'participation');
    assert.equal((await demo.read({...query,q:'efface@example.test'})).total,0);
    await demo.pauseHistory();
    const closed=await demo.read(query);
    assert.equal(closed.historicalIncomplete,true);
    assert.equal(closed.partial,true);
    assert.equal(closed.participations,0);
    assert.ok(closed.rows.some(row=>row.sourceTypes.includes('manual')));
    assert.ok(closed.rows.some(row=>row.id===sameAddress.rows[0].id && row.sourceTypes.includes('loyalty')));
    await demo.restrictDemoCard();
    assert.equal(await demo.readCard(only.id.slice('loyalty:'.length),1,25),null);
    assert.equal((await demo.read({...query,source:'loyalty',q:'louise.robert@example.test'})).total,0);
  } finally {await demo.close();if(original===undefined)delete process.env.NODE_ENV;else process.env.NODE_ENV=original;}
});

test('éditeur B2 : noms projetés, tentative idempotente et séparation explicite',async()=>{
  const original=process.env.NODE_ENV;
  process.env.NODE_ENV='development';
  const demo=await createSyntheticDemo1091({inMemory:process.env.OKADO_CONTACTS_TEST_IN_MEMORY==='1'});
  try {
    const input={requestId:randomUUID(),email:'person@example.test',firstName:'Agnès',lastName:'Clément',revision:null,confirmSplit:false};
    const saved=await demo.save(input,null);
    assert.equal(saved.code,'saved');
    assert.deepEqual(await demo.save(input,null),saved);
    assert.equal((await demo.save({...input,firstName:'Anna'},null)).code,'conflict');
    assert.equal((await demo.save({...input,requestId:randomUUID()},null)).code,'duplicate');
    const query={q:'Jean-Pierre',page:1,perPage:25};
    const mixed=await demo.read(query);
    assert.equal(mixed.reader,'projection');
    assert.equal(mixed.total,1);
    assert.equal(mixed.rows[0].firstName,'Agnès Clément');
    assert.deepEqual(mixed.rows[0].sourceTypes,['game','manual']);
    const target={contact:saved.contact,point:saved.point};
    const prior=await demo.readEditor(target.contact,target.point);
    assert.deepEqual(prior,{email:input.email,firstName:'Agnès',lastName:'Clément',revision:1});
    const change={...input,requestId:randomUUID(),revision:prior.revision,email:'agnes@example.test'};
    assert.equal((await demo.save(change,target)).code,'split');
    const moved=await demo.save({...change,confirmSplit:true},target);
    assert.equal(moved.code,'saved');
    assert.notEqual(moved.point,target.point);
    assert.equal(await demo.readEditor(target.contact,target.point),null);
    assert.deepEqual((await demo.read(query)).rows[0].sourceTypes,['game']);
    const named=await demo.read({...query,q:'Clément'});
    assert.equal(named.reader,'projection');
    assert.equal(named.rows[0].email,change.email);
    assert.deepEqual(named.rows[0].sourceTypes,['manual']);
  } finally {await demo.close();if(original===undefined)delete process.env.NODE_ENV;else process.env.NODE_ENV=original;}
});

test('synthetic session start is idempotent and reset rejects an untrusted request',async()=>{
  class FakeResponse {
    constructor(_body,options={}) { this.status=options.status;this.headers=new Headers(options.headers);this.setCookies=[];this.cookies={set:(...args)=>this.setCookies.push(args)}; }
  }
  const load=async(path,mocks)=>{
    const source=await readFile(new URL(path,import.meta.url),'utf8');
    const code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
    const mod={exports:{}};
    vm.runInNewContext(code,{module:mod,exports:mod.exports,Response,process:{env:{NODE_ENV:'development'}},require:name=>{
      if(!(name in mocks))throw new Error(`Unexpected dependency ${name}`);return mocks[name];
    }});
    return mod.exports;
  };
  const original='12345678-1234-4234-8234-123456789abc',generated='87654321-4321-4321-8321-cba987654321';
  const start=await load('../app/dev/contacts-sql-1091/start/route.ts',{'node:crypto':{randomUUID:()=>generated},'next/server':{NextResponse:FakeResponse}});
  const demoUrl=new URL('http://localhost/dev/contacts-sql-1091/start');
  const existing=start.GET({nextUrl:demoUrl,cookies:{get:()=>({value:original})}});
  assert.equal(existing.status,303);assert.equal(existing.setCookies.length,0);
  demoUrl.searchParams.set('live','1');
  const fresh=start.GET({nextUrl:demoUrl,cookies:{get:()=>undefined}});
  assert.equal(fresh.headers.get('Location'),'/dev/contacts-sql-1091?live=1');
  assert.equal(fresh.setCookies[0][1],generated);assert.equal(fresh.setCookies[0][2].httpOnly,true);
  let released=0,allow=true;
  const reset=await load('../app/dev/contacts-sql-1091/reset/route.ts',{
    'next/server':{NextResponse:FakeResponse},
    '@/lib/request-security':{assertTrustedMutationRequest:()=>{if(!allow)throw new Error('untrusted');}},
    '@/lib/contacts-pglite-demo-server':{releaseSyntheticDemo1091:async()=>{released++;}},
  });
  const ok=await reset.POST({});assert.equal(ok.status,303);assert.equal(released,1);
  assert.equal(ok.headers.get('Location'),'/dev/contacts-sql-1091/start');assert.equal(ok.setCookies[0][2].maxAge,0);
  allow=false;assert.equal((await reset.POST({})).status,400);assert.equal(released,1);
});

test('jeu et carte à la même adresse : un seul groupe autorisé, sources intactes',async()=>{
  const db=new PGlite('memory://');
  const scope='00000000-0000-4000-8000-000000000001';
  const email='louise.robert@example.test';
  const cardId='10000000-0000-4000-8000-000000000021';
  const gameAnchor='legacy:game-and-card';
  const list=async({user='user-a',site='site-a',query=email,source='all',page=1,loyalty=scope}={})=>
    (await db.query('select public.contacts_projection_b2_list_1091($1,$2,$3,$4,$5,1,$6,$7,$8,$9) as data',
      [user,'wa',site,query,page,source,'all','recent',loyalty])).rows[0].data;
  const detail=async(event='all',loyalty=scope)=>(await db.query(
    'select public.contacts_history_detail_b2($1,$2,$3,1,25,true,$4,$5,$6) as data',
    ['user-a','wa','site-a',gameAnchor,event,loyalty])).rows[0].data;
  try {
    await prepareSyntheticContactsB2(db);
    const alone=await list();
    assert.equal(alone.total,1);
    assert.equal(alone.rows[0].id,'loyalty:'+cardId);
    await db.query("insert into leads(id,campaign_id,first_name,email,created_at,status) values ('game-and-card','game-a','Ancien prénom témoin',$1,'2026-04-04','lost')",[email]);
    await db.exec("select public.contacts_projection_tick_1091('site-a',200,50)");
    const grouped=await list();
    assert.equal(grouped.total,1);
    assert.equal(grouped.uniqueAddresses,1);
    assert.equal(grouped.participations,1);
    assert.equal(grouped.rows[0].id,gameAnchor);
    assert.equal(grouped.rows[0].sources,2);
    assert.deepEqual(grouped.rows[0].sourceTypes,['game','loyalty']);
    assert.match(grouped.rows[0].firstSourceAt,/^2026-04-04/);
    assert.equal((await list({source:'loyalty',query:'Ancien prénom témoin'})).rows[0].id,gameAnchor);
    assert.equal((await list({source:'game'})).total,1);
    assert.deepEqual((await list({page:2})).rows,[]);
    const unified=await detail();
    assert.equal(unified.rows[0].sources,2);
    assert.deepEqual(unified.rows[0].sourceTypes,['game','loyalty']);
    assert.equal((await detail('loyalty')).historyTotal,9);
    assert.equal((await detail('game')).historyTotal,1);
    assert.equal((await detail('loyalty',null)).historyTotal,0);
    assert.deepEqual((await list({loyalty:null})).rows[0].sourceTypes,['game']);
    assert.equal((await list({site:'site-b'})).authorized,false);
    await db.query("insert into loyalty_identity_restrictions_1066(workspace_id,scope_id,identity_id) select workspace_id,scope_id,identity_id from loyalty_identity_contacts_1058 where contact_id=$1",[cardId]);
    assert.deepEqual((await list()).rows[0].sourceTypes,['game']);
    assert.equal((await detail('loyalty')).historyTotal,0);
    await db.exec("insert into demo_erased_leads values ('game-and-card')");
    assert.equal((await list()).total,0);
    assert.equal((await detail()).total,0);
    assert.equal((await db.query("select count(*)::int as count from loyalty_identity_contacts_1058 where contact_id=$1",[cardId])).rows[0].count,1);
  } finally {await db.close();}
});
