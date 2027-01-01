begin;

-- Retire the route before this rollback. Removing the RPC closes reads even
-- for a stale server. RESTRICT protects any later dependency and all data.
drop function public.contacts_history_pilot_1091(text, uuid, jsonb, jsonb) restrict;

commit;
