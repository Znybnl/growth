import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { participationDates } from "./participation-metrics.ts";
import { issueParticipationToken, verifyParticipationToken } from "./participation-token.ts";
import { recordScratchParticipation } from "./public-participation.ts";

const migration = readFileSync(new URL("../../../../supabase/migrations/20261013120000_participation_metrics_496.sql", import.meta.url), "utf8");
const rollback = readFileSync(new URL("../../../../supabase/rollback/20261013120000_participation_metrics_496.sql", import.meta.url), "utf8");
const source = name => readFileSync(new URL("../../../../supabase/migrations/" + name, import.meta.url), "utf8");
async function database() {
  const db = new PGlite();
  await db.exec("create role anon; create role authenticated; create role service_role bypassrls; set time zone 'UTC';");
  const initial = source("20260611_init_full_project.sql");
  for (const name of ["merchants", "campaigns", "campaign_actions", "prizes", "leads", "campaign_events"]) {
    await db.exec(initial.match(new RegExp("create table if not exists public\\." + name + " \\([\\s\\S]*?\\n\\);"))[0]);
  }
  await db.exec("alter table campaigns add column campaign_local_settings jsonb default '{}';");
  const sessions = source("20260619_public_draw_sessions.sql");
  await db.exec(sessions.slice(0, sessions.indexOf("create or replace function")));
  await db.exec(source("20260805_scratch_participation_on_first_touch.sql"));
  const finalize = source("20260714_participation_interval_and_email_lock.sql");
  await db.exec(finalize.slice(finalize.indexOf("create or replace function public.finalize_draw_session_and_create_lead"), finalize.indexOf("revoke all on function")));
  await db.exec(source("20260701_review_clicked_actions_metric.sql"));
  await db.exec(source("20260714_fix_reward_reset_metrics.sql"));
  await db.exec("alter table leads enable row level security; alter table campaign_events enable row level security; grant all on all tables in schema public to service_role;");
  await db.exec(migration);
  await db.exec(`insert into merchants(id,company_name,logo_text) values('m','Commerce fictif','Logo'),('other','Autre','Logo');
    insert into campaigns(id,merchant_id,title,goal_type,cta_label,success_metric,accent_ink,accent_paper,accent_signal,game_type)
    values('wheel','m','Roue','social_follow','Jouer','Participation','#000','#fff','#123','wheel'),
    ('scratch','m','Ticket','social_follow','Jouer','Participation','#000','#fff','#123','scratch'),
    ('foreign','other','Autre','social_follow','Jouer','Participation','#000','#fff','#123','scratch');`);
  return db;
}
const summary = async (db, c) => (await db.query("select * from get_campaign_data_summary($1)", [c])).rows[0];
const session = (db, c, id) => db.query("select * from create_draw_session($1,$2)", [c,id]);
const played = async (db, c, id) => (await db.query("select record_draw_session_participation($1,$2) ok", [c,id])).rows[0].ok;
const finalize = (db, id, lead, email) => db.query("select * from finalize_draw_session_and_create_lead($1,$2,$3,$4,$5)", [id,lead,"Fictif",email,false]);

test("roue perdante anonyme, scan seul et ticket préparé : compteurs indépendants", async () => {
  const db = await database(); try {
    await db.exec("insert into campaign_events(id,campaign_id,event_type) values('scan','wheel','scan');");
    assert.equal((await summary(db,"wheel")).games_count,0);
    await session(db,"wheel","s-wheel"); await session(db,"scratch","s-scratch");
    assert.equal((await summary(db,"wheel")).games_count,1);
    assert.equal((await summary(db,"wheel")).leads_count,0);
    assert.equal((await summary(db,"wheel")).daily_stats.at(-1).participations,1);
    assert.equal((await summary(db,"scratch")).games_count,0);
    assert.equal(await played(db,"scratch","s-scratch"),true);
    assert.equal(await played(db,"scratch","s-scratch"),true);
    const ticket = await summary(db,"scratch");
    assert.equal(ticket.games_count,1); assert.equal(ticket.leads_count,0);
    assert.equal(ticket.daily_stats.at(-1).participations,1);
    assert.equal((await db.query("select count(*) n from campaign_events where campaign_id='scratch' and event_type='game_played'")).rows[0].n,1);
  } finally { await db.close(); }
});

