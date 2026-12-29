-- Read-only postflight; no customer records are read or printed.
do $$ declare t text; begin
  foreach t in array array['loyalty_identities','loyalty_challenges','loyalty_sessions'] loop
    if not exists (select 1 from pg_class c join pg_namespace n on n.oid=c.relnamespace where n.nspname='public' and c.relname=t and c.relrowsecurity) then raise exception 'Missing RLS: %', t; end if;
    if has_table_privilege('anon',format('public.%I',t),'SELECT') or has_table_privilege('authenticated',format('public.%I',t),'SELECT') then raise exception 'Unexpected table grant: %', t; end if;
  end loop;
  if to_regprocedure('public.issue_loyalty_challenge(uuid,uuid,text,text)') is null or to_regprocedure('public.consume_loyalty_challenge(uuid,uuid,text,text)') is null then raise exception 'Missing loyalty function'; end if;
  if has_function_privilege('anon','public.issue_loyalty_challenge(uuid,uuid,text,text)','EXECUTE') or has_function_privilege('authenticated','public.consume_loyalty_challenge(uuid,uuid,text,text)','EXECUTE') then raise exception 'Unexpected function grant'; end if;
  if not has_function_privilege('service_role','public.issue_loyalty_challenge(uuid,uuid,text,text)','EXECUTE') or not has_function_privilege('service_role','public.consume_loyalty_challenge(uuid,uuid,text,text)','EXECUTE') then raise exception 'Service function grant missing'; end if;
end $$;
