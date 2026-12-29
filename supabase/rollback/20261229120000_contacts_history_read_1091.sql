-- Seulement après accord, retrait des appelants et arrêt des requêtes en vol.
-- DROP sans CASCADE refuse toute dépendance supplémentaire.
begin;
drop function public.contacts_history_list_1091(text,text,text,text,integer,integer,boolean,text,text,text,text);
drop function public.contacts_history_email_1091(text);
commit;
