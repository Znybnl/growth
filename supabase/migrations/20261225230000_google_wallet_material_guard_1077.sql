begin;
set local search_path=pg_catalog,public;
-- Block concurrent writes until the precondition and guards are installed.
lock table public.wallet_cards_1076, public.google_wallet_material_1077 in share row exclusive mode;
-- No active Google association may commit without its own encrypted material.
do $$ begin
 if exists(select 1 from public.wallet_cards_1076 w where w.provider='google' and w.revoked_at is null and not exists(select 1 from public.google_wallet_material_1077 m where m.card_id=w.id)) then
  raise exception 'Active Google Wallet cards lack material';
 end if;
end $$;
create function public.google_wallet_require_material_1077() returns trigger language plpgsql security definer set search_path=pg_catalog,public as $$
declare target uuid;
begin
 if tg_table_name='wallet_cards_1076' then target:=new.id; else target:=old.card_id; end if;
 -- Serialize card and material changes across transactions.
 perform 1 from public.wallet_cards_1076 where id=target for update;
 if exists(select 1 from public.wallet_cards_1076 w where w.id=target and w.provider='google' and w.revoked_at is null and not exists(select 1 from public.google_wallet_material_1077 m where m.card_id=w.id)) then
  raise exception 'Active Google Wallet card requires material' using errcode='23514';
 end if;
 return null;
end $$;
revoke all on function public.google_wallet_require_material_1077() from public,anon,authenticated,service_role;
create constraint trigger google_wallet_card_material_1077 after insert or update on public.wallet_cards_1076 deferrable initially deferred for each row execute function public.google_wallet_require_material_1077();
create constraint trigger google_wallet_material_required_1077 after delete or update on public.google_wallet_material_1077 deferrable initially deferred for each row execute function public.google_wallet_require_material_1077();
commit;
