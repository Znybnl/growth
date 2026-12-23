select to_regprocedure('public.wallet_issue_1076(text,uuid,text,uuid,text,text)') is not null as issue_present,
 not has_function_privilege('anon','public.wallet_issue_1076(text,uuid,text,uuid,text,text)','execute') as anon_refused,
 not has_function_privilege('authenticated','public.wallet_issue_1076(text,uuid,text,uuid,text,text)','execute') as authenticated_refused,
 has_function_privilege('service_role','public.wallet_issue_1076(text,uuid,text,uuid,text,text)','execute') as server_allowed,
 not has_table_privilege('service_role','public.wallet_cards_1076','select,insert,update,delete') as table_private;
