select to_regclass('public.loyalty_creation_requests_1111') is null as table_absente,
 to_regprocedure('public.loyalty_create_once_1111(text,text,text,uuid,uuid,integer,text,text,text[])') is null as fonction_absente,
 to_regprocedure('public.loyalty_save_1054(text,text,text,uuid,uuid,integer,text,text,text[])') is not null as sauvegarde_existante,
 to_regprocedure('public.loyalty_config_access_1054(text,text,text,uuid)') is not null as controle_existant,
 to_regprocedure('public.loyalty_pilot_site_allowed_1066(text,uuid,text,boolean)') is not null as controle_pilote_existant;
