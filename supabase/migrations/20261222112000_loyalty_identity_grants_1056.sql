begin;

-- Supabase may grant additional table privileges to service_role by default.
-- Reset this role's direct grants before restoring only the required operations.
-- Existing identities, challenges and sessions are not modified.
-- Rollback: restore any previously recorded direct grants only after explicit
-- authorization; the correction does not change data or shared defaults.
revoke all privileges on table public.loyalty_identities,
  public.loyalty_challenges, public.loyalty_sessions from service_role;
grant select, insert, update, delete on table public.loyalty_identities,
  public.loyalty_challenges, public.loyalty_sessions to service_role;

commit;
