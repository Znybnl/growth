// Server-side read-only building block; deliberately not wired to a route,
// worker or production connection. Returned rows contain personal data and
// must never be logged. A later write must revalidate all facts transactionally.
export function createActiveLeadReader({query}) {
  if (typeof query !== 'function') throw new TypeError('Missing database query');
  return {
    async read(sourceId) {
      if (typeof sourceId !== 'string' || sourceId.length === 0 || sourceId.length > 512) throw new TypeError('Invalid source');
      let result;
      try {
        result = await query(`select l.id as source_id,l.email,m.id as location_id,m.workspace_id,
          to_char(l.created_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as occurred_at,
          sl.scope_id::text as scope_id,
          to_char(sl.valid_from at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as valid_from,
          to_char(sl.valid_until at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as valid_until,
          (sc.verified_config_at is not null) as scope_verified, q.qualification
          from public.leads l
          join public.campaigns c on c.id=l.campaign_id
          join public.merchants m on m.id=c.merchant_id
          left join public.crm_lead_qualification q on q.lead_id=l.id and q.workspace_id=m.workspace_id
          left join public.customer_scope_locations sl on sl.location_id=m.id and sl.workspace_id=m.workspace_id
            and sl.valid_from <= l.created_at and (sl.valid_until is null or l.created_at < sl.valid_until)
          left join public.customer_scopes sc on sc.id=sl.scope_id and sc.workspace_id=sl.workspace_id
          where l.id=$1 and coalesce(to_jsonb(l)->>'is_preview','false') = 'false'
            and not exists(select 1 from public.archived_leads a where a.id=l.id)
            and not exists(select 1 from public.preview_participations p where p.id=l.id)
          order by sl.scope_id`,[sourceId]);
      } catch { throw new Error('Active source read failed'); }
      if (!Array.isArray(result?.rows)) throw new Error('Active source result invalid');
      if (!result.rows.length) return null;
      const first = result.rows[0];
      if (result.rows.some(row => row.source_id !== first.source_id || row.workspace_id !== first.workspace_id || row.location_id !== first.location_id || row.occurred_at !== first.occurred_at || row.email !== first.email || row.qualification !== first.qualification)) throw new Error('Active source result inconsistent');
      const qualification = first.qualification;
      const test = qualification === 'excluded' ? true : ['server_participation','reviewed_real'].includes(qualification) ? false : null;
      return {
        fact:{id:first.source_id,email:first.email,workspaceId:first.workspace_id,locationId:first.location_id,occurredAt:first.occurred_at,deleted:false,archived:false,test},
        associations:result.rows.filter(row => row.scope_id !== null).map(row => ({workspaceId:row.workspace_id,locationId:row.location_id,scopeId:row.scope_id,validFrom:row.valid_from,validUntil:row.valid_until,verified:row.scope_verified === true})),
      };
    },
  };
}
