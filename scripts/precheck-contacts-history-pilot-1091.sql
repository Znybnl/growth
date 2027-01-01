-- Read-only. Stop unless every row is true. Run the existing 03 audit first
-- to verify the installed protections and their inactive state.
select check_name, ok from (values
  ('new_rpc_absent', to_regprocedure('public.contacts_history_pilot_1091(text,uuid,jsonb,jsonb)') is null),
  ('guarded_reader_present', to_regprocedure('public.contacts_with_recovery_1098(text,jsonb,jsonb)') is not null),
  ('independent_pilot_present', to_regprocedure('public.contacts_pilot_1098(text,uuid,jsonb)') is not null),
  ('b2_list_and_detail_present',
    to_regprocedure('public.contacts_projection_b2_list_1091(text,text,text,text,integer,integer,text,text,text,uuid)') is not null
    and to_regprocedure('public.contacts_history_detail_b2(text,text,text,integer,integer,boolean,text,text,uuid)') is not null),
  ('pilot_authorization_tables_present',
    to_regclass('public.merchant_workspace_memberships') is not null
    and to_regclass('public.merchant_membership_locations') is not null
    and to_regclass('public.customer_scope_locations') is not null)
) checks(check_name,ok) order by check_name;
