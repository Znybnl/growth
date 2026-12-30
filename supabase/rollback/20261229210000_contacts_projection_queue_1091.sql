begin;
-- Operator must first stop capture and reconcile or deliberately preserve all
-- pending work. This rollback refuses to silently discard queued changes.
do $body$
begin
  if exists(select 1 from public.contacts_projection_capture_1091 where enabled)
    or exists(select 1 from public.contacts_projection_pending_1091) then
    raise exception 'Stop capture and reconcile the projection queue before rollback';
  end if;
end $body$;
drop trigger contacts_projection_enqueue_1091 on public.leads;
drop function public.contacts_projection_enqueue_1091();
drop table public.contacts_projection_pending_1091;
drop sequence public.contacts_projection_revision_1091;
drop table public.contacts_projection_capture_1091;
commit;
