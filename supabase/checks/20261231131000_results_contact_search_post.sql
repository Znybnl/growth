begin read only;

do $$
begin
  if (
    select count(*) from pg_catalog.pg_proc
    where oid in (to_regprocedure('public.lead_contact_search(public.leads)'),
      to_regprocedure('public.normalize_lead_contact_search(text,text,text)'))
      and prorettype = 'text'::regtype and provolatile = 'i' and not prosecdef
  ) <> 2 then
    raise exception 'Contrat SQL de recherche inattendu.';
  end if;
  if has_function_privilege('anon', 'public.lead_contact_search(public.leads)', 'EXECUTE')
    or has_function_privilege('authenticated', 'public.lead_contact_search(public.leads)', 'EXECUTE')
    or not has_function_privilege('service_role', 'public.lead_contact_search(public.leads)', 'EXECUTE')
    or has_function_privilege('anon', 'public.normalize_lead_contact_search(text,text,text)', 'EXECUTE')
    or has_function_privilege('authenticated', 'public.normalize_lead_contact_search(text,text,text)', 'EXECUTE')
    or not has_function_privilege('service_role', 'public.normalize_lead_contact_search(text,text,text)', 'EXECUTE')
  then
    raise exception 'Droits de la fonction de recherche inattendus.';
  end if;
  if not exists (
    select 1
    from pg_catalog.pg_index i
    join pg_catalog.pg_class c on c.oid = i.indexrelid
    join pg_catalog.pg_am a on a.oid = c.relam
    join pg_catalog.pg_opclass op on op.oid = i.indclass[0]
    where c.oid = to_regclass('public.leads_contact_search_trgm_1141_idx')
      and i.indrelid = 'public.leads'::regclass and i.indisvalid and i.indisready and i.indislive
      and a.amname = 'gin' and op.opcname = 'gin_trgm_ops'
      and pg_get_indexdef(c.oid, 1, false) like 'normalize_lead_contact_search(first_name, email, redemption_code)%'
  ) then
    raise exception 'Index GIN de recherche absent, incomplet ou invalide.';
  end if;
end $$;

set local role service_role;
do $$
begin
  if split_part(public.lead_contact_search(jsonb_populate_record(
    null::public.leads, '{"first_name":"Élodie D’Artagnan"}'::jsonb
  )), chr(31), 1) <> 'elodie d''artagnan' then
    raise exception 'Résultat inattendu de la recherche sur le contact fictif.';
  end if;
end $$;

commit;
