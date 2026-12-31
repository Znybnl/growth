import { createActiveLeadReader } from './crm-history-active-source.mjs';
import { normalizeHistoricalEmail, planHistoricalBridge } from './crm-history-dry-run.mjs';
import { calculateErasureHead, historyReplayDisposition, loadErasureGuard } from './crm-history-erasure-guard.mjs';
import { createPostgresErasureJournal, deriveErasureSourceToken, deriveErasureTokens, historyTokenKeyId } from './crm-history-erasure-postgres.mjs';
import { lockSourceRecoverySegment } from './crm-source-recovery-lease.mjs';

const lockScope = 'select public.lock_crm_history_scope_1038($1,$2,$3,$4) as allowed';
const selectLinks = `select h.*, to_char(h.occurred_at at time zone 'UTC','YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as fact_date,
  (select count(*)::int from public.crm_contact_points cp where cp.contact_id=h.contact_id) as points,
  (select cp.value from public.crm_contact_points cp where cp.contact_id=h.contact_id and cp.kind='email' limit 1) as email
  from public.crm_history_links_1038 h where h.workspace_id=$1 and h.scope_id=$2`;

async function findConflict(query, { workspaceId, scopeId, sourceId }, potential, contactId) {
  const { rows: [row] } = await query(`select
    exists(select 1 from public.loyalty_identities i
      where i.workspace_id=$1 and i.scope_id=$2 and lower(btrim(i.email) collate "C")=$3
        and public.loyalty_identity_restricted_1066(i.workspace_id,i.scope_id,i.id)) as restricted,
    exists(select 1 from public.crm_contact_points p
      where p.workspace_id=$1 and p.scope_id=$2 and p.kind='email'
        and p.contact_id is distinct from $5::uuid and lower(btrim(p.value) collate "C")=$3)
      or exists(select 1 from public.loyalty_identities i
        where i.workspace_id=$1 and i.scope_id=$2 and lower(btrim(i.email) collate "C")=$3) as contact_conflict,
    exists(select 1 from public.customer_scope_locations sl
      join public.campaigns c on c.merchant_id=sl.location_id
      join public.leads l on l.campaign_id=c.id
      where sl.workspace_id=$1 and sl.scope_id=$2 and l.id<>$4
        and l.created_at>=sl.valid_from and (sl.valid_until is null or l.created_at<sl.valid_until)
        and lower(btrim(l.email) collate "C")=$3
        and coalesce(to_jsonb(l)->>'is_preview','false')='false'
        and not exists(select 1 from public.archived_leads a where a.id=l.id)
        and not exists(select 1 from public.preview_participations p where p.id=l.id)) as source_conflict`,
  [workspaceId, scopeId, potential, sourceId, contactId ?? null]);
  if (row.restricted) return 'hold_restricted';
  if (row.contact_conflict) return 'hold_contact_conflict';
  if (row.source_conflict) return 'hold_source_collision';
  return null;
}

function disposition(guard, workspaceId, scopeId, sourceToken, identityToken) {
  return historyReplayDisposition({ guard, sourceState: 'active', workspaceId, scopeId, sourceToken, identityToken });
}

async function removeProjection(query, workspace, scope, sourceId, contactId) {
  // Any separately attached fact or consent prevents removal and rolls back the transaction.
  await query('delete from public.crm_history_links_1038 where workspace_id=$1 and scope_id=$2 and source_id=$3',
    [workspace, scope, sourceId]);
  await query('delete from public.crm_contact_points where workspace_id=$1 and scope_id=$2 and contact_id=$3',
    [workspace, scope, contactId]);
  const result = await query("delete from public.crm_contacts where workspace_id=$1 and scope_id=$2 and id=$3 and source='game'", [workspace, scope, contactId]);
  if (result.rowCount !== 1) throw new Error('Projection removal incomplete');
}

/**
 * Server/operations entry point. The actor comes from a verified merchant
 * session or an authenticated operator acting under that merchant's authority.
 * The witness lives outside PostgreSQL restores. Its append commits the entry
 * and its signed head atomically, before the database transaction can commit.
 */
