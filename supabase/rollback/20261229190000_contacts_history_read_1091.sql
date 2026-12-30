-- Seulement après accord, retrait des appelants et arrêt des requêtes en vol.
-- DROP sans CASCADE refuse toute dépendance supplémentaire.
begin;
drop function public.contacts_history_list_1091(text,text,text,text,integer,integer,boolean,text,text,text,text);
drop function if exists public.contacts_history_manual_visible_1091(text,uuid,uuid);
drop function public.contacts_history_is_projection_1091(uuid);
drop function if exists public.contacts_history_lead_visible_1091(text,text);
drop function public.contacts_history_erasure_unverified_1091();
drop function public.contacts_history_email_1091(text);
commit;
