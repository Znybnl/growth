import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { renderMerchantGainNotification } from "./merchant-gain-notification-email.ts";

const migration = readFileSync(new URL("../../../../supabase/migrations/20261006_merchant_gain_notifications_473.sql",import.meta.url),"utf8");
const schemaCompatibilityMigration = readFileSync(new URL("../../../../supabase/migrations/20261007_fix_gain_notification_claim_lead_name_schema.sql",import.meta.url),"utf8");
const multiNotificationMigration = readFileSync(new URL("../../../../supabase/migrations/20261007_multi_gain_notifications_484.sql",import.meta.url),"utf8");
const digestContextMigration = readFileSync(new URL("../../../../supabase/migrations/20261007110000_gain_notification_digest_context_484.sql",import.meta.url),"utf8");
const userPreferenceMigration = readFileSync(new URL("../../../../supabase/migrations/20261205_user_gain_notification_preferences_928.sql",import.meta.url),"utf8");
const accessMigration = readFileSync(new URL("../../../../supabase/migrations/20261218230000_merchant_notification_access_1019.sql",import.meta.url),"utf8");
const accessRollback = readFileSync(new URL("../../../../supabase/rollback/20261218230000_merchant_notification_access_1019.sql",import.meta.url),"utf8");
const digestContextRollback = readFileSync(new URL("../../../../supabase/rollback/20261007110000_gain_notification_digest_context_484.sql",import.meta.url),"utf8");
const rollback = readFileSync(new URL("../../../../supabase/rollback/20261006_merchant_gain_notifications_473.sql",import.meta.url),"utf8");
async function database(applyChannelMigration = true) {
  const db = new PGlite();
  await db.exec(`
    create role anon; create role authenticated; create role service_role;
    create table merchants(id text primary key,company_name text,workspace_id text,location_status text,time_zone text);
    create table merchant_users(id text primary key,email text);
    create table merchant_workspace_memberships(id text primary key,workspace_id text,merchant_user_id text,role text,status text);
    create table merchant_membership_locations(membership_id text,merchant_id text);
    create table campaigns(id text primary key,merchant_id text,title text,game_type text,is_active boolean not null default true);
    create table prizes(id text primary key,campaign_id text,label text,total_quantity integer,remaining_quantity integer,created_at timestamptz default now());
    create table leads(id text primary key,campaign_id text,prize_id text,status text,created_at timestamptz,first_name text,reward_expires_at timestamptz,redeemed_at timestamptz);
    create table preview_participations(like leads);
    insert into merchants values ('a','Institut Démo','w','active','Europe/Paris'),('a2','Deuxième site','w','active','Europe/Paris'),('b','Autre site','w2','active','Europe/Paris');
    insert into merchant_users values ('u','owner@example.test'),('v','other@example.test'),('m','multi@example.test');
    insert into merchant_workspace_memberships values
      ('wu','w','u','owner','active'),('wv','w2','v','manager','active'),
      ('wm-a','w','m','manager','active'),('wm-b','w2','m','manager','active');
    insert into merchant_membership_locations values ('wv','b'),('wm-a','a'),('wm-b','b');
    insert into campaigns(id,merchant_id,title,game_type) values ('c','a','Jeu Démo','wheel'),('s','a','Ticket Démo','scratch'),('x','b','Autre Jeu','wheel'),('inactive','a','Jeu arrêté','wheel');
    update campaigns set is_active=false where id='inactive';
    insert into prizes(id,campaign_id,label,total_quantity,remaining_quantity) values
      ('p','c','Soin offert',10,0),('ps','s','-10% PROCHAINE VISITE',null,null),
      ('px','x','Autre lot',8,4),('pi','inactive','Lot inactif',5,0);
  `);
  await db.exec(migration);
  await db.exec(schemaCompatibilityMigration);
  if (applyChannelMigration) await db.exec(multiNotificationMigration);
  if (applyChannelMigration) await db.exec(digestContextMigration);
  if (applyChannelMigration) await db.exec(userPreferenceMigration);
  return db;
}
const pref = (db,f="daily",user="u",site="a") =>
  db.query("select set_merchant_gain_notification_preference($1,$2,$3)",[user,site,f]);
const prefs = (db,frequencies,user="u",site="a") =>
  db.query("select set_merchant_gain_notification_preferences($1,$2,$3)",[user,site,frequencies]);
const gain = (db,id,date,c="c",p="p",status="claimed") =>
  db.query("insert into leads(id,campaign_id,prize_id,status,created_at) values ($1,$2,$3,$4,$5)",[id,c,p,status,date]);