test("gain/perte et formulaire ne créent pas de deuxième participation ; RPC réexécutable", async () => {
  const db = await database(); try {
    await session(db,"wheel","loss"); await finalize(db,"loss","l-lost","lost@example.test");
    let s = await summary(db,"wheel"); assert.equal(s.games_count,1); assert.equal(s.leads_count,1); assert.equal(s.wins_count,0);
    await db.exec("insert into prizes(id,campaign_id,label,probability) values('p','wheel','Lot fictif',100);");
    await session(db,"wheel","win");
    s=await summary(db,"wheel"); assert.equal(s.games_count,2); assert.equal(s.leads_count,1);
    await finalize(db,"win","l-win","win@example.test");
    assert.equal((await summary(db,"wheel")).games_count,2);
    await assert.rejects(()=>finalize(db,"win","duplicate","win@example.test"));
    await session(db,"scratch","ticket"); await played(db,"scratch","ticket");
    await finalize(db,"ticket","l-ticket","ticket@example.test");
    assert.equal(await played(db,"scratch","ticket"),true); // lost acknowledgement, even after finalization
    assert.equal((await summary(db,"scratch")).games_count,1);
    await session(db,"scratch","race"); await finalize(db,"race","l-race","race@example.test");
    assert.equal(await played(db,"scratch","race"),true);
    assert.equal((await summary(db,"scratch")).games_count,2);
    await db.exec(migration);
    assert.equal((await summary(db,"wheel")).games_count,2);
    const overview=(await db.query("select games_count,leads_count from get_merchant_campaign_overview('m') where id='wheel'")).rows[0];
    assert.deepEqual(overview,{games_count:2,leads_count:2});
  } finally { await db.close(); }
});

test("session étrangère, expirée, brouillon, inexistante, accès public et preview exclus", async () => {
  const db = await database(); try {
    await session(db,"scratch","expired");
    await db.exec("update draw_sessions set expires_at=now()-interval '1 minute' where id='expired';");
    assert.equal(await played(db,"scratch","expired"),false);
    await session(db,"scratch","draft"); await db.exec("update campaigns set is_active=false where id='scratch';");
    assert.equal(await played(db,"scratch","draft"),false);
    assert.equal(await played(db,"foreign","draft"),false);
    assert.equal(await played(db,"scratch","missing"),false);
    await db.exec("create table preview_participations(id text, campaign_id text); insert into preview_participations values('preview','wheel');");
    assert.equal((await summary(db,"wheel")).games_count,0);
    for (const role of ["anon","authenticated"]) {
      await db.exec("set role " + role);
      await assert.rejects(()=>db.query("select * from campaign_participations"),/permission denied/);
      await assert.rejects(()=>played(db,"scratch","draft"),/permission denied/);
      await assert.rejects(()=>db.query("select * from get_merchant_participation_activity('m')"),/permission denied/);
      await assert.rejects(()=>db.query("select * from get_merchant_participation_counts('m')"),/permission denied/);
      await assert.rejects(()=>db.query("select * from get_merchant_campaign_overview('m')"),/permission denied/);
      await db.exec("reset role");
    }
    await db.exec("set role service_role");
    assert.equal((await db.query("select count(*) n from campaign_participations")).rows[0].n,0);
    await db.exec("reset role");
  } finally { await db.close(); }
});

