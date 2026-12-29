begin;
set local search_path = pg_catalog, public;

-- Preview participations are stored separately. Record only a completed real
-- draw-session with a lead and matching campaign; retain any prior exclusion or
-- review. Recording provenance never writes a contact or consent.
create function public.capture_crm_draw_provenance_1038() returns trigger
language plpgsql security definer set search_path = pg_catalog, public as $$
begin
  if new.status <> 'completed' or new.lead_id is null or
     coalesce(to_jsonb(new)->>'is_preview', 'false') <> 'false' then return new; end if;
  insert into public.crm_lead_qualification(lead_id,workspace_id,qualification,evidence_ref,recorded_by)
  select l.id, m.workspace_id, 'server_participation', 'draw-session:' || new.id, 'draw-session'
    from public.leads l join public.campaigns c on c.id=l.campaign_id
    join public.merchants m on m.id=c.merchant_id
   where l.id=new.lead_id and l.campaign_id=new.campaign_id and m.workspace_id is not null
     and not exists(select 1 from public.preview_participations p where p.id=l.id)
     and not exists(select 1 from public.archived_leads a where a.id=l.id)
  on conflict (lead_id) do nothing;
  return new;
exception when others then
  -- Participation must remain available. Missing provenance leaves the source
  -- unknown and therefore ineligible pending an explicit review.
  return new;
end $$;
revoke all on function public.capture_crm_draw_provenance_1038() from public, anon, authenticated, service_role;
create trigger crm_draw_provenance_1038 after update of status on public.draw_sessions
for each row when (new.status = 'completed' and old.status is distinct from new.status)
execute function public.capture_crm_draw_provenance_1038();
commit;