async function claim(db,date,lead=null) {
  return (await db.query("select claim_merchant_gain_notification($1,$2) job",[date,lead])).rows[0].job;
}
const finish = (db,job,sent=true,date="2026-10-06T07:00:00Z") =>
  db.query("select finish_merchant_gain_notification($1,$2,$3,$4,$5)",[job.id,job.lease_token,sent,sent?"provider-demo":null,date]);

test("#1019 notifications : association obligatoire même pour owner, isolation et rollback",async()=>{
  const db=await database();
  try {
    await db.exec(accessMigration);
    const allowed=async (user,site)=>(await db.query("select can_receive_merchant_gain_notification($1,$2) ok",[user,site])).rows[0].ok;
    assert.equal(await allowed("u","a"),false);
    await assert.rejects(()=>prefs(db,["daily"],"u","a"),/Access denied/);
    await db.exec("insert into merchant_membership_locations values ('wu','a'),('wu','b')");
    assert.equal(await allowed("u","a"),true);
    assert.equal(await allowed("u","a2"),false);
    assert.equal(await allowed("u","b"),false);
    await prefs(db,["daily"],"u","a");
    assert.deepEqual((await db.query("select merchant_id from merchant_gain_notification_preferences where user_id='u' order by merchant_id")).rows,[{merchant_id:"a"}]);
    await db.exec("update merchant_workspace_memberships set status='suspended' where id='wu'");
    assert.equal(await allowed("u","a"),false);
    await db.exec("update merchant_workspace_memberships set status='active' where id='wu'; delete from merchant_membership_locations where membership_id='wu'");
    for (const role of ["anon","authenticated"]) {
      await db.exec(`set role ${role}`);
      await assert.rejects(()=>allowed("u","a"),/permission denied/);
      await assert.rejects(()=>db.query("select set_merchant_gain_notification_user_preferences('u',array['daily'])"),/permission denied/);
      await db.exec("reset role");
    }
    await db.exec(accessRollback);
    assert.equal(await allowed("u","a"),true);
    assert.deepEqual((await db.query("select enabled_frequencies from merchant_gain_notification_user_preferences where user_id='u'")).rows[0].enabled_frequencies,["daily"]);
  } finally { await db.close(); }
});

test("migration : conserve les sélections et associe l'outbox existant à son canal",async()=>{
  const db=await database(false);
  try {
    await pref(db,"daily");
    await pref(db,"weekly","u","a2");
    await gain(db,"already-prepared","2026-10-05T12:00Z");
    await gain(db,"still-pending","2026-10-06T12:00Z");
    const prepared=await claim(db,"2026-10-06T07:00Z");
    assert.equal(prepared.frequency,"daily");
    await db.exec(multiNotificationMigration);
    await db.exec(digestContextMigration);
    await db.exec(userPreferenceMigration);
    assert.deepEqual((await db.query("select enabled_frequencies from merchant_gain_notification_user_preferences where user_id='u'")).rows[0].enabled_frequencies,["daily","weekly"]);
    assert.deepEqual((await db.query("select distinct enabled_frequencies from merchant_gain_notification_preferences where user_id='u'")).rows.map(row=>row.enabled_frequencies),[["daily","weekly"]]);
    assert.deepEqual((await db.query("select lead_id,frequency,job_id from merchant_gain_notification_events order by lead_id")).rows.map(row=>[row.lead_id,row.frequency,row.job_id===null]),[
      ["already-prepared","daily",false],["still-pending","daily",true],
    ]);
    assert.equal((await db.query("select id from merchant_gain_notification_jobs where id=$1",[prepared.id])).rows.length,1);
  } finally { await db.close(); }
});

test("une préférence globale par utilisateur alimente les établissements autorisés sans mélanger les comptes",async()=>{
  const db=await database();
  try {
    await prefs(db,["instant","daily"],"m","a");
    await prefs(db,["weekly"],"v","b");
    await gain(db,"site-a","2026-10-06T09:00Z","c","p");
    await gain(db,"site-b","2026-10-06T09:00Z","x","px");
    assert.deepEqual((await db.query("select merchant_id,frequency from merchant_gain_notification_events where user_id='m' and frequency='instant' order by merchant_id")).rows,
      [{merchant_id:"a",frequency:"instant"},{merchant_id:"b",frequency:"instant"}]);
    assert.deepEqual((await db.query("select merchant_id,frequency from merchant_gain_notification_events where user_id='v' order by merchant_id,frequency")).rows,
      [{merchant_id:"b",frequency:"weekly"}]);
    const jobs=[await claim(db,"2026-10-06T09:01Z"),await claim(db,"2026-10-06T09:01Z")];
    assert.deepEqual(jobs.map(job=>job.merchant_id).sort(),["a","b"]);
    assert.equal(jobs[0].recipient,"multi@example.test");
    await db.exec("delete from merchant_membership_locations where membership_id='wm-b'");
    assert.equal((await db.query("select authorize_merchant_gain_notification($1,$2) ok",[jobs[1].id,jobs[1].lease_token])).rows[0].ok,false);
  } finally { await db.close(); }
});

