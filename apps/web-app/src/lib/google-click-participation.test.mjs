import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { issueMarketingClickToken, verifyMarketingClickToken, issueParticipationToken, publicPlayerToken } from './participation-token.ts';
import { requiresGoogleClick, GOOGLE_CLICK_WARNING_VERSION, GOOGLE_CLICK_WARNING_TEXT } from './google-click-policy.ts';

const source = name => readFileSync(new URL('../../../../supabase/migrations/' + name, import.meta.url), 'utf8');
const versionFix = '20261024150000_google_warning_versions_643.sql';
async function database({ applyVersionFix = true } = {}) {
  const db = new PGlite();
  await db.exec("create role anon; create role authenticated; create role service_role bypassrls; set time zone 'UTC';");
  const initial = source('20260611_init_full_project.sql');
  for (const name of ['merchants','campaigns','campaign_actions','prizes','leads','campaign_events']) {
    await db.exec(initial.match(new RegExp('create table if not exists public\\.' + name + ' \\([\\s\\S]*?\\n\\);'))[0]);
  }
  await db.exec("alter table campaigns add column campaign_local_settings jsonb default '{}';");
  const sessions = source('20260619_public_draw_sessions.sql');
  await db.exec(sessions.slice(0,sessions.indexOf('create or replace function')));
  await db.exec(source('20260805_scratch_participation_on_first_touch.sql'));
  await db.exec(source('20261013120000_participation_metrics_496.sql'));
  await db.exec(source('20261023170000_google_click_participations_638.sql'));
  if (applyVersionFix) await db.exec(source(versionFix));
  await db.exec(`insert into merchants(id,company_name,logo_text) values('m','Fictif','Logo'),('other','Autre','Logo');
    insert into campaigns(id,merchant_id,title,goal_type,cta_label,success_metric,accent_ink,accent_paper,accent_signal,game_type)
    values('wheel','m','Roue','review_prompt','Jouer','Participation','#000','#fff','#123','wheel'),
    ('scratch','m','Ticket','review_prompt','Jouer','Participation','#000','#fff','#123','scratch'),
    ('foreign','other','Autre','review_prompt','Jouer','Participation','#000','#fff','#123','wheel');
    insert into campaign_actions(id,campaign_id,position,kind,label,url) values
    ('google','wheel',0,'google','Avis','https://example.test'),('instagram','scratch',0,'instagram','Suivre','https://example.test');`);
  return db;
}
const receipt='00000000-0000-4000-8000-000000000001';
const settings=id=>JSON.stringify({googleClickRequired:true,googleClickAcceptanceId:id});
async function accept(db,merchant='m',id=receipt,version=GOOGLE_CLICK_WARNING_VERSION) {
  await db.query("insert into google_click_warning_acceptances(id,merchant_id,actor_user_id,warning_version,warning_text) values($1,$2,'user',$3,$4)",[id,merchant,version,GOOGLE_CLICK_WARNING_TEXT]);
}
async function click(db,id='click',campaign='wheel',action='google',kind='google') {
  await db.query("insert into campaign_events(id,campaign_id,event_type,metadata) values($1,$2,$3,$4::jsonb)",
    [id,campaign,kind==='google'?'review_clicked':'social_clicked',JSON.stringify({actionId:action,actionKind:kind})]);
}

test('preuve de clic : signature, périmètre, expiration et séparation preview/participation', () => {
  const token=issueMarketingClickToken('wheel','click','google');
  assert.deepEqual(verifyMarketingClickToken(token,'wheel'),{eventId:'click',actionId:'google'});
  assert.equal(verifyMarketingClickToken(token,'foreign'),null);
  assert.equal(verifyMarketingClickToken(token+'.extra','wheel'),null);
  assert.equal(verifyMarketingClickToken(token.slice(0,-2)+'aa','wheel'),null);
  assert.equal(verifyMarketingClickToken(issueParticipationToken('wheel','click',new Date(Date.now()+10000).toISOString()),'wheel'),null);
  const now=Date.now; try { Date.now=()=>now()+31*60*1000; assert.equal(verifyMarketingClickToken(token,'wheel'),null); } finally { Date.now=now; }
  assert.equal(publicPlayerToken(new Request('https://example.test',{headers:{cookie:'okado_player_wheel=player; other=x'}}),'wheel'),'player');
  assert.equal(requiresGoogleClick(true,'google'),true);
  for(const kind of ['instagram','custom',undefined]) assert.equal(requiresGoogleClick(true,kind),false);
  assert.equal(requiresGoogleClick(false,'google'),false);
});

