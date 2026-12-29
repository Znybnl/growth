begin;
-- Never discard a projection, receipt or synchronization state implicitly.
do $body$
begin
  if exists(select 1 from public.contacts_projection_groups_1091)
    or exists(select 1 from public.contacts_projection_sources_1091)
    or exists(select 1 from public.contacts_projection_receipts_1091)
    or exists(select 1 from public.contacts_projection_state_1091) then
    raise exception 'Reconcile and preserve projection data before rollback';
  end if;
end $body$;
drop table public.contacts_projection_state_1091;
drop table public.contacts_projection_receipts_1091;
drop table public.contacts_projection_sources_1091;
drop table public.contacts_projection_groups_1091;
commit;
