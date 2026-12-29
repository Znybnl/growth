begin;
-- Default function privileges can grant service_role EXECUTE at creation time.
-- The helper is an implementation detail of the owner-executed RPCs only.
-- REVOKE is idempotent, including on targets where the correction was applied
-- manually; never replay the earlier configuration migration.
revoke all on function public.loyalty_config_access_1054(text,text,text,uuid)
  from public, anon, authenticated, service_role;
commit;