test("désactivé par défaut, activation non rétroactive, gains réels roue/ticket seulement",async()=>{
  const db=await database();
  try {
    await gain(db,"old","2026-10-05T10:00Z");
    assert.equal((await db.query("select count(*)::int n from merchant_gain_notification_events")).rows[0].n,0);
    await pref(db);
    await gain(db,"real","2026-10-05T12:00Z");
    await gain(db,"scratch","2026-10-05T13:00Z","s","ps");
    await gain(db,"lost","2026-10-05T14:00Z","c",null,"lost");
    await gain(db,"other","2026-10-05T14:00Z","x","px");
    await db.exec("insert into preview_participations(id,campaign_id,prize_id,status,created_at) values ('preview','c','p','claimed','2026-10-05T14:00Z')");
    const job=await claim(db,"2026-10-06T07:00Z");
    assert.equal(job.frequency,"daily");assert.equal(job.gains.length,2);
    assert.deepEqual(job.gains.map(g=>g.leadId),["real","scratch"]);
    assert.equal(job.recipient,"owner@example.test");
    await finish(db,job);assert.equal(await claim(db,"2026-10-06T07:01Z"),null);
    assert.deepEqual((await db.query("select gains from merchant_gain_notification_jobs")).rows[0].gains,[]);
  }finally{await db.close();}
});
test("un même gain rejoint chaque canal choisi et peut être notifié immédiatement puis dans les synthèses",async()=>{
  const db=await database();
  try {
    await prefs(db,["instant","daily","weekly","monthly","daily"]);
    await gain(db,"multi","2026-10-05T12:00Z");
    assert.deepEqual((await db.query("select frequency from merchant_gain_notification_events order by array_position(array['instant','daily','weekly','monthly'],frequency)")).rows.map(row=>row.frequency),["instant","daily","weekly","monthly"]);
    const instant=await claim(db,"2026-10-05T12:01Z","multi");
    assert.equal(instant.frequency,"instant");assert.deepEqual(instant.gains.map(g=>g.leadId),["multi"]);
    await finish(db,instant);
    const daily=await claim(db,"2026-10-06T07:00Z");
    assert.equal(daily.frequency,"daily");assert.deepEqual(daily.gains.map(g=>g.leadId),["multi"]);
    await finish(db,daily);
    const weekly=await claim(db,"2026-10-12T07:00Z");
    assert.equal(weekly.frequency,"weekly");assert.deepEqual(weekly.gains.map(g=>g.leadId),["multi"]);
    await finish(db,weekly);
    const monthly=await claim(db,"2026-11-01T08:00Z");
    assert.equal(monthly.frequency,"monthly");assert.deepEqual(monthly.gains.map(g=>g.leadId),["multi"]);
  } finally { await db.close(); }
});
test("ajouter un canal n'est pas rétroactif et retirer un canal préserve les autres",async()=>{
  const db=await database();
  try {
    await prefs(db,["daily"]);await gain(db,"before","2026-10-05T12:00Z");
    await prefs(db,["daily","weekly"]);
    assert.deepEqual((await db.query("select frequency from merchant_gain_notification_events where lead_id='before'")).rows.map(row=>row.frequency),["daily"]);
    await gain(db,"after","2026-10-06T12:00Z");
    assert.deepEqual((await db.query("select frequency from merchant_gain_notification_events where lead_id='after' order by frequency")).rows.map(row=>row.frequency),["daily","weekly"]);
    const daily=await claim(db,"2026-10-07T07:00Z");assert.equal(daily.frequency,"daily");
    await prefs(db,["weekly"]);
    assert.equal((await db.query("select status,gains from merchant_gain_notification_jobs where id=$1",[daily.id])).rows[0].status,"cancelled");
    assert.equal((await db.query("select count(*)::int n from merchant_gain_notification_events where frequency='daily'")).rows[0].n,0);
    assert.equal((await db.query("select count(*)::int n from merchant_gain_notification_events where frequency='weekly'")).rows[0].n,1);
  } finally { await db.close(); }
});
test("fréquences et fuseaux : 09h locale, lundi et premier du mois, périodes non chevauchantes",async()=>{
  for (const [frequency,date,before,due] of [
    ["daily","2026-10-05T21:59Z","2026-10-06T06:59Z","2026-10-06T07:00Z"],
    ["weekly","2026-10-09T12:00Z","2026-10-12T06:59Z","2026-10-12T07:00Z"],
    ["monthly","2026-10-15T12:00Z","2026-11-01T07:59Z","2026-11-01T08:00Z"],
    ["daily","2026-10-25T00:30Z","2026-10-26T07:59Z","2026-10-26T08:00Z"],
  ]) {
    const db=await database();
    try {await pref(db,frequency);await gain(db,"g",date);
      assert.equal(await claim(db,before),null,`pas avant 09h ${frequency}`);
      const job=await claim(db,due);assert.equal(job.gains.length,1);
      assert.ok(new Date(job.period_start)<=new Date(date));assert.ok(new Date(job.period_end)>new Date(date));
    }finally{await db.close();}
  }
});
test("immédiat : un e-mail par gain même horodatage ; lease, reprise et déduplication",async()=>{
  const db=await database();
  try {await pref(db,"instant");await gain(db,"a","2026-10-06T09:00Z");await gain(db,"b","2026-10-06T09:00Z");
    await db.exec("update leads set first_name='Camille' where id='a'");
    const first=await claim(db,"2026-10-06T09:01Z","a");assert.equal(first.gains.length,1);
    assert.equal(first.gains[0].firstName,"Camille");assert.equal(first.gains[0].lastName,null);
    assert.equal(await claim(db,"2026-10-06T09:02Z","a"),null);
    const retried=await claim(db,"2026-10-06T09:07Z","a");
    assert.equal(retried.id,first.id);assert.notEqual(retried.lease_token,first.lease_token);
    await finish(db,first,true,"2026-10-06T09:07Z");
    assert.equal((await db.query("select status from merchant_gain_notification_jobs where id=$1",[first.id])).rows[0].status,"sending");
    await finish(db,retried,true,"2026-10-06T09:07Z");
    assert.equal(await claim(db,"2026-10-06T09:08Z","a"),null);
    assert.equal((await claim(db,"2026-10-06T09:08Z","b")).gains.length,1);
  }finally{await db.close();}
});

