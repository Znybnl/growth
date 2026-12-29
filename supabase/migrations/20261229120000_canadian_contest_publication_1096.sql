begin;

-- Save and status changes both write campaigns. Keep the date fixed across
-- changes to a published game, including concurrent saves and reactivation.
create or replace function public.stamp_canadian_contest_publication()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
declare
  v_published_at jsonb;
begin
  if jsonb_typeof(new.campaign_local_settings -> 'canadianContest') is distinct from 'object' then
    return new;
  end if;

  if tg_op = 'UPDATE' then
    v_published_at := nullif(old.campaign_local_settings #> '{canadianContest,publishedAt}', 'null'::jsonb);
    if v_published_at is null and new.is_active and old.is_active then
      v_published_at := nullif(old.campaign_local_settings #> '{compliance,publishedAt}', 'null'::jsonb);
    end if;
  end if;

  if v_published_at is null and new.is_active then
    v_published_at := to_jsonb(statement_timestamp());
  end if;

  if v_published_at is not null then
    new.campaign_local_settings := jsonb_set(
      new.campaign_local_settings, '{canadianContest,publishedAt}', v_published_at
    );
  else
    new.campaign_local_settings := new.campaign_local_settings #- '{canadianContest,publishedAt}';
  end if;
  return new;
end;
$$;

revoke all on function public.stamp_canadian_contest_publication() from public, anon, authenticated;

create trigger stamp_canadian_contest_publication
before insert or update of is_active, campaign_local_settings on public.campaigns
for each row execute function public.stamp_canadian_contest_publication();

-- A setup save can update the publication status before writing the prize
-- settings in the same transaction. Validate the final state at commit.
create or replace function public.validate_canadian_contest_publication()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
declare
  v_settings jsonb;
begin
  select c.campaign_local_settings into v_settings
  from public.campaigns as c where c.id = new.id and c.is_active;

  if jsonb_typeof(v_settings -> 'canadianContest') is distinct from 'object' then
    return null;
  end if;

  if coalesce(v_settings #>> '{canadianContest,contactEmail}', '')
    !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$' then
    raise exception 'Renseignez le courriel public de l’établissement pour le règlement canadien.';
  end if;

  if not exists (select 1 from public.prizes p where p.campaign_id = new.id)
    or exists (
      select 1
      from public.prizes p
      cross join lateral (
        select v_settings #> array['prizeSettings', p.id, 'canadianRetailValueCents'] as value
      ) as retail
      where p.campaign_id = new.id and not (
        case when jsonb_typeof(retail.value) = 'number' then
          (retail.value::text)::numeric >= 0
          and mod((retail.value::text)::numeric, 1) = 0
        else false end
      )
    ) then
    raise exception 'Renseignez la valeur marchande en dollars canadiens de chaque lot.';
  end if;

  return null;
end;
$$;

revoke all on function public.validate_canadian_contest_publication() from public, anon, authenticated;

create constraint trigger validate_canadian_contest_publication
after insert or update on public.campaigns
deferrable initially deferred
for each row
when (new.is_active and jsonb_typeof(new.campaign_local_settings -> 'canadianContest') = 'object')
execute function public.validate_canadian_contest_publication();

commit;
