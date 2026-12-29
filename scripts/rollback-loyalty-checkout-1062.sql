-- Retour arrière seulement avant toute attribution P1-11A. Préserver toute trace.
begin;
-- Bloque les insertions concurrentes avant de vérifier l’absence de traces.
lock table public.loyalty_stamp_actors_1062 in access exclusive mode;
do $$ begin
 if exists (select 1 from public.loyalty_stamp_actors_1062) then
   raise exception 'Rollback refusé : des traces de tampons existent';
 end if;
end $$;
drop function public.loyalty_checkout_stamp_1062(text,text,text,uuid,uuid,uuid,uuid);
drop function public.loyalty_checkout_access_1062(text,text,text,uuid);
drop table public.loyalty_stamp_actors_1062;
grant execute on function public.loyalty_stamp_1051(text,uuid,uuid,uuid,text,text) to service_role;
commit;
