select to_regprocedure('public.loyalty_present_1062(text,uuid,text)') is not null as presentation_presente,
 to_regprocedure('public.loyalty_present_base_1066(text,uuid,text)') is null as fonction_interne_absente,
 to_regprocedure('public.loyalty_pilot_scope_allowed_1066(text,uuid)') is not null as controle_scope_present;