test('acceptation privée : refus absent/étranger, association unique et nouvelle confirmation à la réactivation', async () => {
  const db=await database(); try {
    await assert.rejects(()=>db.query('update campaigns set campaign_local_settings=$1 where id=\'wheel\'',[settings(receipt)]),/Acceptez/);
    await accept(db);
    await assert.rejects(()=>db.query('update campaigns set campaign_local_settings=$1 where id=\'foreign\'',[settings(receipt)]),/Acceptez/);
    await db.query('update campaigns set campaign_local_settings=$1 where id=\'wheel\'',[settings(receipt)]);
    assert.equal((await db.query('select campaign_id from google_click_warning_acceptances')).rows[0].campaign_id,'wheel');
    await assert.rejects(()=>db.query('update campaigns set campaign_local_settings=$1 where id=\'scratch\'',[settings(receipt)]),/Acceptez/);
    await db.exec("update campaigns set campaign_local_settings=jsonb_set(campaign_local_settings,'{googleClickRequired}','false') where id='wheel'");
    await assert.rejects(()=>db.query('update campaigns set campaign_local_settings=$1 where id=\'wheel\'',[settings(receipt)]),/nouveau/);
    const freshReceipt='00000000-0000-4000-8000-000000000002';
    await accept(db,'m',freshReceipt);
    await db.query("update campaigns set campaign_local_settings=$1 where id='wheel'",[settings(freshReceipt)]);
    for(const role of ['anon','authenticated']) {
      await db.exec('set role '+role);
      await assert.rejects(()=>db.query('select * from google_click_warning_acceptances'),/permission denied/);
      await assert.rejects(()=>db.query('select * from campaign_participation_marketing'),/permission denied/);
      await assert.rejects(()=>db.query("select * from create_draw_session_with_marketing('wheel','x')"),/permission denied/);
      await db.exec('reset role');
    }
  } finally { await db.close(); }
});

test('migration #643 : accepte la version applicative courante, préserve v1 et refuse les versions inconnues', async () => {
  const db=await database({applyVersionFix:false}); try {
    await accept(db,'m',receipt,'2026-10-23-v1');
    await db.query("update campaigns set campaign_local_settings=$1 where id='wheel'",[settings(receipt)]);
    const currentReceipt='00000000-0000-4000-8000-000000000002';
    await accept(db,'m',currentReceipt);
    const before=(await db.query('select * from google_click_warning_acceptances order by id')).rows;
    await assert.rejects(()=>db.query("update campaigns set campaign_local_settings=$1 where id='scratch'",[settings(currentReceipt)]),/Acceptez/);
    await db.exec(source(versionFix));
    await db.exec(source(versionFix)); // Safe to retry this function-only migration.
    await db.exec(readFileSync(new URL('../../../../supabase/checks/google_warning_versions_643.sql',import.meta.url),'utf8'));
    assert.deepEqual((await db.query('select * from google_click_warning_acceptances order by id')).rows,before);
    await db.query("update campaigns set campaign_local_settings=$1 where id='wheel'",[settings(receipt)]);
    await db.query("update campaigns set campaign_local_settings=$1 where id='scratch'",[settings(currentReceipt)]);
    await db.query("update campaigns set campaign_local_settings=$1 where id='scratch'",[settings(currentReceipt)]);
    assert.equal((await db.query('select campaign_id from google_click_warning_acceptances where id=$1',[currentReceipt])).rows[0].campaign_id,'scratch');
    assert.equal((await db.query('select warning_version from google_click_warning_acceptances where id=$1',[currentReceipt])).rows[0].warning_version,GOOGLE_CLICK_WARNING_VERSION);
    const unknown='00000000-0000-4000-8000-000000000003';
    await accept(db,'m',unknown,'unapproved-future-version');
    await assert.rejects(()=>db.query("update campaigns set campaign_local_settings=$1 where id='wheel'",[settings(unknown)]),/Acceptez/);
    const foreign='00000000-0000-4000-8000-000000000004';
    await accept(db,'other',foreign);
    await assert.rejects(()=>db.query("update campaigns set campaign_local_settings=$1 where id='wheel'",[settings(foreign)]),/Acceptez/);
    assert.equal((await db.query("select campaign_local_settings->>'googleClickAcceptanceId' id from campaigns where id='wheel'")).rows[0].id,receipt);
    await db.exec(readFileSync(new URL('../../../../supabase/rollback/'+versionFix,import.meta.url),'utf8'));
    assert.equal((await db.query('select count(*) n from google_click_warning_acceptances')).rows[0].n,4);
    await db.query("update campaigns set campaign_local_settings=$1 where id='wheel'",[settings(receipt)]);
    await assert.rejects(()=>db.query("update campaigns set campaign_local_settings=$1 where id='scratch'",[settings(currentReceipt)]),/Acceptez/);
    await db.exec(source(versionFix));
    await db.query("update campaigns set campaign_local_settings=$1 where id='scratch'",[settings(currentReceipt)]);
  } finally { await db.close(); }
});