test("historique fiable dédoublonné, premier jour UTC complet, >1000 parties et sites isolés", async () => {
  const db=await database();try {
    await db.exec(`insert into campaign_events(id,campaign_id,event_type,metadata,created_at)
      select 'many-'||n,'wheel','game_played',jsonb_build_object('sessionId','historical-'||n),
      ((now() at time zone 'UTC')::date - 6)::timestamp at time zone 'UTC' from generate_series(1,1005) n;
      insert into campaign_events(id,campaign_id,event_type,metadata) values('duplicate','wheel','game_played','{"sessionId":"historical-1"}');
      insert into leads(id,campaign_id,first_name,email,status) values('legacy','wheel','Fictif','legacy@example.test','lost');
      insert into campaign_events(id,campaign_id,lead_id,event_type) values('old-event','wheel','legacy','game_played');`);
    assert.equal((await summary(db,"wheel")).games_count,1006);
    assert.equal((await summary(db,"wheel")).daily_stats[0].participations,1005);
    const days=(await db.query("select * from get_merchant_participation_activity('m')")).rows;
    assert.equal(days.reduce((n,d)=>n+d.participations,0),1006);
    assert.equal((await db.query("select * from get_merchant_participation_activity('other')")).rows.reduce((n,d)=>n+d.participations,0),0);
    await db.exec(rollback);
    assert.equal((await summary(db,"wheel")).games_count,1007); // previous raw event logic
    assert.equal((await summary(db,"wheel")).leads_count,1);
    assert.equal((await db.query("select count(*) n from campaign_events")).rows[0].n,1007);
  } finally {await db.close();}
});

test("helper mémoire : partie anonyme, contact rattaché, doublon, scan et date de jeu", () => {
  const event=(id,type,metadata={},leadId)=>({id,campaignId:"c",eventType:type,metadata,leadId,createdAt:"2026-10-12T23:59:00Z"});
  const lead={id:"l",campaignId:"c",createdAt:"2026-10-13T00:01:00Z"};
  const events=[event("a","game_played",{sessionId:"s"}),event("retry","game_played",{sessionId:"s"}),event("contact","lead_created",{sessionId:"s"},"l"),event("scan","scan")];
  assert.deepEqual(participationDates([lead],events),["2026-10-12T23:59:00Z"]);
  assert.equal(participationDates([],events).length,1);
  assert.equal(participationDates([],[event("scan","scan")]).length,0);
});

test("capacité signée : autre campagne/session, falsification, expiration et token de preview refusés", () => {
  const token=issueParticipationToken("c","s",new Date(Date.now()+60000).toISOString());
  assert.equal(verifyParticipationToken(token,"c","s"),true);
  for(const [value,c,s] of [[token,"other","s"],[token,"c","other"],[token+"a","c","s"],[token+".extra","c","s"],["preview-session-token","c","s"]]) assert.equal(verifyParticipationToken(value,c,s),false);
  assert.equal(verifyParticipationToken(issueParticipationToken("c","s",new Date(0).toISOString()),"c","s"),false);
});

test("client : premier grattage transmis sans coordonnées, retries idempotents et preview sans requête", async () => {
  const s={id:"s",campaignId:"c",participationToken:"signed",expiresAt:new Date(Date.now()+60000).toISOString()};
  const calls=[]; assert.equal(await recordScratchParticipation(s,async(url,options)=>{calls.push([url,options]);return new Response(null,{status:calls.length===1?503:200});}),true);
  assert.equal(calls.length,2);assert.equal(calls[0][0],"/api/public/draw/played");
  assert.equal(calls[0][1].body,calls[1][1].body);assert.equal(JSON.parse(calls[0][1].body).email,undefined);
  assert.equal(await recordScratchParticipation({...s,isPreview:true},()=>{throw Error("must not send")}),true);
  let n=0;assert.equal(await recordScratchParticipation(s,async()=>{n++;return new Response(null,{status:403});}),false);assert.equal(n,1);
});

