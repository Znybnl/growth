-- Généré par node scripts/build-loyalty-consent-install-sql.mjs. Copier le fichier entier.
begin;
set local search_path = pg_catalog, public;
set local lock_timeout = '3s';
set local statement_timeout = '1min';
do $loyalty_install_lock$
begin
  if not pg_try_advisory_xact_lock(1177, 0) then
    raise exception 'Une opération SQL Consentement Fidélité est déjà en cours';
  end if;
end $loyalty_install_lock$;
do $loyalty_consent_guard$
declare failures text;
begin
  select string_agg(result.key, ', ' order by result.key) into failures
  from (
    select
     to_regprocedure('public.issue_loyalty_challenge(uuid,uuid,text,text)') is not null as otp_emission,
     to_regprocedure('public.consume_loyalty_challenge(uuid,uuid,text,text)') is not null as otp_verification,
     to_regprocedure('public.record_crm_consent_1033(uuid,text,uuid,uuid,uuid,text,text,text,text,timestamp with time zone)') is not null as registre,
     to_regclass('public.crm_consent_preferences') is not null as preferences,
     to_regclass('public.loyalty_identity_contacts_1058') is not null as liaison,
     to_regprocedure('public.loyalty_pilot_public_scope_1066(uuid,boolean)') is not null as garde_pilote,
     to_regprocedure('public.loyalty_identity_restricted_1066(text,uuid,uuid)') is not null as garde_identite,
     to_regprocedure('public.loyalty_marketing_preferences(uuid,text,boolean)') is null
      and to_regprocedure('public.loyalty_marketing_preferences_private(uuid,text,text,uuid,text,timestamptz)') is null
      and to_regprocedure('public.issue_loyalty_marketing_challenge(uuid,uuid,text,text,boolean,uuid)') is null
      and to_regprocedure('public.consume_loyalty_marketing_challenge(uuid,uuid,text,text)') is null
      and not exists (
       select 1 from pg_catalog.pg_attribute
       where attrelid=to_regclass('public.loyalty_challenges') and not attisdropped
         and attname in ('marketing_act_id','marketing_notice_version','marketing_occurred_at')
      )
      and not exists (
       select 1 from pg_catalog.pg_constraint
       where conrelid=to_regclass('public.loyalty_challenges') and conname='loyalty_marketing_choice_shape'
      ) as extension_absente
  ) as checks
  cross join lateral jsonb_each(to_jsonb(checks)) as result
  where result.value is distinct from 'true'::jsonb;
  if failures is not null then
    raise exception 'Installation Consentement Fidélité refusée : %', failures;
  end if;
end $loyalty_consent_guard$;

-- A pending choice belongs to the existing OTP challenge. No second consent ledger.
alter table public.loyalty_challenges
 add column marketing_act_id uuid,
 add column marketing_notice_version text,
 add column marketing_occurred_at timestamptz,
 add constraint loyalty_marketing_choice_shape check (
   (marketing_act_id is null and marketing_notice_version is null and marketing_occurred_at is null)
   or (marketing_act_id is not null and marketing_notice_version is not null and marketing_occurred_at is not null)
 );

create function public.issue_loyalty_marketing_challenge(p_id uuid,p_scope uuid,p_email text,p_digest text,p_opt_in boolean,p_previous uuid default null)
returns boolean language plpgsql security definer set search_path=pg_catalog,public as $$
declare previous public.loyalty_challenges%rowtype;
begin
 if p_previous is not null and p_opt_in is true then
  select * into previous from public.loyalty_challenges where id=p_previous and scope_id=p_scope and email=p_email
   and consumed_at is null and expires_at>clock_timestamp() and attempts<5;
 end if;
 if not public.issue_loyalty_challenge(p_id,p_scope,p_email,p_digest) then return false; end if;
 if p_opt_in is true then
  update public.loyalty_challenges set marketing_act_id=coalesce(previous.marketing_act_id,gen_random_uuid()),
   marketing_notice_version=coalesce(previous.marketing_notice_version,'loyalty-marketing-email-v1'),
   marketing_occurred_at=coalesce(previous.marketing_occurred_at,clock_timestamp())
  where id=p_id and scope_id=p_scope;
 end if;
 return true;
end $$;

-- Owner-only helper. Resolve exclusively through the verified identity's link.
create function public.loyalty_marketing_preferences_private(
 p_scope uuid,p_session text,p_action text,p_act uuid,p_notice text,p_at timestamptz
) returns text language plpgsql security definer set search_path=pg_catalog,public as $$
declare s public.loyalty_sessions%rowtype; v_email text; v_contact uuid; v_points uuid[];
 v_point uuid; v_preference record;
