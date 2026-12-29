begin;
set local search_path = pg_catalog, public;

-- Serialize the lookup and append with the existing #1042 journal head.
-- Identical retries return the original revision without allocating another.
create function public.record_crm_erasure_idempotent_1038(
  p_workspace_id text, p_scope_id uuid, p_source_token text, p_identity_token text
) returns bigint language plpgsql security definer set search_path = pg_catalog, public as $$
declare current_revision bigint; existing_revision bigint;
begin
  select revision into current_revision from public.crm_erasure_journal_head where singleton for update;
  if current_revision is null then raise exception 'Journal unavailable' using errcode = '55000'; end if;
  select revision into existing_revision from public.crm_erasure_journal
    where workspace_id = p_workspace_id and scope_id = p_scope_id
      and source_token = p_source_token and identity_token = p_identity_token;
  if existing_revision is not null then return existing_revision; end if;
  insert into public.crm_erasure_journal(revision, workspace_id, scope_id, source_token, identity_token)
    values (current_revision + 1, p_workspace_id, p_scope_id, p_source_token, p_identity_token);
  update public.crm_erasure_journal_head set revision = current_revision + 1 where singleton;
  return current_revision + 1;
end $$;
revoke all on function public.record_crm_erasure_idempotent_1038(text,uuid,text,text) from public, anon, authenticated;
grant execute on function public.record_crm_erasure_idempotent_1038(text,uuid,text,text) to service_role;
commit;
