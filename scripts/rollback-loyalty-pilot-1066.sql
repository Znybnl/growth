begin;
-- Never discard a real authorization or silently drop a future guard.
do $$ begin
  if exists(select 1 from public.loyalty_pilot_authorizations_1066) then
    raise exception 'Rollback refusé : des habilitations existent';
  end if;
end $$;
drop table public.loyalty_pilot_authorizations_1066;
commit;
