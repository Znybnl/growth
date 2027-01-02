// Development-only synthetic database. It has no connection string and can
// only create a fresh temporary directory. PGlite is single-connection and
// is not evidence of PostgreSQL server concurrency or production safety.
import { randomUUID } from 'node:crypto';
import { realpathSync } from 'node:fs';
import { mkdtemp,readFile,rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename,dirname,join,resolve } from 'node:path';
import { PGlite } from '@electric-sql/pglite';

const file = path => readFile(new URL(`../../../${path}`,import.meta.url),'utf8');
const scope='00000000-0000-4000-8000-000000000001';
const args=query=>['user-a','wa','site-a',query.q,query.page,query.perPage,true,query.anchor??null,query.source??'all',query.marketing??'all',query.sort??'recent'];
const rpc='select public.contacts_history_list_1091($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) result';

function validateEmail(email) {
  if(typeof email!=='string'||email.length>254||!/^[a-z0-9][a-z0-9._+\-]*@example\.test$/i.test(email)) throw new Error('Synthetic address required');
}

export async function prepareSyntheticContactsB2(db, installB2 = installDemoMigrations) {
  await db.exec(await file('apps/web-app/src/lib/fixtures/contacts-history-1091-synthetic.sql'));
  const metrics=await file('supabase/migrations/20261211120000_pre_game_contacts_and_visits_981.sql');
  const view=metrics.match(/create or replace view public\.campaign_participations[\s\S]*?grant select on public\.campaign_participations to service_role;/i)?.[0];
  const consent=await file('supabase/migrations/20261220180000_crm_consent_1033.sql');
  const consentView=consent.match(/create view public\.crm_consent_preferences[\s\S]*?grant select on public\.crm_consent_preferences to service_role;/i)?.[0];
  const loyalty=await file('supabase/migrations/20261222100000_loyalty_1051.sql');
  const stamp=loyalty.match(/create function public\.loyalty_stamp_1051\([\s\S]*?\$\$;/i)?.[0];
  if (!view || !consentView || !stamp) throw new Error('Synthetic fixture definitions missing');
  await db.exec(view);await db.exec(consentView);
  await db.exec(`alter table crm_contacts alter column id set default gen_random_uuid(), alter column created_at set default now();
    alter table crm_contact_points alter column id set default gen_random_uuid(),
      add constraint crm_contact_points_kind_check check (kind='email');`);
  await db.exec(await file('apps/web-app/src/lib/fixtures/contacts-loyalty-b2-synthetic.sql'));
  await db.exec(stamp);
  await installB2(db);
  await db.query('insert into customer_scopes values ($1,$2,$3)',[scope,'wa','active']);
  await db.query('insert into customer_scope_locations values ($1,$2,$3,$4,null)',[scope,'wa','site-a','2020-01-01']);
  await db.exec("insert into leads(id,campaign_id,first_name,email,created_at,status) select 'demo-'||n,'game-a','Client fictif '||n,'client'||n||'@example.test','2026-04-01'::timestamptz,'lost' from generate_series(1,35) n");
  await db.query(`insert into public.loyalty_programs_1051 values
    ('10000000-0000-4000-8000-000000000001','wa',$1,true,12,'{"reward":"Café offert"}')`,[scope]);
  await db.query(`insert into public.loyalty_program_sites_1051 values
    ('wa',$1,'10000000-0000-4000-8000-000000000001','site-a',true,true)`,[scope]);
  const addCard=async(contact,identity,cycle,email,count,manual)=>{
    const enrolledAt=manual?'2026-05-10':'2026-05-01';
    await db.query(`insert into crm_contacts(id,workspace_id,scope_id,source,created_at,manual_first_name,manual_last_name)
      values ($1,'wa',$2,$3,$4,$5,$6)`,[contact,scope,manual?'manual':null,enrolledAt,manual?'Camille':null,manual?'Martin':null]);
    if(manual) await db.query(`insert into crm_contact_points(workspace_id,scope_id,contact_id,kind,value)
      values ('wa',$1,$2,'email',$3)`,[scope,contact,email]);
    await db.query("insert into loyalty_identities(id,workspace_id,scope_id,email,created_at) values ($1,'wa',$2,$3,$4)",[identity,scope,email,enrolledAt]);
    await db.query("insert into loyalty_identity_contacts_1058 values ('wa',$1,$2,$3)",[scope,identity,contact]);
    await db.query(`insert into loyalty_cycles_1051 values
      ($1,'wa',$2,'10000000-0000-4000-8000-000000000001',$3,10,'{"reward":"Boisson au choix"}','2026-05-10',null)`,[cycle,scope,contact]);
    await db.query(`insert into loyalty_stamps_1051(id,workspace_id,scope_id,program_id,contact_id,cycle_id,created_at)
      select gen_random_uuid(),'wa',$1,'10000000-0000-4000-8000-000000000001',$2,$3,'2026-05-10'::timestamptz+n*interval '1 day'
      from generate_series(1,$4::integer) n`,[scope,contact,cycle,count]);
  };
  await addCard('10000000-0000-4000-8000-000000000011','10000000-0000-4000-8000-000000000012',
    '10000000-0000-4000-8000-000000000013','camille.martin@example.test',7,true);
  await addCard('10000000-0000-4000-8000-000000000021','10000000-0000-4000-8000-000000000022',
    '10000000-0000-4000-8000-000000000023','louise.robert@example.test',3,false);
  const louise='10000000-0000-4000-8000-000000000021', previousCycle='10000000-0000-4000-8000-000000000024';
  const reward='10000000-0000-4000-8000-000000000025', program='10000000-0000-4000-8000-000000000001';
  await db.query(`insert into loyalty_cycles_1051 values
    ($1,'wa',$2,$3,$4,3,'{"reward":"Café offert"}','2026-05-01','2026-05-03')`,[previousCycle,scope,program,louise]);
  await db.query(`insert into loyalty_stamps_1051(workspace_id,scope_id,program_id,contact_id,cycle_id,created_at)
    select 'wa',$1,$2,$3,$4,'2026-05-01'::timestamptz+n*interval '1 day' from generate_series(0,2) n`,[scope,program,louise,previousCycle]);
  await db.query(`insert into loyalty_rewards_1051 values
    ($1,'wa',$2,$3,$4,$5,'{"reward":"Café offert"}','2026-05-03',3)`,[reward,scope,program,louise,previousCycle]);
  await db.query("insert into loyalty_reward_redemptions_1062 values ($1,'wa',$2,'2026-05-04')",[reward,scope]);
  await db.exec(`insert into leads(id,campaign_id,first_name,email,created_at,status) values
    ('demo-camille','game-a','Camille','camille.martin@example.test','2026-04-02','lost'),
    ('demo-ines','game-a','Inès','ines.fontaine@example.test','2026-04-02','lost'),
    ('demo-erased','game-a','Prénom fictif effacé','efface@example.test','2026-04-02','lost');
    insert into public.prizes values ('demo-redeemed-prize','game-a','Bon fictif');
    update public.leads set prize_id='demo-redeemed-prize',prize_label_snapshot='Bon fictif',
      status='redeemed',redeemed_at='2026-04-05' where id='demo-camille';
    insert into public.reward_email_deliveries values ('demo-email','game-a','demo-camille','2026-04-03');
    insert into public.reward_email_events values ('demo-email-delivered','demo-email','email.delivered','2026-04-04');`);
  if (installB2 === installDemoMigrations) {
    await db.exec("insert into demo_erased_leads values ('demo-erased'); update contacts_projection_capture_1091 set enabled=true; select public.contacts_projection_tick_1091('site-a',200,50)");
  }
}

async function installDemoMigrations(db) {
  await db.exec(await file('supabase/migrations/20261229190000_contacts_history_read_1091.sql'));
  // The local switch is a synthetic fixture for loss of coverage. It is
  // never accepted by the application's operational readiness mechanism.
  await db.exec(`create table demo_history_state(available boolean not null);
    insert into demo_history_state values (true);
    create or replace function public.contacts_history_erasure_unverified_1091()
    returns boolean language sql stable as $proof$ select not available from demo_history_state $proof$`);
  for (const migration of ['20261229210000_contacts_projection_queue_1091.sql','20261229220000_contacts_projection_storage_1091.sql',
    '20261229230000_contacts_projection_lead_ingest_1091.sql','20261229240000_contacts_projection_reader_1091.sql',
    '20261229260000_contacts_projection_wake_1091.sql','20261229270000_contacts_projection_event_capture_1091.sql',
    '20261229280000_contacts_projection_reconcile_1091.sql','20261229290000_contacts_projection_crm_queue_1091.sql',
    '20261230010000_contacts_projection_b1_list_1091.sql']) await db.exec(await file(`supabase/migrations/${migration}`));
  await db.exec(await file('supabase/migrations/20261230110000_contacts_manual_editor_b2.sql'));
  await db.exec(await file('supabase/migrations/20261230111000_contacts_loyalty_reader_b2.sql'));
  await db.exec(await file('supabase/migrations/20270102120000_contacts_loyalty_presentation_groups.sql'));
  await db.exec(`create table demo_erased_leads(id text primary key);
    create or replace function public.contacts_history_lead_visible_1091(p_workspace text,p_lead text)
    returns boolean language sql stable as $proof$
      select p_workspace='wa' and not exists(select 1 from demo_erased_leads d where d.id=p_lead)
    $proof$`);
  await db.exec('create or replace function public.contacts_projection_readiness_1091(p_workspace text,p_location text) returns boolean language sql stable as $$ select true $$');
}

async function openNativeSyntheticDb(port, expectedDirectory) {
  if (!expectedDirectory || !Number.isInteger(port) || port<1024 || port>65535) throw new Error('Disposable localhost PostgreSQL required');
  const {default:pg}=await import('pg');
  const options={host:'127.0.0.1',port,user:'postgres',connectionTimeoutMillis:1500};
  const control=new pg.Client({...options,database:'postgres'});
  await control.connect();
  const database='okado_contacts_demo_'+randomUUID().replaceAll('-','');
  try {
    const {rows:[marker]}=await control.query(`
      select current_setting('data_directory') as dir,shobj_description(oid,'pg_database') as fixture
      from pg_database where datname='okado_contacts_recovery_ci'`);
    if (marker?.fixture!=='Okado Contacts synthetic demo 1091' ||
        realpathSync.native(marker.dir)!==realpathSync.native(expectedDirectory)) throw new Error('Disposable localhost PostgreSQL required');
    await control.query(`create database ${database} template okado_contacts_recovery_ci`);
  } finally { await control.end(); }
  const pool=new pg.Pool({...options,database});
  const reader=new pg.Pool({...options,database,options:'-c role=service_role'});
  return {
    query:pool.query.bind(pool), exec:pool.query.bind(pool), read:reader.query.bind(reader),
    async transaction(work) {
      const conn=await pool.connect();
      try {
        await conn.query('begin');
        const result=await work(conn);
        await conn.query('commit');
        return result;
      } catch (error) { await conn.query('rollback'); throw error; }
      finally { conn.release(); }
    },
    async close() {
      await Promise.all([pool.end(),reader.end()]);
      const disposal=new pg.Client({...options,database:'postgres'});
      await disposal.connect();
      try { await disposal.query(`drop database ${database}`); } finally { await disposal.end(); }
    },
  };
}

export async function createSyntheticDemo1091({ inMemory = false } = {}) {
  if (process.env.NODE_ENV !== 'development') throw new Error('Synthetic development database only');
  const port=process.env.OKADO_CONTACTS_NATIVE_DEMO_PORT;
  const native=!inMemory && Boolean(port);
  const directory=inMemory || native ? null : await mkdtemp(join(tmpdir(),'okado-contacts-1091-synthetic-'));
  const db=native ? await openNativeSyntheticDb(Number(port),process.env.P103_TEST_DATA_DIRECTORY)
    : new PGlite(directory ?? 'memory://');
  try {
  if(!native) await prepareSyntheticContactsB2(db);
  const anchors=new Map(),reverse=new Map();let search='';
  let pending;
  const tick=()=>native ? db.read("select public.contacts_projection_pilot_work_1091('site-a',false,null)")
    : db.query("select public.contacts_projection_tick_1091('site-a',100,20)");
  async function wake(schedule) {
    if(!schedule) { await tick();return; }
    const change=Promise.withResolvers();
    pending=change.promise;
    void pending.catch(()=>{});
    const processChange=async()=>{
      try { await tick();change.resolve(); }
      catch(error) { change.reject(error); }
      finally { if(pending===change.promise) pending=undefined; }
    };
    try { schedule(processChange); }
    catch { await processChange(); }
  }
  return {
    setSearch(value) { if(typeof value!=='string'||value.length>100||/[\u0000-\u001f\u007f]/u.test(value)) throw new Error('Invalid search');search=value; },
    getSearch() { return search; },
    opaque(id) { let value=reverse.get(id);if(!value){value=randomUUID();reverse.set(id,value);anchors.set(value,id);}return value; },
    anchor(id) { return anchors.get(id)??null; },
    async readEditor(contact,point) {
      return (await db.query('select public.contacts_manual_editor_b2($1,$2,$3,$4,$5,$6) result',
        ['user-a','wa','site-a',scope,contact,point])).rows[0].result;
    },
    async readCard(contact,page,limit) {
      return (await db.query('select public.contacts_loyalty_card_b2($1,$2,$3,$4,$5,$6,$7) result',
        ['user-a','wa','site-a',scope,contact,page,limit])).rows[0].result;
    },
    async recordGame(schedule) {
      await db.query(`insert into public.leads(id,campaign_id,first_name,email,created_at,status)
        values ($1,'game-a','Jeu de recette','jeu-recette@example.test',now(),'lost')`,[`demo-play-${randomUUID()}`]);
      await wake(schedule);
    },
    async recordStamp() {
      await db.query("select public.loyalty_stamp_1051('wa',$1,$2,$3,'site-a',$4)",[scope,
        '10000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000011',`synthetic:${randomUUID()}`]);
    },
    async restrictDemoCard() {
      await db.query(`insert into public.loyalty_identity_restrictions_1066 select 'wa',$1::uuid,$2::uuid
        where not exists(select 1 from public.loyalty_identity_restrictions_1066
          where workspace_id='wa' and scope_id=$1 and identity_id=$2)`,
        [scope,'10000000-0000-4000-8000-000000000022']);
    },
    async pauseHistory() {
      await db.exec(native ? 'update public.contacts_projection_capture_1091 set pilot_current_sources=false'
        : 'update demo_history_state set available=false');
    },
    async save(input,target,schedule) {
      validateEmail(input.email);
      const {rows:[{result}]}=await db.query('select public.contacts_manual_save_b2($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) result',
        ['user-a','wa','site-a',scope,input.requestId,target?.contact??null,target?.point??null,
          input.revision,input.email,input.firstName,input.lastName,input.confirmSplit]);
      if(result.code==='saved') await wake(schedule);
      return result;
    },
    async read(query) {
      if(pending && !query.anchor) await pending;
      const source=query.source??'all';
      const projected=['all','game','manual','loyalty'].includes(source) && !query.anchor && query.perPage<=1001;
      const detail=Boolean(query.anchor);
      if (native) {
        const input = {
          p_user:'user-a',p_workspace:'wa',p_location:'site-a',p_loyalty_scope:scope,
          p_page:query.page,p_limit:query.perPage,p_query:query.q,p_anchor:query.anchor??null,
          p_source:source,p_marketing:query.marketing??'all',p_sort:query.sort??'recent',p_event:query.event??'all',
        };
        const historical = query.perPage<=100 && (await db.read(
          'select public.contacts_history_pilot_1091($1,$2,$3,null) result',
          [detail?'detail':'loyalty_projection',scope,input])).rows[0].result;
        const result = historical || (await db.read('select public.contacts_pilot_1098($1,$2,$3) result',
          [detail?'detail':'list',scope,input])).rows[0].result;
        return {...(result??{rows:[],history:[],total:0,historyTotal:0}),
          reader:historical?(detail?'detail':'projection'):'historical',partial:true,
          crmAvailable:false,detailFilters:detail,independentOnly:!historical};
      }
      let result=projected
        ? (await db.query('select public.contacts_projection_b2_list_1091($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) result',
          ['user-a','wa','site-a',query.q,query.page,query.perPage,source,query.marketing??'all',query.sort??'recent',scope])).rows[0].result
        : detail ? (await db.query('select public.contacts_history_detail_b2($1,$2,$3,$4,$5,$6,$7,$8,$9) result',
          ['user-a','wa','site-a',query.page,query.perPage,true,query.anchor,query.event??'all',scope])).rows[0].result
        : (await db.query(rpc,args(query))).rows[0].result;
      const projectionUsed=projected && result.ready===true;
      if(projected && !projectionUsed && !result.partialAvailable) result=(await db.query(rpc,args(query))).rows[0].result;
      const {loyaltyIncomplete,...safe}=result;
      delete safe.ready;
      delete safe.partialAvailable;
      return {...safe,reader:projectionUsed?'projection':detail?'detail':'historical',detailFilters:detail,
        partial:result.crmIncomplete||result.historicalIncomplete||loyaltyIncomplete!==false,crmAvailable:!result.crmIncomplete};
    },
    async add(email,schedule) {
      validateEmail(email);
      const id=randomUUID(),point=randomUUID();
      await db.transaction(async tx=>{
        await tx.query('insert into crm_contacts(id,workspace_id,scope_id,source,created_at) values ($1,$2,$3,$4,now())',[id,'wa',scope,'manual']);
        await tx.query('insert into crm_contact_points(id,workspace_id,scope_id,contact_id,kind,value) values ($1,$2,$3,$4,$5,$6)',[point,'wa',scope,id,'email',email]);
      });
      await wake(schedule);
    },
    async edit(anchor,email,schedule) {
      validateEmail(email);
      const match=/^crm:([0-9a-f-]{36}):([0-9a-f-]{36})$/i.exec(anchor);
      if(!match) throw new Error('Invalid synthetic contact');
      await db.transaction(async tx=>{
        const changed=await tx.query(`update crm_contact_points p set value=$1 from crm_contacts c
          where p.id=$2 and p.contact_id=$3 and c.id=p.contact_id and c.scope_id=p.scope_id
            and c.workspace_id=p.workspace_id and c.source='manual' and p.workspace_id='wa' and p.scope_id=$4
            and p.kind='email' and public.contacts_history_manual_visible_1091(c.workspace_id,c.scope_id,c.id)
            and not public.contacts_history_is_projection_1091(c.id) returning p.id`,[email,match[2],match[1],scope]);
        if(changed.rows.length!==1) throw new Error('Invalid synthetic contact');
      });
      await wake(schedule);
    },
    async close(){
      await db.close();
      if(directory===null) return;
      const target=resolve(directory),temp=resolve(tmpdir());
      if(dirname(target)!==temp||!basename(target).startsWith('okado-contacts-1091-synthetic-')) throw new Error('Invalid synthetic cleanup target');
      await rm(target,{recursive:true,force:true});
    },
  };
  } catch(error) {
    await db.close().catch(()=>{});
    // The path comes directly from mkdtemp above, never from user input.
    if(directory!==null) await rm(directory,{recursive:true,force:true});
    throw error;
  }
}