test('vraie RPC de sauvegarde : v2 bloque atomiquement avant correction puis conserve lots et actions après migration', async () => {
  const db=await database({applyVersionFix:false}); try {
    await db.exec('alter table prizes add column purchase_required boolean not null default false');
    const saveSource=source('20260811_purchase_required_per_prize.sql');
    const start=saveSource.indexOf('create or replace function public.save_campaign_setup(');
    await db.exec(saveSource.slice(start,saveSource.indexOf('$$;',start)+3));
    await db.exec("insert into prizes(id,campaign_id,label,total_quantity,remaining_quantity,probability,estimated_unit_cost) values('headspa','wheel','Soin',5,3,5,69)");
    await accept(db);
    const original=(await db.query("select to_jsonb(c) payload from campaigns c where id='wheel'")).rows[0].payload;
    const actions=(await db.query("select id,campaign_id,position,kind,label,url from campaign_actions where campaign_id='wheel' order by id")).rows;
    const prizes=(await db.query("select * from prizes where campaign_id='wheel' order by id")).rows;
    const payload={...original,title:'Jeu enregistré'};
    const args=[JSON.stringify(payload),JSON.stringify(actions),JSON.stringify(prizes),settings(receipt)];
    const save=()=>db.query('select public.save_campaign_setup($1::jsonb,$2::jsonb,$3::jsonb,$4::jsonb) id',args);
    await assert.rejects(save,/Acceptez/);
    assert.deepEqual((await db.query("select to_jsonb(c) payload from campaigns c where id='wheel'")).rows[0].payload,original);
    assert.deepEqual((await db.query("select * from prizes where campaign_id='wheel' order by id")).rows,prizes);
    assert.equal((await db.query('select campaign_id from google_click_warning_acceptances')).rows[0].campaign_id,null);
    await db.exec(source(versionFix));
    assert.equal((await save()).rows[0].id,'wheel');
    assert.equal((await db.query("select title from campaigns where id='wheel'")).rows[0].title,payload.title);
    assert.equal((await db.query('select campaign_id from google_click_warning_acceptances')).rows[0].campaign_id,'wheel');
    assert.deepEqual((await db.query("select * from prizes where campaign_id='wheel' order by id")).rows,prizes);
    const savedActions=(await db.query("select id,campaign_id,position,kind,label,url from campaign_actions where campaign_id='wheel' order by id")).rows;
    assert.deepEqual(savedActions,actions);
    assert.equal((await db.query('select count(*) n from campaign_events')).rows[0].n,0);
  } finally { await db.close(); }
});

