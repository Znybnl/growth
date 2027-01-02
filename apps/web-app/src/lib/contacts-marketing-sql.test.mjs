import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { prepareSyntheticContactsB2 } from '../../scripts/contacts-pglite-demo-1091.mjs';

const read = name => readFile(new URL(`../../../../supabase/${name}.sql`, import.meta.url), 'utf8');
const scope = '00000000-0000-4000-8000-000000000001';
const card = '10000000-0000-4000-8000-000000000021';
const identity = '10000000-0000-4000-8000-000000000022';
const point = '10000000-0000-4000-8000-000000000026';
const email = 'louise.robert@example.test';
const name = '20270102130000_contacts_email_marketing_and_csv';

test('consentement vérifié, retrait, restriction et CSV complet sur les mêmes groupes', async () => {
  const db = new PGlite('memory://');
  const one = async (q, args) => (await db.query(q, args)).rows[0].result;
  try {
    await prepareSyntheticContactsB2(db);
    await db.exec(`alter table public.leads add column phone text,add column game_email_choice jsonb,add column pre_game_collected_at timestamptz;
      alter table public.archived_leads add column original_created_at timestamptz;
      alter table public.crm_consent_events add column evidence_ref text;
      alter table public.contacts_projection_capture_1091 add column pilot_location text,
        add column pilot_current_sources boolean not null default false;
      update public.contacts_projection_capture_1091 set pilot_location='site-a',pilot_current_sources=true;
      alter table public.merchants add column company_name text, add column time_zone text;`);
    const recovery = await read('migrations/20261231120000_crm_source_recovery_1098');
    await db.exec(recovery.slice(0, recovery.indexOf('create function public.delete_empty_campaign_1098')) + 'commit;');
    await db.exec(await read('migrations/20270102012000_contacts_rollout_reader_1182'));
    await db.exec(await read(`migrations/${name}`));

    const list = (filter='all', pageSize=25, actor='user-a', loyalty=scope) => one(
      "select public.contacts_projection_b2_list_1091($1,'wa','site-a',$2,1,$3,'all',$4,'recent',$5) as result",
      [actor,email,pageSize,filter,loyalty]);
    const detail = anchor => one(
      "select public.contacts_history_detail_b2('user-a','wa','site-a',1,25,true,$1,'all',$2) as result",[anchor,scope]);
    const standard = (query, filter, size, actor='user-a') => one(
      "select public.contacts_rollout_history_1182($1,'wa','site-a',$2) as result",
      [actor,{p_query:query,p_page:1,p_limit:size,p_anchor:null,p_crm_verified:true,p_source:'all',p_marketing:filter,p_sort:'recent'}]);
    const standalone = () => one("select public.contacts_loyalty_card_b2('user-a','wa','site-a',$1,$2,1,25) as result",[scope, card]);
    const event = async (i, action, source, notice, proof) => {
      const id=`20000000-0000-4000-8000-00000000000${i}`;
      await db.query(`insert into public.crm_consent_events(id,workspace_id,scope_id,contact_id,contact_point_id,purpose,action,
          notice_version,source,evidence_ref,occurred_at,recorded_at)
        values ($1,'wa',$2,$3,$4,'marketing_email',$5,$6,$7,$8,'2026-06-01'::timestamptz+$9::int*interval '1 day',now())`,
        [id,scope,card,point,action,notice,source,proof ? 'verified-loyalty-act:'+id : null,i]);
    };
    await db.query("insert into public.crm_contact_points(id,workspace_id,scope_id,contact_id,kind,value) values ($1,'wa',$2,$3,'email',$4)",[point,scope,card,email]);
    await db.query(`insert into public.leads(id,campaign_id,first_name,email,created_at,status,marketing_consent,consent_timestamp,phone)
      values ('marketing-game','game-a','Personne fictive',$1,'2026-05-01','lost',true,'2026-05-01','+33100000000')`,[email]);
    await db.exec("select public.contacts_projection_tick_1091('site-a',200,50)");
    assert.equal((await list()).rows[0].marketing,'unknown');
    assert.equal((await list('allowed')).total,0);
    assert.equal((await standard(email,'allowed',0)).total,0);
    // Unverified game choice is historical information, and a competitor's same-address choice is never used.
    await db.query(`update public.leads set game_email_choice=jsonb_build_object('lead_id',id,'email',email,
      'campaign_id',campaign_id,'location_id','site-a','workspace_id','wa','action','opt_in','purpose','marketing',
      'channel','email','notice_version','okado-game-email-2027-01','source','draw_form') where id='marketing-game'`);
    assert.equal((await detail('legacy:marketing-game')).history.find(event=>event.id==='legacy:marketing-game').consentSource,'game');
    assert.equal((await standard(email,'allowed',0)).total,0);
    await db.query(`insert into public.crm_consent_events(id,workspace_id,scope_id,contact_id,contact_point_id,purpose,action,
          notice_version,source,occurred_at,recorded_at)
      select gen_random_uuid(),cp.workspace_id,cp.scope_id,cp.contact_id,cp.id,'marketing_email','withdrawn',
        'loyalty-marketing-email-v1','loyalty_card_preferences','2026-06-08',now()
      from public.crm_contact_points cp where cp.value='camille.martin@example.test'`);
    const protectedCrm=await standard('camille.martin@example.test','not_allowed',0);
    assert.equal(protectedCrm.rows[0].marketing,'not_allowed');
    assert.equal(protectedCrm.rows[0].marketingSource,'crm');

    await event(1,'granted','loyalty_card_signup','loyalty-marketing-email-v1',false);
    assert.equal((await list('allowed')).total,0);
    await event(2,'granted','loyalty_card_signup','loyalty-marketing-email-v1',true);
    await db.query(`insert into public.leads(id,campaign_id,first_name,email,created_at,status,marketing_consent,consent_timestamp)
      values ('unchecked-game','game-a','Retour fictif',$1,'2026-06-05','lost',false,'2026-06-05')`,[email]);
    await db.exec("select public.contacts_projection_tick_1091('site-a',200,50)");
    const consented=await list('allowed',0);
    assert.equal(consented.total,1);
    assert.equal(consented.rows[0].marketing,'allowed');
    assert.equal(consented.rows[0].marketingSource,'loyalty');
    assert.equal(consented.rows[0].phone,'+33100000000');
    assert.deepEqual(consented.rows[0].sourceTypes,['game','loyalty']);
    assert.equal((await detail(consented.rows[0].id)).rows[0].marketing,'allowed');
    assert.equal((await standalone()).marketing,'allowed');
    assert.ok((await standalone()).events.some(x=>x.kind==='consent' && x.consentAction==='granted'));
    assert.equal((await list('allowed',0,'user-a',null)).total,0);
    assert.equal((await list('allowed',0,'user-b')).authorized,false);

    await event(3,'withdrawn','loyalty_card_preferences','loyalty-marketing-email-v1',false);
    assert.equal((await list('not_allowed')).rows[0].marketing,'not_allowed');
    await event(4,'opposed','privacy_request','crm-v1',false);
    await event(5,'granted','loyalty_card_signup','loyalty-marketing-email-v1',true);
    assert.equal((await list('not_allowed')).rows[0].marketing,'opposed');
    assert.equal((await list('allowed')).total,0);
    await db.query("insert into public.loyalty_identity_restrictions_1066 values ('wa',$1,$2)",[scope,identity]);
    assert.deepEqual((await list()).rows[0].sourceTypes,['game']);
    assert.equal(await standalone(),null);

    await db.exec(`insert into public.leads(id,campaign_id,email,created_at,status)
      select 'export-'||n,'game-a','export-'||n||'@example.test','2026-03-01','lost'
      from generate_series(1,1101) n;`);
    const full=await standard('export-','unknown',0);
    assert.equal(full.total,1101);
    assert.equal(full.rows.length,1101);
    assert.equal((await standard('export-','unknown',25)).rows.length,25);
    await db.exec("update public.merchant_workspace_memberships set role='manager' where id='ma'");
    assert.equal(await standard('export-','unknown',0),null);
    assert.equal((await standard('export-','unknown',25)).total,1101);
    assert.equal((await list('all',0)).authorized,false);
    await db.exec("insert into public.demo_erased_leads values ('export-1')");
    assert.equal((await standard('export-','unknown',25)).total,1100);
    await db.exec(await read(`rollback/${name}`));
    assert.equal((await db.query("select to_regprocedure('crm_source_recovery.contacts_email_choice_1187(text,uuid,uuid,uuid,boolean)') is null as removed")).rows[0].removed,true);
  } finally { await db.close(); }
});
