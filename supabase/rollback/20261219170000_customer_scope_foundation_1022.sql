begin;
-- Never delete real or historical associations as a side effect of rollback.
do $$
begin
  if exists (select 1 from public.customer_scopes) or exists (select 1 from public.customer_scope_locations) then
    raise exception 'Rollback refusé : données de scope présentes ; sauvegarde et plan dédié requis';
  end if;
end $$;
drop table public.customer_scope_locations;
drop table public.customer_scopes;
drop index public.merchants_workspace_id_id_1022_idx;
-- btree_gist may be shared by unrelated objects and is deliberately retained.
commit;