test('roue/ticket : type serveur attaché à chaque participation anonyme, refus des clics expirés, étrangers ou réutilisés', async () => {
  const db=await database(); try {
    await db.query("select * from create_draw_session_with_marketing('wheel','no-click')");
    assert.equal((await db.query("select marketing_action_clicked from campaign_participation_marketing")).rows[0].marketing_action_clicked,false);
    await accept(db); await db.query("update campaigns set campaign_local_settings=$1 where id='wheel'",[settings(receipt)]);
    await assert.rejects(()=>db.query("select * from create_draw_session_with_marketing('wheel','blocked',null,'google')"),/Cliquez/);
    assert.equal((await db.query("select count(*) n from draw_sessions where id='blocked'")).rows[0].n,0);
    await click(db);
    await db.query("select * from create_draw_session_with_marketing('wheel','with-click','click','google')");
    const row=(await db.query("select * from campaign_participation_marketing where participation_id='session:with-click'")).rows[0];
    assert.equal(row.marketing_action_clicked,true); assert.equal(row.marketing_action_kind,'google');
    assert.equal((await db.query('select count(*) n from leads')).rows[0].n,0,'la perte anonyme est attribuée sans contact');
    await db.exec("insert into prizes(id,campaign_id,label,total_quantity,remaining_quantity,probability,estimated_unit_cost) values('prize','wheel','Lot',2,2,100,1)");
    await click(db,'stock');
    await db.query("select * from create_draw_session_with_marketing('wheel','stock-session','stock','google')");
    await assert.rejects(()=>db.query("select * from create_draw_session_with_marketing('wheel','stock-duplicate','stock','google')"),/unique|duplicate/);
    assert.equal((await db.query("select remaining_quantity from prizes where id='prize'")).rows[0].remaining_quantity,1,'le refus est atomique avec la réservation de stock');
    await assert.rejects(()=>db.query("select * from create_draw_session_with_marketing('wheel','reused','click','google')"),/unique|duplicate/);
    await assert.rejects(()=>db.query("select * from create_draw_session_with_marketing('scratch','foreign','click','instagram')"),/Clic/);
    await click(db,'social','scratch','instagram','instagram');
    await db.query("select * from create_draw_session_with_marketing('scratch','ticket','social','instagram')");
    assert.equal((await db.query("select count(*) n from campaign_participation_marketing where campaign_id='scratch'")).rows[0].n,0);
    await db.query("select record_draw_session_participation('scratch','ticket')");
    await db.query("select record_draw_session_participation('scratch','ticket')");
    const ticket=(await db.query("select * from campaign_participation_marketing where campaign_id='scratch'")).rows;
    assert.equal(ticket.length,1); assert.equal(ticket[0].marketing_action_kind,'instagram');
    await db.exec("delete from draw_sessions where id='ticket'");
    assert.equal((await db.query("select marketing_action_kind from campaign_participation_marketing where campaign_id='scratch'")).rows[0].marketing_action_kind,'instagram');
    await click(db,'old'); await db.exec("update campaign_events set created_at=now()-interval '31 minutes' where id='old'");
    await assert.rejects(()=>db.query("select * from create_draw_session_with_marketing('wheel','old-session','old','google')"),/Clic/);
  } finally { await db.close(); }
});

test('rollback : ancienne RPC disponible, journal et snapshots conservés',async()=>{
  const db=await database(); try {
    await accept(db); await click(db);
    await db.query("select * from create_draw_session_with_marketing('wheel','before-rollback','click','google')");
    await db.exec(readFileSync(new URL('../../../../supabase/rollback/20261023170000_google_click_participations_638.sql',import.meta.url),'utf8'));
    assert.equal((await db.query('select count(*) n from google_click_warning_acceptances')).rows[0].n,1);
    assert.equal((await db.query("select metadata->>'marketingActionKind' kind from campaign_events where event_type='game_played'")).rows[0].kind,'google');
    assert.equal((await db.query("select * from create_draw_session('wheel','after-rollback')")).rows.length,1);
  } finally { await db.close(); }
});