export function createPostgresHistoryBridge({ pool, witness, integrityKey, tokenKey, readSourceLease, locked = true }) {
  async function transaction(input, run) {
    if (locked !== false || !witness || !(tokenKey instanceof Uint8Array) || tokenKey.byteLength < 32) return { state: 'hold_recovery' };
    let client;
    let discard = false;
    try {
      client = await pool.connect();
      const query = client.query.bind(client);
      await query('begin isolation level read committed');
      await query("set local lock_timeout='10s'");
      await query("set local statement_timeout='30s'");
      const permitted = await query(lockScope, [input.actorId, input.workspaceId, input.locationId, input.scopeId]);
      if (permitted.rows[0]?.allowed !== true) {
        await query('rollback');
        return { state: 'hold_unauthorized' };
      }

      await query('select public.lock_crm_history_journal_1038()');
      const journalStore = createPostgresErasureJournal({ query });
      const journal = await journalStore.read();
      const protectedHead = await witness.readHead();
      const guard = loadErasureGuard({ journal, protectedHead, integrityKey });
      if (!guard || protectedHead.tokenKeyId !== historyTokenKeyId(tokenKey)) {
        await query('rollback');
        return { state: 'hold_recovery' };
      }
      const result = await run({ query, journalStore, journal, protectedHead, guard });
      await query('commit');
      return result;
    } catch {
      if (client) {
        try { await client.query('rollback'); } catch { discard = true; }
      }
      throw new Error('Historical CRM transaction unconfirmed');
    } finally {
      client?.release(discard);
    }
  }

  return {
    qualify(input) {
      return transaction(input, async ({ query }) => {
        const { workspaceId, scopeId, locationId, sourceId, actorId, qualification, evidenceRef } = input;
        if (!['reviewed_real', 'excluded'].includes(qualification) ||
          typeof evidenceRef !== 'string' || !evidenceRef.trim() || evidenceRef.length > 200 ||
          typeof actorId !== 'string' || actorId.length > 200) return { state: 'hold_evidence' };

        const result = await query(`select 1 from public.leads l
          join public.campaigns c on c.id=l.campaign_id and c.merchant_id=$2
          join public.customer_scope_locations sl on sl.workspace_id=$3 and sl.scope_id=$4 and sl.location_id=c.merchant_id
            and sl.valid_from<=l.created_at and (sl.valid_until is null or sl.valid_until>l.created_at)
          where l.id=$1 and coalesce(to_jsonb(l)->>'is_preview','false')='false'
            and not exists(select 1 from public.archived_leads a where a.id=l.id)
            and not exists(select 1 from public.preview_participations p where p.id=l.id)
          for share of l,c,sl`, [sourceId, locationId, workspaceId, scopeId]);
        if (result.rowCount !== 1) return { state: 'hold_source' };
        const written = await query(`insert into public.crm_lead_qualification
          (lead_id,workspace_id,qualification,evidence_ref,recorded_by) values ($1,$2,$3,$4,$5)
          on conflict (lead_id) do update set qualification=excluded.qualification,evidence_ref=excluded.evidence_ref,
            recorded_by=excluded.recorded_by,recorded_at=clock_timestamp()
          where crm_lead_qualification.workspace_id=excluded.workspace_id
            and (crm_lead_qualification.qualification<>'excluded' or excluded.qualification='excluded')`,
        [sourceId, workspaceId, qualification, evidenceRef, actorId]);
        return { state: written.rowCount === 1 ? 'qualified' : 'hold_qualification_conflict' };
      });
    },

    process(input) {
      return transaction(input, async ({ query, guard }) => {
        const { workspaceId, locationId, scopeId, sourceId } = input;
        if (!sourceId) return { state: 'hold_source' };
        if (!await lockSourceRecoverySegment(query, workspaceId, readSourceLease)) return { state: 'hold_recovery' };
        // Scope the source-row locks to the explicitly selected, authorized source.
        const lockedSource = await query(`select crm_source_recovery.source_erased(
            crm_source_recovery.source_key(l.id, l.created_at)) as erased
          from public.leads l join public.campaigns c on c.id=l.campaign_id
          join public.crm_lead_qualification q on q.lead_id=l.id
          where l.id=$1 and c.merchant_id=$2 and q.workspace_id=$3 for share of l,c,q`, [sourceId, locationId, workspaceId]);
        if (lockedSource.rowCount !== 1) return { state: 'hold_source' };
        if (lockedSource.rows[0].erased !== false) return { state: 'hold_erased' };
        const source = await createActiveLeadReader({ query }).read(sourceId);
        if (!source) return { state: 'hold_source' };
        const { fact, associations } = source;
        const [action] = planHistoricalBridge({ facts: [fact], associations }).actions;
        if (action.reason || fact.workspaceId !== workspaceId || fact.locationId !== locationId || action.scopeId !== scopeId) {
          return { state: 'hold_source' };
        }
        const tokens = deriveErasureTokens({ key: tokenKey, workspaceId, scopeId, sourceId, email: fact.email });
        const erasedSource = guard.entries.some(entry => deriveErasureSourceToken({
          key: tokenKey, workspaceId: entry.workspaceId, scopeId: entry.scopeId, sourceId,
        }) === entry.sourceToken);
        if (erasedSource) return { state: 'hold_erased' };
        const state = disposition(guard, workspaceId, scopeId, tokens.sourceToken, tokens.identityToken);
        if (state !== 'candidate_only') return { state };

        const scopeLinks = await query(selectLinks + ' and h.source_id=$3', [workspaceId, scopeId, sourceId]);
        const link = scopeLinks.rows[0];
        if (link && (link.location_id !== locationId || link.fact_date !== fact.occurredAt || link.points !== 1 ||
          link.email !== action.canonical || link.source_token !== tokens.sourceToken || link.identity_token !== tokens.identityToken)) {
          return { state: 'hold_reconciliation' };
        }
        const conflict = await findConflict(query, input, action.potential, link?.contact_id);
        if (conflict) return { state: conflict };
        if (link) return { state: 'already_materialized' };
        if (input.materialize !== true) return { state: 'eligible' };

        const { rows: [{ id }] } = await query("insert into public.crm_contacts(workspace_id,scope_id,source) values($1,$2,'game') returning id", [workspaceId, scopeId]);
        await query("insert into public.crm_contact_points(workspace_id,scope_id,contact_id,kind,value) values($1,$2,$3,'email',$4)", [workspaceId, scopeId, id, action.canonical]);
        await query(`insert into public.crm_history_links_1038
          (workspace_id,scope_id,source_id,source_token,identity_token,location_id,occurred_at,contact_id)
          values($1,$2,$3,$4,$5,$6,$7,$8)`,
        [workspaceId, scopeId, sourceId, tokens.sourceToken, tokens.identityToken, locationId, fact.occurredAt, id]);
        return { state: 'materialized' };
      });
    },

    eraseProjection(input) {
      return transaction(input, async ({ query, journalStore, journal, protectedHead, guard }) => {
        const { workspaceId, scopeId, locationId, sourceId } = input;
        const link = (await query(selectLinks + ' and h.source_id=$3 and h.location_id=$4', [workspaceId, scopeId, sourceId, locationId])).rows[0];
        if (!link) return { state: 'hold_projection_missing' };
        const state = disposition(guard, workspaceId, scopeId, link.source_token, link.identity_token);
        if (state === 'candidate_only') {
          const entry = { revision: journal.revision + 1, kind: 'erasure', workspaceId, scopeId,
            sourceToken: link.source_token, identityToken: link.identity_token };
          const nextHead = {
            ...calculateErasureHead({ journal: { revision: entry.revision, entries: [...journal.entries, entry] }, integrityKey }),
            tokenKeyId: protectedHead.tokenKeyId,
          };
          // An interrupted operation leaves the witness ahead. All readers hold
          // until a separately authorized reconciliation restores the barrier.
          await witness.appendDurably({ entry, expectedHead: protectedHead, nextHead });
          const revision = await journalStore.recordIdempotently(entry);
          if (revision !== entry.revision) throw new Error('Erasure revision inconsistent');
        } else if (state !== 'hold_erased') {
          return { state };
        }
        await removeProjection(query, workspaceId, scopeId, sourceId, link.contact_id);
        return { state: 'erased_projection' };
      });
    },

    reconcile(input) {
      return transaction(input, async ({ query, guard }) => {
        const { workspaceId, scopeId } = input;
        const { rows: links } = await query(selectLinks, [workspaceId, scopeId]);
        const reader = createActiveLeadReader({ query });
        const report = { state: 'reconciled', consistent: 0, erased: 0, incomplete: 0 };
        for (const link of links) {
          const state = disposition(guard, workspaceId, scopeId, link.source_token, link.identity_token);
          if (state === 'hold_erased') {
            if (input.removeErased === true) await removeProjection(query, workspaceId, scopeId, link.source_id, link.contact_id);
            report.erased++;
            continue;
          }
          const source = await reader.read(link.source_id);
          const action = source && planHistoricalBridge({ facts: [source.fact], associations: source.associations }).actions[0];
          const address = normalizeHistoricalEmail(source?.fact.email);
          const consistent = action && !action.reason && action.workspaceId === workspaceId && action.scopeId === scopeId &&
            source.fact.locationId === link.location_id && source.fact.occurredAt === link.fact_date &&
            link.points === 1 && link.email === address?.canonical;
          if (consistent) report.consistent++;
          else report.incomplete++;
        }
        if (report.incomplete || (report.erased && input.removeErased !== true)) report.state = 'hold_reconciliation';
        return report;
      });
    },
  };
}
