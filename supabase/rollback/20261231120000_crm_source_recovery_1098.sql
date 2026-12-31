begin;

lock table public.leads, public.archived_leads, crm_source_recovery.checkpoint in access exclusive mode;
do $$
begin
  if (select count(*) from crm_source_recovery.checkpoint) <> 1
     or exists (select 1 from crm_source_recovery.checkpoint where armed or not suspended or revision <> 0)
     or exists (select 1 from crm_source_recovery.operation)
     or exists (select 1 from crm_source_recovery.erasure)
     or exists (select 1 from crm_source_recovery.coverage) then
    raise exception 'Source recovery has evidence or is armed; preserve the journal and suspend access';
  end if;
end
$$;

drop function public.delete_empty_campaign_1098(text, text);
drop trigger crm_guard_lead_delete on public.leads;
drop trigger crm_guard_archive_delete on public.archived_leads;
drop trigger crm_guard_lead_provenance on public.leads;
drop trigger crm_guard_archive_provenance on public.archived_leads;
drop trigger crm_guard_lead_truncate on public.leads;
drop trigger crm_guard_archive_truncate on public.archived_leads;
drop trigger verify_erasure on crm_source_recovery.operation;
drop function crm_source_recovery.guard_source();
drop function crm_source_recovery.verify_erasure();
drop function crm_source_recovery.confirm_restored_absence(uuid);
drop function crm_source_recovery.stage_erasure(uuid, uuid, bigint, uuid, text[]);
drop function crm_source_recovery.lock_segment(text, text, uuid, bigint, uuid, timestamptz);
drop function crm_source_recovery.segment_state(text, text, uuid, bigint, uuid, timestamptz);
drop function crm_source_recovery.source_erased(text);
drop function crm_source_recovery.source_key(text, timestamptz);
drop table crm_source_recovery.erasure;
drop table crm_source_recovery.operation;
drop table crm_source_recovery.coverage;
drop table crm_source_recovery.checkpoint;
drop schema crm_source_recovery;

commit;
