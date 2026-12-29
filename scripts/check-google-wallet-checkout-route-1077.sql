select has_function_privilege('okado_google_validator_1077','public.google_checkout_attempt_1077(uuid)','execute') as validator_allowed,
 not has_function_privilege('service_role','public.google_checkout_attempt_1077(uuid)','execute') as attempt_service_denied,
 not has_function_privilege('authenticated','public.google_checkout_attempt_1077(uuid)','execute') as attempt_authenticated_denied,
 has_function_privilege('service_role','public.wallet_checkout_provider_1077(uuid,text,text,text)','execute') as provider_service_allowed,
 not has_function_privilege('authenticated','public.wallet_checkout_provider_1077(uuid,text,text,text)','execute') as provider_authenticated_denied;
