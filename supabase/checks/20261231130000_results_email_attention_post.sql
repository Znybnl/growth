begin read only;

do $$
begin
  if not exists (
    select 1 from pg_catalog.pg_proc
    where oid = to_regprocedure('public.get_campaign_attention_leads(text,text)')
      and prorettype = 'public.leads'::regtype and proretset
      and provolatile = 's' and not prosecdef
  ) then
    raise exception 'Signature ou mode d’exécution inattendu pour E-mails à traiter.';
  end if;
  if has_function_privilege('anon', 'public.get_campaign_attention_leads(text,text)', 'EXECUTE')
    or has_function_privilege('authenticated', 'public.get_campaign_attention_leads(text,text)', 'EXECUTE')
    or not has_function_privilege('service_role', 'public.get_campaign_attention_leads(text,text)', 'EXECUTE')
  then
    raise exception 'Droits de la fonction E-mails à traiter inattendus.';
  end if;
end $$;

set local role service_role;
do $$
begin
  if exists (select 1 from public.get_campaign_attention_leads(null, null)) then
    raise exception 'Un jeu et un établissement doivent être fournis.';
  end if;
end $$;

commit;
