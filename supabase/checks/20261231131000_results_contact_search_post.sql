begin read only;

do $$
begin
  if not exists (
    select 1 from pg_catalog.pg_proc
    where oid = to_regprocedure('public.lead_contact_search(public.leads)')
      and prorettype = 'text'::regtype and provolatile = 'i' and not prosecdef
  ) then
    raise exception 'Contrat SQL de recherche inattendu.';
  end if;
  if has_function_privilege('anon', 'public.lead_contact_search(public.leads)', 'EXECUTE')
    or has_function_privilege('authenticated', 'public.lead_contact_search(public.leads)', 'EXECUTE')
    or not has_function_privilege('service_role', 'public.lead_contact_search(public.leads)', 'EXECUTE')
  then
    raise exception 'Droits de la fonction de recherche inattendus.';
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
