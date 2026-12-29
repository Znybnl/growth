select to_regclass('public.wallet_cards_1076') is not null as wallet_table,
 to_regclass('public.loyalty_sessions') is not null as sessions,
 to_regprocedure('public.loyalty_pilot_public_scope_1066(uuid,boolean)') is not null as pilot_guard,
 to_regprocedure('public.loyalty_identity_restricted_1066(text,uuid,uuid)') is not null as identity_guard,
 to_regprocedure('public.wallet_issue_1076(text,uuid,text,uuid,text,text)') is null as issue_absent;
