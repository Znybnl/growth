-- Read-only preflight; run on the explicitly authorized target only.
do $$ begin
  if to_regclass('public.customer_scopes') is null then raise exception 'Missing customer scope foundation'; end if;
  if to_regclass('public.loyalty_identities') is not null or to_regclass('public.loyalty_challenges') is not null or to_regclass('public.loyalty_sessions') is not null then raise exception 'Loyalty identity objects already exist'; end if;
  if not exists (select 1 from pg_constraint where conrelid='public.customer_scopes'::regclass and contype in ('u','p') and pg_get_constraintdef(oid) like '%(workspace_id, id)%') then raise exception 'Missing composite scope key'; end if;
end $$;