test('sauvegarde de campagne : le refus des réglages annule toute création ou modification', async () => {
  const db = await database();
  try {
    await db.exec('alter table prizes add column purchase_required boolean default false');
    await db.exec(source('20261211010000_wizard_stock_975.sql'));
    await db.exec("insert into prizes(id,campaign_id,label,total_quantity,remaining_quantity,probability,estimated_unit_cost) values('lot','wheel','Lot',20,7,30,0)");
    const original = (await db.query("select to_jsonb(c) payload from campaigns c where id='wheel'")).rows[0].payload;
    const snapshot = async () => (await db.query(`select
      (select jsonb_agg(to_jsonb(c) order by id) from campaigns c) as campaigns,
      (select jsonb_agg(to_jsonb(a) order by id) from campaign_actions a) as actions,
      (select jsonb_agg(to_jsonb(p) order by id) from prizes p) as prizes`)).rows[0];
    const before = await snapshot();

    for (const id of ['wheel', 'nouveau']) {
      const campaign = { ...original, id, title: 'Titre à annuler' };
      const action = { id: `${id}-action`, campaign_id: id, position: 0, kind: 'google', label: 'Avis', url: 'https://example.test' };
      const prize = { id: `${id}-lot`, campaign_id: id, label: 'Nouveau lot', total_quantity: 3, remaining_quantity: 3, probability: 20, estimated_unit_cost: 0 };
      await assert.rejects(() => db.query('select public.save_campaign_setup($1, $2, $3, $4)', [
        JSON.stringify(campaign), JSON.stringify([action]), JSON.stringify([prize]), JSON.stringify({ googleClickRequired: true }),
      ]), /Acceptez/);
      assert.deepEqual(await snapshot(), before);
    }
  } finally { await db.close(); }
});

test('wizard #975 : relecture, gain entre ouverture et sauvegarde, conflit puis confirmation', async () => {
  const db = await database();
  try {
    await db.exec('alter table prizes add column purchase_required boolean default false');
    await db.exec(source('20261211010000_wizard_stock_975.sql'));
    for (const role of ['anon', 'authenticated', 'service_role']) {
      const grant = await db.query("select has_function_privilege($1, 'save_campaign_setup(jsonb,jsonb,jsonb,jsonb)', 'execute') allowed", [role]);
      assert.equal(grant.rows[0].allowed, role === 'service_role');
    }
    const campaign = (await db.query("select to_jsonb(c) payload from campaigns c where id='wheel'")).rows[0].payload;
    const prize = { id: 'lot', label: 'Soin', total_quantity: 20, remaining_quantity: 7, probability: 100, estimated_unit_cost: 0 };
    const save = (edit, title = 'Jeu') => db.query(
      "select save_campaign_setup($1, '[]', $2, '{}')",
      [JSON.stringify({ ...campaign, title }), JSON.stringify([{ ...prize, ...edit }])],
    );
    const read = async () => (await db.query("select remaining_quantity, total_quantity from prizes where id='lot'")).rows[0];
    await save({});
    await save({ expected_remaining_quantity: 7, remaining_quantity: 12 });
    assert.deepEqual(await read(), { total_quantity: 20, remaining_quantity: 12 });
    // The draw commits after the editor has loaded the stock of 12.
    await db.query("select * from create_draw_session('wheel','gain-concurrent')");
    await save({ remaining_quantity: 12 }, 'Titre conservé');
    assert.equal((await read()).remaining_quantity, 11);
    await assert.rejects(save({ expected_remaining_quantity: 12, remaining_quantity: 0 }, 'Titre refusé'), error =>
      error.code === 'P0975' && JSON.parse(error.detail).current === 11);
    assert.equal((await db.query("select title from campaigns where id='wheel'")).rows[0].title, 'Titre conservé');
    await save({ expected_remaining_quantity: 11, remaining_quantity: 0 });
    assert.equal((await read()).remaining_quantity, 0);
    await save({ expected_remaining_quantity: 0, remaining_quantity: null });
    assert.deepEqual(await read(), { total_quantity: 20, remaining_quantity: null });
    await save({ expected_remaining_quantity: null, remaining_quantity: 4 });
    assert.equal((await read()).remaining_quantity, 4);
    await db.exec("insert into leads(id,campaign_id,first_name,email,prize_id,status) values ('win','wheel','Test','test@example.test','lot','claimed')");
    await assert.rejects(
      db.query("select save_campaign_setup($1, '[]', '[]', '{}')", [JSON.stringify(campaign)]),
      error => error.code === 'P0978' && JSON.parse(error.detail)[0] === 'lot',
    );
    await save({ probability: 0 });
    assert.deepEqual(await read(), { total_quantity: 20, remaining_quantity: 4 });
    assert.equal((await db.query("select prize_id from leads where id='win'")).rows[0].prize_id, 'lot');

  } finally { await db.close(); }
});
