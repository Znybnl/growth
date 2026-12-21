begin;
lock table public.merchant_team_invitations, public.merchant_team_invitation_locations in access exclusive mode;
do $$
begin
  if exists (select 1 from public.merchant_team_invitations) then
    raise exception 'Team invitations are not empty; review preservation before rollback';
  end if;
end $$;
drop function public.issue_team_invitation_1048(text,text,text,text,text[],text);
drop function public.revoke_team_invitation_1048(text,text,uuid);
drop function public.accept_team_invitation_1048(uuid,text,text);
drop function public.change_team_access_1048(text,text,text,text,text,text[]);
drop table public.merchant_team_invitation_locations;
drop table public.merchant_team_invitations;
drop index public.merchants_workspace_id_id_1048;
commit;