test("un événement immédiat resté sans tâche est repris par le worker général",async()=>{
  const db=await database();
  try {
    await pref(db,"instant");await gain(db,"queued","2026-10-06T09:00Z");
    assert.equal((await db.query("select job_id from merchant_gain_notification_events where lead_id='queued'")).rows[0].job_id,null);
    const recovered=await claim(db,"2026-10-06T09:01Z");
    assert.deepEqual(recovered.gains.map(g=>g.leadId),["queued"]);
    assert.notEqual((await db.query("select job_id from merchant_gain_notification_events where lead_id='queued'")).rows[0].job_id,null);
  }finally{await db.close();}
});

test("passage quotidien : reprise indépendante dans les 23h, sans anticiper la synthèse du matin",async()=>{
  const db=await database();
  try {
    await pref(db);await gain(db,"monday","2026-10-05T12:00Z");
    const original=await claim(db,"2026-10-06T08:00Z");
    await finish(db,original,false,"2026-10-06T08:00Z");
    await gain(db,"tuesday","2026-10-06T14:00Z");
    const recovered=await claim(db,"2026-10-07T03:15Z");
    assert.equal(recovered.id,original.id);assert.deepEqual(recovered.gains,original.gains);
    assert.equal(recovered.attempts,2);
    await finish(db,recovered,true,"2026-10-07T03:15Z");
    assert.equal(await claim(db,"2026-10-07T03:16Z"),null);
    const morning=await claim(db,"2026-10-07T08:00Z");
    assert.deepEqual(morning.gains.map(g=>g.leadId),["tuesday"]);
  }finally{await db.close();}
});
test("listing complet en parties numérotées, sans limite arbitraire de gains",async()=>{
  const db=await database();
  try {await pref(db);
    await db.exec("insert into leads(id,campaign_id,prize_id,status,created_at) select 'g'||n,'c','p','claimed','2026-10-05T12:00Z'::timestamptz from generate_series(1,85)n");
    const jobs=[];for(let n=0;n<3;n++){const job=await claim(db,"2026-10-06T07:00Z");jobs.push(job);await finish(db,job);}
    assert.deepEqual(jobs.map(j=>j.gains.length).sort((a,b)=>a-b),[5,40,40]);
    assert.ok(jobs.every(j=>j.parts===3));assert.equal(new Set(jobs.flatMap(j=>j.gains.map(g=>g.leadId))).size,85);
    assert.deepEqual(jobs.map(j=>j.part),[1,2,3]);
    assert.equal(await claim(db,"2026-10-06T07:00Z"),null);
  }finally{await db.close();}
});
test("changer ou désactiver des canaux ne rejoue pas les gains historiques",async()=>{
  const db=await database();
  try {await pref(db,"monthly");await gain(db,"g","2026-10-05T12:00Z");
    await pref(db,"daily");assert.equal(await claim(db,"2026-10-06T07:00Z"),null);
    assert.equal((await db.query("select count(*)::int n from merchant_gain_notification_events")).rows[0].n,0);
    await gain(db,"new","2026-10-06T12:00Z");const job=await claim(db,"2026-10-07T07:00Z");assert.equal(job.gains.length,1);
    await pref(db,"disabled");assert.equal(await claim(db,"2026-10-06T07:06Z"),null);
    await pref(db,"daily");assert.equal(await claim(db,"2026-10-07T07:00Z"),null);
    await gain(db,"newer","2026-10-07T12:00Z");assert.equal((await claim(db,"2026-10-08T07:00Z")).gains[0].leadId,"newer");
  }finally{await db.close();}
});
test("permission retirée, site archivé, e-mail changé et reset de gain bloquent la reprise",async()=>{
  for(const mutation of [
    "update merchant_workspace_memberships set status='suspended' where id='wu'",
    "update merchants set location_status='archived' where id='a'",
    "update merchant_users set email='changed@example.test' where id='u'",
    "update leads set status='lost',prize_id=null where id='g'",
  ]) {const db=await database();
    try {await pref(db,"instant");await gain(db,"g","2026-10-06T09:00Z");
      const job=await claim(db,"2026-10-06T09:01Z");await db.exec(mutation);
      assert.equal((await db.query("select authorize_merchant_gain_notification($1,$2) ok",[job.id,job.lease_token])).rows[0].ok,false);
      assert.equal(await claim(db,"2026-10-06T09:07Z"),null);
    }finally{await db.close();}
  }
});
test("RLS et RPC privées, autorisations multisites, conservation des données et rollback",async()=>{
  const db=await database();
  try {await assert.rejects(pref(db,"daily","u","b"),/Access denied/);
    await pref(db,"weekly","v","b");
    await db.exec("update merchant_workspace_memberships set role='manager' where id='wu'");
    await assert.rejects(pref(db),/Access denied/);
    await db.exec("insert into merchant_membership_locations values ('wu','a')");
    await pref(db);
    const before=await db.query("select * from campaigns order by id");
    await db.exec(migration);assert.deepEqual(await db.query("select * from campaigns order by id"),before);
    for(const role of ["anon","authenticated"]){await db.exec(`set role ${role}`);
      await assert.rejects(db.query("select * from merchant_gain_notification_events"),/permission denied/);
      await assert.rejects(db.query("select * from merchant_gain_notification_user_preferences"),/permission denied/);
      await assert.rejects(db.exec("select claim_merchant_gain_notification()"),/permission denied/);await db.exec("reset role");}
    await db.exec(rollback);assert.deepEqual(await db.query("select * from campaigns order by id"),before);
    assert.equal((await db.query("select frequency from merchant_gain_notification_preferences where user_id='u'")).rows[0].frequency,"disabled");
  }finally{await db.close();}
});
test("pas de reprise ambiguë après 23h, payload et clé stables pendant la reprise",async()=>{
  const db=await database();
  try {await pref(db,"instant");await gain(db,"g","2026-10-06T09:00Z");
    const original=await claim(db,"2026-10-06T09:01Z");
    await db.exec("update merchants set company_name='Changed' where id='a'");
    const retry=await claim(db,"2026-10-06T09:07Z");assert.equal(retry.merchant_name,original.merchant_name);assert.deepEqual(retry.gains,original.gains);
    assert.equal(await claim(db,"2026-10-07T09:00Z"),null);
    assert.equal((await db.query("select status from merchant_gain_notification_jobs")).rows[0].status,"needs_review");
  }finally{await db.close();}
});
test("payload exact persistant et privé, nouvelle lease/release sans régénération",async()=>{
  const db=await database();
  try {await pref(db,"instant");await gain(db,"g","2026-10-06T09:00Z");
    const job=await claim(db,"2026-10-06T09:01Z");
    const payload={subject:"Original",html:"<p>Original</p>",text:"Original",from:"Okado <test@example.test>"};
    const prepare=(token,value,at)=>db.query("select prepare_merchant_gain_notification_payload($1,$2,$3,$4) payload",[job.id,token,JSON.stringify(value),at]);
    assert.deepEqual((await prepare(job.lease_token,payload,"2026-10-06T09:02Z")).rows[0].payload,payload);
    const retry=await claim(db,"2026-10-06T09:07Z");
    assert.equal((await prepare(job.lease_token,payload,"2026-10-06T09:08Z")).rows[0].payload,null);
    assert.deepEqual((await prepare(retry.lease_token,{...payload,html:"<p>New deployment</p>"},"2026-10-06T09:08Z")).rows[0].payload,payload);
    await assert.rejects(prepare(retry.lease_token,{...payload,to:"injected@example.test"},"2026-10-06T09:08Z"),/Invalid payload/);
    await finish(db,retry,true,"2026-10-06T09:08Z");
    assert.equal((await db.query("select email_payload from merchant_gain_notification_jobs")).rows[0].email_payload,null);
  }finally{await db.close();}
});
test("effacement d’une participation et désactivation effacent aussi les snapshots",async()=>{
  const db=await database();
  try {await pref(db,"instant");await gain(db,"g","2026-10-06T09:00Z");
    const job=await claim(db,"2026-10-06T09:01Z");
    await db.exec("delete from leads where id='g'");
    const redacted=(await db.query("select status,gains,recipient from merchant_gain_notification_jobs where id=$1",[job.id])).rows[0];
    assert.deepEqual(redacted,{status:"cancelled",gains:[],recipient:null});
    assert.equal((await db.query("select count(*)::int n from merchant_gain_notification_events")).rows[0].n,0);
    await gain(db,"g2","2026-10-06T09:02Z");await claim(db,"2026-10-06T09:03Z");await pref(db,"disabled");
    assert.ok((await db.query("select gains,recipient from merchant_gain_notification_jobs")).rows.every(j=>j.gains.length===0&&j.recipient===null));
  }finally{await db.close();}
});
test("travailleurs simultanés : une seule lease par gain ; périodes manquées récupérées",async()=>{
  const db=await database();
  try {await pref(db,"daily");
    await gain(db,"older","2026-10-03T12:00Z");await gain(db,"newer","2026-10-05T12:00Z");
    const jobs=(await Promise.all([claim(db,"2026-10-06T07:00Z"),claim(db,"2026-10-06T07:00Z")])).filter(Boolean);
    assert.equal(jobs.length,2);assert.equal(new Set(jobs.map(j=>j.id)).size,2);
    assert.deepEqual(jobs.flatMap(j=>j.gains.map(g=>g.leadId)),["older","newer"]);
    assert.equal(await claim(db,"2026-10-06T07:01Z"),null);
  }finally{await db.close();}
});
const input={merchantName:"Institut Démo",merchantId:"a",frequency:"daily",timeZone:"Europe/Paris",periodStart:"2026-10-05T22:00Z",periodEnd:"2026-10-06T22:00Z",origin:"https://app.okado.app",
  gains:[{leadId:"g",campaignId:"c",campaignTitle:"Jeu Démo",prizeLabel:"Soin offert",wonAt:"2026-10-06T12:00Z",firstName:"Camille",lastName:"Martin"}]};