test("collecte avant jeu : reprise, abandon, rattachement au grattage et gain sur la même fiche", async () => {
  const db = await database();
  try {
    await db.exec(source("20260714_compliance_and_maintenance.sql"));
    await db.exec(source("20260717_campaign_compliance_guardrails.sql"));
    await db.exec(source("20261023170000_google_click_participations_638.sql"));
    const metrics = source("20261013150000_consistent_metrics_498.sql");
    await db.exec("alter table leads add column redeemed_at timestamptz");
    await db.exec(metrics.slice(metrics.indexOf("create or replace view public.campaign_effective_redemptions"),
      metrics.indexOf("create or replace function public.get_campaign_metric_counts")));
    await db.exec(metrics.slice(metrics.indexOf("create or replace function public.record_marketing_click"),
      metrics.indexOf("create or replace function public.redeem_cashier_lead_prize")));
    await db.exec(`
      create table gain_test(lead_id text);
      create function public.queue_merchant_gain_notification() returns trigger language plpgsql as $$
      begin
        if new.status = 'claimed' then insert into gain_test values (new.id); end if;
        return new;
      end $$;
      create trigger queue_merchant_gain_notification after insert on leads
        for each row execute function public.queue_merchant_gain_notification();
    `);
    await db.exec(source("20261211120000_pre_game_contacts_and_visits_981.sql"));
    await db.exec(source("20261211130000_retroactive_visit_metrics_981.sql"));
    await db.exec(`insert into leads(id,campaign_id,first_name,email,marketing_consent,status,contact_visit_id,contact_pending)
      values('legacy-contact','scratch','Legacy','legacy@example.test',true,'lost','00000000-0000-4000-8000-000000000002',true)`);
    const leadsBeforeBackfill = (await summary(db, "scratch")).leads_count;
    await db.exec(source("20261216160000_pending_contact_without_outcome_981.sql"));
    await db.exec(source("20261219160000_resume_participation_1026.sql"));
    await db.exec(source("20260727_lead_capture_consent_required.sql"));
    await db.exec(source("20261227100000_optional_player_marketing_consent_1086.sql"));
    const [legacyContact] = (await db.query("select status, contact_pending, prize_id from leads where id = 'legacy-contact'")).rows;
    assert.equal(legacyContact.status, null);
    assert.equal(legacyContact.contact_pending, true);
    assert.equal(legacyContact.prize_id, null);
    assert.equal((await summary(db, "scratch")).leads_count, leadsBeforeBackfill);
    const visit = "00000000-0000-4000-8000-000000000001";
    await db.exec(`
      update campaigns set goal_type = 'lead_capture',
        campaign_local_settings = '{"emailCaptureEnabled":true}' where id = 'scratch';
      insert into campaign_actions(id,campaign_id,position,kind,label,url)
        values('google','scratch',0,'google','Avis','https://example.test');
      insert into prizes(id,campaign_id,label,probability,remaining_quantity)
        values('p','scratch','Lot fictif',100,1);
    `);
    await db.query(`insert into campaign_events(id,campaign_id,event_type,metadata) values
      ('opening','scratch','scan',jsonb_build_object('visitId',$1::uuid)),
      ('opening-retry','scratch','scan',jsonb_build_object('visitId',$1::uuid))`, [visit]);
    for (const role of ["anon", "authenticated"]) {
      await db.exec("set role " + role);
      await assert.rejects(() => db.query("select capture_pre_game_contact('scratch',$1,'fake','Fictif','fake@example.test',false)", [visit]), /permission denied/);
      await assert.rejects(() => db.query("select * from leads"), /permission denied/);
      await db.exec("reset role");
    }
    const prepare = () => db.query("select * from create_draw_session_with_visit('scratch','ticket',null,'google',$1)", [visit]);
    await assert.rejects(prepare, /Validez vos coordonnées/);
    const capture = id => db.query("select capture_pre_game_contact('scratch',$1,$2,'Fictif','player@example.test',true)", [visit, id]);
    await Promise.all([capture("contact"), capture("duplicate")]);
    const creationEvents = (await db.query("select event_type from campaign_events where lead_id='contact' order by event_type")).rows.map(row => row.event_type);
    assert.deepEqual(creationEvents, ["form_validated", "lead_created"]);
    const [captured] = (await db.query("select id, consent_timestamp, contact_pending, status from leads where id = 'contact'")).rows;
    assert.equal(captured.contact_pending, true);
    assert.equal(captured.status, null);
    assert.ok(captured.consent_timestamp);
    assert.equal((await summary(db, "scratch")).leads_count, 2);
    assert.equal((await summary(db, "scratch")).scans_count, 1);
    assert.equal((await db.query("select sum(scans)::int n from get_merchant_participation_activity('m')")).rows[0].n, 1);
    assert.equal((await summary(db, "scratch")).games_count, 0);
    assert.equal((await db.query("select remaining_quantity from prizes")).rows[0].remaining_quantity, 1);
    assert.equal((await db.query("select * from gain_test")).rows.length, 0);
    const click = (await db.query(
      "select record_marketing_click_with_visit('scratch','click','review_clicked','google','client',$1) event",
      [visit],
    )).rows[0].event;
    await db.query("update campaign_events set created_at=now()-interval '1 hour' where id=$1", [click.id]);
    await db.query("select * from create_draw_session_with_visit('scratch','ticket',$1,'google',$2)", [click.id, visit]);
    assert.equal((await summary(db, "scratch")).games_count, 0);
    const result = await db.query("select * from finalize_draw_session_and_create_lead('ticket','new-id','Autre','player@example.test',true)");
    assert.equal(result.rows[0].lead_id, captured.id);
    assert.equal(result.rows[0].first_name, "Fictif");
    // A delayed acknowledgement must still persist first-touch metadata.
    assert.equal(await played(db, "scratch", "ticket"), true);
    assert.equal(await played(db, "scratch", "ticket"), true);
    assert.equal((await summary(db, "scratch")).games_count, 1);
    assert.equal((await summary(db, "scratch")).leads_count, 2);
    assert.equal((await summary(db, "scratch")).wins_count, 1);
    const [lead] = (await db.query("select * from leads where id = 'contact'")).rows;
    assert.equal(lead.contact_pending, false);
    assert.equal((await db.query("select count(*)::int n from campaign_events where lead_id='contact' and event_type='lead_created'")).rows[0].n, 1);
    assert.equal((await db.query("select metadata->>'sessionId' session from campaign_events where lead_id='contact' and event_type='lead_created'")).rows[0].session, "ticket");
    await assert.rejects(() => db.query("select capture_pre_game_contact('scratch',$1,'repeat','Fictif','player@example.test',true)", ["00000000-0000-4000-8000-000000000003"]), /OKADO_PARTICIPATION_COOLDOWN/);
    assert.equal(lead.status, "claimed");
    assert.deepEqual(lead.consent_timestamp, captured.consent_timestamp);
    assert.equal(lead.prize_label_snapshot, "Lot fictif");
    assert.deepEqual((await db.query("select * from gain_test")).rows, [{ lead_id: captured.id }]);
    const events = (await db.query("select event_type, metadata from campaign_events order by event_type")).rows;
    assert.deepEqual(events.map(event => event.event_type),
      ["form_validated", "game_played", "lead_created", "prize_won", "review_clicked", "scan", "scan"]);
    for (const event of events) {
      assert.equal(event.metadata.visitId, visit);
      assert.doesNotMatch(JSON.stringify(event.metadata), /player@example.test|Fictif/);
    }
    assert.equal((await db.query("select marketing_action_clicked from campaign_participation_marketing")).rows[0].marketing_action_clicked, true);
    for (const role of ["anon", "authenticated"]) {
      await db.exec("set role " + role);
      await assert.rejects(() => db.query("select check_pre_game_cooldown_1026()"), /permission denied/);
      await db.exec("reset role");
    }
    const secondClick = (await db.query(
      "select record_marketing_click_with_visit('scratch','click-2','review_clicked','google','client',$1) event",
      [visit],
    )).rows[0].event;
    assert.notEqual(secondClick.id, click.id);
    assert.equal((await summary(db, "scratch")).actions_count, 1);
    assert.equal((await summary(db, "scratch")).action_volumes[0].value, 1);
    await db.query(`insert into campaign_events(id,campaign_id,event_type,metadata) values
      ('legacy-click-1','scratch','review_clicked','{"actionId":"google","sessionId":"old-page"}'),
      ('legacy-click-2','scratch','review_clicked','{"actionId":"google","sessionId":"old-page"}')`);
    assert.equal((await summary(db, "scratch")).actions_count, 2);
    assert.equal((await summary(db, "scratch")).action_volumes[0].value, 2);
    await db.query("select record_marketing_click_with_visit('scratch','later-click','review_clicked','google','later',$1)",
      ["00000000-0000-4000-8000-000000000002"]);
    await db.exec("insert into campaign_events(id,campaign_id,event_type,metadata) values('historical-click','scratch','review_clicked','{\"actionId\":\"google\"}')");
    assert.equal((await summary(db, "scratch")).actions_count, 4);
    assert.equal((await summary(db, "scratch")).action_volumes[0].value, 4);
    await db.query(`insert into campaign_events(id,campaign_id,event_type,metadata) values
      ('next-open','scratch','scan',jsonb_build_object('visitId',$1::uuid))`,
      ["00000000-0000-4000-8000-000000000002"]);
    assert.equal((await summary(db, "scratch")).scans_count, 2);
    assert.equal((await db.query("select sum(scans)::int n from get_merchant_participation_activity('m')")).rows[0].n, 2);

    const refusalVisit = "00000000-0000-4000-8000-000000000004";
    const captureRefusal = (id, consent) => db.query(
      "select capture_pre_game_contact('scratch',$1,$2,'Fictif','refus@example.test',$3)",
      [refusalVisit, id, consent],
    );
    await db.exec(source("20261227100000_optional_player_marketing_consent_1086.sql"));
    await db.exec("set role service_role");
    await captureRefusal("refused-contact", false);
    await captureRefusal("refused-retry", null);
    await assert.rejects(() => captureRefusal("different-retry", true), /Un formulaire différent/);
    await db.exec("reset role");
    const readRefusedContact = async () => (await db.query(`
      select marketing_consent, consent_timestamp, consent_policy_version, consent_source,
        contact_pending, status from leads where id = 'refused-contact'
    `)).rows[0];
    const refusedContact = {
      marketing_consent: false, consent_timestamp: null, consent_policy_version: null,
      consent_source: null, contact_pending: true, status: null,
    };
    assert.deepEqual(await readRefusedContact(), refusedContact);
    await db.exec("update prizes set remaining_quantity = 1 where id = 'p'");
    await db.query("select * from create_draw_session_with_visit('scratch','refused-ticket',null,'google',$1)", [refusalVisit]);
    // The recorded choice is authoritative, even if finalization submits true.
    const refusedResult = await db.query(
      "select * from finalize_draw_session_and_create_lead('refused-ticket','unused','Fictif','refus@example.test',true)",
    );
    assert.equal(refusedResult.rows[0].lead_id, "refused-contact");
    assert.equal(refusedResult.rows[0].prize_id, "p");
    assert.deepEqual(await readRefusedContact(), { ...refusedContact, contact_pending: false, status: "claimed" });
    assert.equal((await db.query("select count(*)::int n from leads where id in ('refused-retry','different-retry')")).rows[0].n, 0);

    await db.exec(readFileSync(new URL("../../../../supabase/rollback/20261219160000_resume_participation_1026.sql", import.meta.url), "utf8"));
    assert.equal((await db.query("select count(*)::int n from pg_trigger where tgname='pre_game_cooldown_1026'")).rows[0].n, 0);
  } finally { await db.close(); }
});