begin
 select * into s from public.loyalty_sessions
  where scope_id=p_scope and token_digest=p_session and revoked_at is null
    and expires_at>clock_timestamp() for share;
 if not found or public.loyalty_pilot_public_scope_1066(p_scope,true) is not true
   or public.loyalty_identity_restricted_1066(s.workspace_id,p_scope,s.identity_id) is distinct from false
   or s.expires_at<=clock_timestamp() then return null; end if;
 select i.email,l.contact_id into v_email,v_contact
 from public.loyalty_identities i join public.loyalty_identity_contacts_1058 l
  on l.workspace_id=i.workspace_id and l.scope_id=i.scope_id and l.identity_id=i.id
 where i.workspace_id=s.workspace_id and i.scope_id=p_scope and i.id=s.identity_id;
 if not found then return 'unavailable'; end if;
 perform 1 from public.crm_contacts where workspace_id=s.workspace_id and scope_id=p_scope and id=v_contact for update;
 if not found then return 'unavailable'; end if;
 select array_agg(id) into v_points from public.crm_contact_points
  where workspace_id=s.workspace_id and scope_id=p_scope and contact_id=v_contact
    and kind='email' and lower(btrim(value))=lower(btrim(v_email));
 if exists(select 1 from public.crm_consent_events e where e.workspace_id=s.workspace_id and e.scope_id=p_scope
   and e.contact_id=v_contact and e.purpose='marketing_email' and e.action='opposed') then return 'opposed'; end if;
 if cardinality(v_points)>1 then return 'unavailable'; end if;
 v_point:=v_points[1];
 if v_point is null then
  if p_action<>'granted' then return 'not_subscribed'; end if;
  insert into public.crm_contact_points(workspace_id,scope_id,contact_id,kind,value)
    values(s.workspace_id,p_scope,v_contact,'email',v_email) returning id into v_point;
 end if;
 select latest_action,has_opposition into v_preference from public.crm_consent_preferences
  where workspace_id=s.workspace_id and scope_id=p_scope and contact_id=v_contact
   and contact_point_id=v_point and purpose='marketing_email';
 if v_preference.has_opposition is true then return 'opposed'; end if;
 if p_action='granted' then
  if v_preference.latest_action is not null then
   return case when v_preference.latest_action='granted' then 'subscribed' else 'not_subscribed' end;
  end if;
  perform public.record_crm_consent_1033(p_act,s.workspace_id,p_scope,v_contact,v_point,'granted',
    p_notice,'loyalty_card_signup','verified-loyalty-act:' || p_act::text,p_at);
  return 'subscribed';
 end if;
 if v_preference.latest_action is distinct from 'granted' then return 'not_subscribed'; end if;
 if p_action='withdrawn' then
  perform public.record_crm_consent_1033(gen_random_uuid(),s.workspace_id,p_scope,v_contact,v_point,'withdrawn',
    'loyalty-marketing-email-v1','loyalty_card_preferences',null,clock_timestamp());
  return 'not_subscribed';
 end if;
 return 'subscribed';
end $$;

create function public.consume_loyalty_marketing_challenge(p_id uuid,p_scope uuid,p_digest text,p_session_digest text)
returns boolean language plpgsql security definer set search_path=pg_catalog,public as $$
declare c public.loyalty_challenges%rowtype; v_first boolean;
begin
 -- Serialize multiple pending challenges for the same verified email and scope.
 select * into c from public.loyalty_challenges where id=p_id and scope_id=p_scope;
 if not found then return false; end if;
 perform pg_advisory_xact_lock(hashtextextended('loyalty-marketing:' || p_scope || ':' || lower(btrim(c.email)),0));
 select not exists(select 1 from public.loyalty_identities i
  where i.workspace_id=c.workspace_id and i.scope_id=p_scope and i.email=c.email) into v_first;
 if not public.consume_loyalty_challenge(p_id,p_scope,p_digest,p_session_digest) then return false; end if;
 if v_first and c.marketing_act_id is not null then
  perform public.loyalty_marketing_preferences_private(p_scope,p_session_digest,'granted',
   c.marketing_act_id,c.marketing_notice_version,c.marketing_occurred_at);
 end if;
 return true;
end $$;

create function public.loyalty_marketing_preferences(p_scope uuid,p_session text,p_withdraw boolean)
returns text language sql volatile security definer set search_path=pg_catalog,public as $$
 select public.loyalty_marketing_preferences_private(p_scope,p_session,
  case when p_withdraw then 'withdrawn' else 'read' end,null,null,null)
$$;

revoke all on function public.loyalty_marketing_preferences_private(uuid,text,text,uuid,text,timestamptz) from public,anon,authenticated,service_role;
revoke all on function public.issue_loyalty_marketing_challenge(uuid,uuid,text,text,boolean,uuid),
 public.consume_loyalty_marketing_challenge(uuid,uuid,text,text),
 public.loyalty_marketing_preferences(uuid,text,boolean) from public,anon,authenticated,service_role;
grant execute on function public.issue_loyalty_marketing_challenge(uuid,uuid,text,text,boolean,uuid),
 public.consume_loyalty_marketing_challenge(uuid,uuid,text,text),
 public.loyalty_marketing_preferences(uuid,text,boolean) to service_role;
do $loyalty_consent_guard$
declare failures text;
begin
  select string_agg(result.key, ', ' order by result.key) into failures
  from (
    with entrypoints(signature) as (values
     ('public.issue_loyalty_marketing_challenge(uuid,uuid,text,text,boolean,uuid)'),
     ('public.consume_loyalty_marketing_challenge(uuid,uuid,text,text)'),
     ('public.loyalty_marketing_preferences(uuid,text,boolean)')
    )
    select
     (select bool_and(has_function_privilege('service_role',signature,'EXECUTE')
        and not has_function_privilege('anon',signature,'EXECUTE')
        and not has_function_privilege('authenticated',signature,'EXECUTE')) from entrypoints) as droits_conformes,
     not has_function_privilege('service_role','public.loyalty_marketing_preferences_private(uuid,text,text,uuid,text,timestamp with time zone)','EXECUTE') as interne_isolee,
     not exists(select 1 from public.loyalty_challenges where marketing_act_id is not null) as avant_activation
  ) as checks
  cross join lateral jsonb_each(to_jsonb(checks)) as result
  where result.value is distinct from 'true'::jsonb;
  if failures is not null then
    raise exception 'Installation Consentement Fidélité refusée : %', failures;
  end if;
end $loyalty_consent_guard$;
commit;