test("rendu nominatif autorisé, listing détaillé, statut de retrait exclusif à l'expiration",()=>{
  for(const frequency of ["instant","daily","weekly","monthly"]){
    const email=renderMerchantGainNotification({...input,frequency});
    assert.match(email.html,/Soin offert/);assert.match(email.text,/06\/10.*14:00/);
    assert.match(email.html,/location=a/);assert.doesNotMatch(email.html,/QR code|Code de retrait|participant@example/);
    assert.match(email.html,/Camille Martin/);assert.match(email.text,/Camille Martin/);
    assert.match(email.html,/les établissements auxquels vous avez accès/);
    assert.doesNotMatch(email.html,/✦ Okado|<img|Vos gains/);
    assert.match(email.html,/modifier vos options de notification/);
    assert.match(email.html,/\/api\/merchant\/gain-notifications\/account\?location=a/);
    assert.match(email.text,/\/api\/merchant\/gain-notifications\/account\?location=a/);
  }
  const redeemed=renderMerchantGainNotification({...input,frequency:"daily",gains:[{...input.gains[0],rewardExpiresAt:"2026-11-06T12:00:00Z",redeemed:true}]});
  assert.match(redeemed.html,/Récupéré/);assert.doesNotMatch(redeemed.html,/6 novembre 2026/);
  const pending=renderMerchantGainNotification({...input,frequency:"daily",gains:[{...input.gains[0],rewardExpiresAt:"2026-11-06T12:00:00Z",redeemed:false}]});
  assert.match(pending.html,/À utiliser avant le 6 novembre 2026/);assert.doesNotMatch(pending.html,/Récupéré/);
  const noExpiry=renderMerchantGainNotification({...input,frequency:"monthly",gains:[{...input.gains[0],rewardExpiresAt:null,redeemed:false}]});
  assert.match(noExpiry.html,/Sans date d'expiration/);
  const hostile=renderMerchantGainNotification({...input,merchantName:"<script>alert(1)</script>",gains:[{...input.gains[0],firstName:"<script>bad</script>",lastName:"<img src=x>",prizeLabel:"<img src=x onerror=alert(1)>"}]});
  assert.doesNotMatch(hostile.html,/<script|<img src=x/);assert.match(hostile.html,/&lt;img/);
  assert.throws(()=>renderMerchantGainNotification({...input,gains:[]}),/vide/);
  assert.throws(()=>renderMerchantGainNotification({...input,origin:"javascript:alert(1)"}));
});

test("KPI de retraits suit redeemed_at, inclut un gain antérieur et les stocks sont limités à l'établissement actif",async()=>{
  const db=await database();
  try {
    await gain(db,"won-before-period","2026-10-01T12:00Z");
    await db.exec("update leads set status='redeemed',redeemed_at='2026-10-06T12:00Z' where id='won-before-period'");
    await gain(db,"redeemed-before-period","2026-10-01T12:00Z");
    await db.exec("update leads set status='redeemed',redeemed_at='2026-10-05T21:59:59Z' where id='redeemed-before-period'");
    await gain(db,"other-merchant","2026-10-01T12:00Z","x","px","redeemed");
    await db.exec("update leads set redeemed_at='2026-10-06T12:00Z' where id='other-merchant'");
    const result=await db.query(
      "select get_merchant_gain_notification_digest_context($1,$2,$3) context",
      ["a","2026-10-05T22:00Z","2026-10-06T22:00Z"],
    );
    const context=result.rows[0].context;
    assert.equal(context.redeemedCount,1);
    assert.deepEqual(context.stocks.map(({campaignTitle,prizeLabel,totalQuantity,remainingQuantity})=>({campaignTitle,prizeLabel,totalQuantity,remainingQuantity})),[
      {campaignTitle:"Jeu Démo",prizeLabel:"Soin offert",totalQuantity:10,remainingQuantity:0},
      {campaignTitle:"Ticket Démo",prizeLabel:"-10% PROCHAINE VISITE",totalQuantity:null,remainingQuantity:null},
    ]);
    await db.exec("set role authenticated");
    await assert.rejects(db.query("select get_merchant_gain_notification_digest_context($1,$2,$3)",["a","2026-10-05T22:00Z","2026-10-06T22:00Z"]),/permission denied/);
    await db.exec("reset role");
    await db.exec(digestContextRollback);
    await assert.rejects(db.query("select get_merchant_gain_notification_digest_context($1,$2,$3)",["a","2026-10-05T22:00Z","2026-10-06T22:00Z"]),/function .* does not exist/);
  } finally { await db.close(); }
});

test("les synthèses montrent le KPI de retraits et les stocks épuisés/illimités, pas l'alerte immédiate",()=>{
  const digest=renderMerchantGainNotification({...input,frequency:"daily",redeemedCount:3,stocks:[
    {campaignTitle:"Jeu Démo",prizeLabel:"Soin offert",totalQuantity:10,remainingQuantity:0},
    {campaignTitle:"Ticket Démo",prizeLabel:"-10%",totalQuantity:null,remainingQuantity:null},
  ]});
  assert.match(digest.html,/Lots récupérés pendant la période/);
  assert.match(digest.html,/>3<\/p>/);
  assert.match(digest.html,/STOCK ÉPUISÉ/);
  assert.match(digest.html,/Illimité/);
  assert.match(digest.text,/Lots récupérés pendant la période : 3/);
  assert.match(digest.text,/STOCK ÉPUISÉ/);
  const instant=renderMerchantGainNotification({...input,frequency:"instant",redeemedCount:3,stocks:[
    {campaignTitle:"Jeu Démo",prizeLabel:"Soin offert",totalQuantity:10,remainingQuantity:0},
  ]});
  assert.doesNotMatch(instant.html,/Indicateurs de la période|Stocks des campagnes actives/);
  assert.doesNotMatch(instant.text,/Lots récupérés pendant la période|Stocks des campagnes actives/);
});

test("noms lus dans la participation, snapshot privé stable et expurgé à l’effacement",async()=>{
  for(const frequency of ["instant","daily","weekly","monthly"]){
    const db=await database();
    try{
      await pref(db,frequency);await gain(db,"named","2026-10-05T12:00Z");
      await db.exec("update leads set first_name='Camille' where id='named'");
      const job=await claim(db,"2026-11-02T08:00Z");
      assert.equal(job.gains[0].firstName,"Camille");assert.equal(job.gains[0].lastName,null);
      assert.deepEqual(Object.keys(job.gains[0]).sort(),["leadId","campaignId","campaignTitle","prizeLabel","wonAt","firstName","lastName","rewardExpiresAt","redeemed"].sort());
      assert.match(renderMerchantGainNotification({...input,frequency,gains:job.gains}).html,/Camille/);
      assert.doesNotMatch(renderMerchantGainNotification({...input,frequency,gains:job.gains}).html,/Martin/);
      await db.exec("update leads set first_name='Changed' where id='named'");
      const retry=await claim(db,"2026-11-02T08:06Z");
      assert.deepEqual(retry.gains,job.gains);
      const payload={subject:"Camille",html:"<p>Camille</p>",text:"Camille",from:"Okado <test@example.test>"};
      await db.query("select prepare_merchant_gain_notification_payload($1,$2,$3,$4)",[retry.id,retry.lease_token,JSON.stringify(payload),"2026-11-02T08:07Z"]);
      await db.exec("delete from leads where id='named'");
      const redacted=(await db.query("select status,gains,recipient,email_payload from merchant_gain_notification_jobs where id=$1",[job.id])).rows[0];
      assert.deepEqual(redacted,{status:"cancelled",gains:[],recipient:null,email_payload:null});
    }finally{await db.close();}
  }
});

test("anciens snapshots et noms manquants ou partiels, sans identité inventée",()=>{
  for(const frequency of ["instant","daily"]){
    for(const names of [{firstName:undefined,lastName:undefined},{firstName:null,lastName:null},{firstName:" ",lastName:" "}]){
      const email=renderMerchantGainNotification({...input,frequency,gains:[{...input.gains[0],...names}]});
      assert.match(email.html,/Nom non renseigné/);assert.match(email.text,/Nom non renseigné/);
      assert.doesNotMatch(email.html,/undefined|null|Camille/);
    }
  }
  assert.match(renderMerchantGainNotification({...input,frequency:"instant",gains:[{...input.gains[0],firstName:" Camille ",lastName:null}]}).text,/Camille a remporté/);
});

test("objets datés : journée réelle, semaine, changement de mois/année et parties",()=>{
  assert.equal(renderMerchantGainNotification({...input,frequency:"instant"}).subject,"Nouveau gain — Institut Démo");
  assert.equal(renderMerchantGainNotification(input).subject,"Les gains du 6 octobre 2026 — Institut Démo");
  for(const [periodStart,periodEnd,expected] of [
    ["2026-10-04T22:00Z","2026-10-11T22:00Z","Les gains du 5 au 11 octobre 2026 — Institut Démo"],
    ["2026-09-27T22:00Z","2026-10-04T22:00Z","Les gains du 28 septembre au 4 octobre 2026 — Institut Démo"],
    ["2026-12-27T23:00Z","2027-01-03T23:00Z","Les gains du 28 décembre 2026 au 3 janvier 2027 — Institut Démo"],
  ])assert.equal(renderMerchantGainNotification({...input,frequency:"weekly",periodStart,periodEnd}).subject,expected);
  assert.equal(renderMerchantGainNotification({...input,frequency:"monthly",periodStart:"2026-09-30T22:00Z",periodEnd:"2026-10-31T23:00Z",part:2,parts:3}).subject,"Les gains d’octobre 2026 — Institut Démo — partie 2/3");
});

test("notifications professionnelles : aucun pictogramme cadeau dans l’objet, le titre ou le texte",()=>{
  for(const frequency of ["instant","daily","weekly","monthly"]){
    const email=renderMerchantGainNotification({...input,frequency});
    for(const content of [email.subject,email.html,email.text]){
      assert.doesNotMatch(content,/🎁/);
    }
    if(frequency==="instant"){
      assert.match(email.html,/<h1[^>]*>Un nouveau gain<\/h1>/);
      assert.match(email.text,/\n\nUn nouveau gain\n\n/);
    }
  }
});
