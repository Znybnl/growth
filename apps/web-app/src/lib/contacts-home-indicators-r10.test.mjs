import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';
import vm from 'node:vm';
import { PGlite } from '@electric-sql/pglite';
import ts from 'typescript';
import { prepareSyntheticContactsB2 } from '../../scripts/contacts-pglite-demo-1091.mjs';

const sql = name => readFile(new URL(`../../../../supabase/${name}.sql`, import.meta.url), 'utf8');
const migration = '20270101090000_contacts_home_indicators_r10';
const scope = '00000000-0000-4000-8000-000000000001';
const emptyScope = '00000000-0000-4000-8000-000000000003';
const cardOnly = '10000000-0000-4000-8000-000000000022';
const linkedCard = '10000000-0000-4000-8000-000000000012';
const call = 'select public.contacts_home_indicators_r10($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) result';
const stockVersionId = '90000000-0000-4000-8000-000000000101';
const seriesVersionId = '90000000-0000-4000-8000-000000000102';
const dayCount = (result, date) => result.days.find(day => day.date === date)?.count;

test('R10 aggregates the existing B2 groups under the recovery and site gates', async () => {
  const db = new PGlite();
  try {
    await prepareSyntheticContactsB2(db);
    await db.exec('alter table archived_leads add column original_created_at timestamptz');
    await db.exec(await sql('migrations/20261231120000_crm_source_recovery_1098'));
    await db.exec("alter table merchants add column time_zone text not null default 'Europe/Paris'");
    // The real current-sources producer is tested independently in #1180.
    await db.exec(`alter table public.contacts_projection_capture_1091
        add column pilot_location text, add column pilot_current_sources boolean not null default false;
      create table public.r10_synthetic_current_certificate (
        workspace_id text, location_id text, scope_id uuid, verified_at timestamptz,
        first_seen_from timestamptz, first_seen_until timestamptz, stock_pending boolean not null default false,
        loyalty_applicability text, stock_version uuid, series_version uuid,
        standard_first_seen_from timestamptz,standard_first_seen_until timestamptz,
        standard_stock_version uuid,standard_series_version uuid
      );
      create function crm_source_recovery.contacts_home_current_evidence_r10(
        p_workspace text,p_location text,p_scope uuid,p_loyalty_scope uuid
      ) returns table(game text,manual text,loyalty text,verified_at timestamptz,
        first_seen_from timestamptz,first_seen_until timestamptz,stock_pending boolean,
        loyalty_applicability text,stock_version uuid,series_version uuid,
        standard_first_seen_from timestamptz,standard_first_seen_until timestamptz,
        standard_stock_version uuid,standard_series_version uuid)
      language sql stable set search_path = pg_catalog as $$
        select 'complete'::text,'complete'::text,
          case when p_loyalty_scope=p_scope then 'complete' else 'absent' end,
          c.verified_at,c.first_seen_from,c.first_seen_until,c.stock_pending,c.loyalty_applicability,c.stock_version,c.series_version,
          c.standard_first_seen_from,c.standard_first_seen_until,c.standard_stock_version,c.standard_series_version
        from public.r10_synthetic_current_certificate c
        where (c.workspace_id,c.location_id,c.scope_id)=(p_workspace,p_location,p_scope)
      $$;
      revoke all on function crm_source_recovery.contacts_home_current_evidence_r10(text,text,uuid,uuid)
        from public,anon,authenticated,service_role;`);
    await db.exec(await sql(`migrations/${migration}`));
    await db.exec(`update crm_source_recovery.checkpoint set armed = true, suspended = false;
      insert into crm_source_recovery.coverage values ('wa','leads','2025-01-01',gen_random_uuid())`);
    const checkpoint = (await db.query('select generation, revision, receipt from crm_source_recovery.checkpoint')).rows[0];
    const lease = { ...checkpoint, expiresAt: new Date(Date.now() + 120_000).toISOString() };
    const read = async ({ user = 'user-a', workspace = 'wa', location = 'site-a', contactScope = scope, loyalty = true,
      loyaltyScope = scope, proof = lease, stockOnly = false, knownStock = null, knownSeries = null } = {}) =>
      (await db.query(call, [user, workspace, location, contactScope, loyaltyScope, loyalty, proof, stockOnly, knownStock, knownSeries])).rows[0].result;

    const unavailable = await read();
    assert.equal(unavailable.state, 'unavailable');
    assert.equal(unavailable.total, null);
    assert.equal(unavailable.verifiedAt, null);
    assert.equal(unavailable.days.length, 30);
    assert.ok(unavailable.days.every(day => day.count === null));

    await db.exec(`create table r10_synthetic_coverage (game text, manual text, loyalty text,
        verified_at timestamptz, first_seen_from timestamptz, first_seen_until timestamptz);
      insert into r10_synthetic_coverage values ('complete','complete','complete',clock_timestamp(),
        statement_timestamp() - interval '33 days',statement_timestamp());
      create or replace function crm_source_recovery.contacts_home_evidence_r10(
        p_workspace text,p_location text,p_scope uuid,p_loyalty_scope uuid,
        p_generation uuid,p_revision bigint,p_receipt uuid
      ) returns table(game text,manual text,loyalty text,verified_at timestamptz,
        first_seen_from timestamptz,first_seen_until timestamptz)
      language sql stable set search_path = pg_catalog as $$ select * from public.r10_synthetic_coverage $$;`);

    const times = (await db.query(`select
        (((now() at time zone 'UTC')::date - 5) + time '23:30') at time zone 'UTC' as first,
        (((now() at time zone 'UTC')::date - 3) + time '12:00') at time zone 'UTC' as repeat,
        (((now() at time zone 'UTC')::date - 7) + time '12:00') at time zone 'UTC' as linked,
        (((now() at time zone 'UTC')::date - 2) + time '12:00') at time zone 'UTC' as card,
        (((now() at time zone 'UTC')::date - 5) + time '12:00') at time zone 'UTC' as empty`)).rows[0];
    await db.query(`insert into leads(id,campaign_id,first_name,email,created_at,status,contact_pending) values
        ('r10-pre-game','game-a','Collecte fictive','r10-pre-game@example.test',$1,'pending',true),
        ('r10-known-first','game-a','Client fictif','r10-known@example.test',$1,'lost',false),
        ('r10-known-repeat','game-a','Autre prénom','r10-known@example.test',$2,'lost',false)`, [times.first, times.repeat]);
    await db.exec("select public.contacts_projection_tick_1091('site-a',200,50)");
    const groups = (await db.query(`select group_key, first_source_at, participation_count from contacts_projection_groups_1091
      where workspace_id = 'wa' and location_id = 'site-a' and email like 'r10-%' order by group_key`)).rows;
    assert.equal(groups.length, 2);
    assert.equal(Number(groups.find(group => group.group_key.includes('pre-game')).participation_count), 0);
    assert.equal(groups.find(group => group.group_key.includes('known')).first_source_at.toISOString(), times.first.toISOString());

    const groupCount = async () => (await db.query(`select count(*)::int n
      from contacts_projection_groups_1091 where workspace_id = 'wa' and location_id = 'site-a'`)).rows[0].n;
    const countBeforeManual = await groupCount();
    const manualId = '90000000-0000-4000-8000-000000000001';
    await db.query(`insert into crm_contacts(id,workspace_id,scope_id,source,created_at,manual_first_name)
      values ($1,'wa',$2,'manual',$3,'Prénom CRM fictif')`, [manualId, scope, times.repeat]);
    await db.query(`insert into crm_contact_points(workspace_id,scope_id,contact_id,kind,value)
      values ('wa',$1,$2,'email','r10-known@example.test')`, [scope, manualId]);
    await db.exec("select public.contacts_projection_tick_1091('site-a',200,50)");
    const grouped = (await db.query(`select source_kind,count(*)::int n
      from contacts_projection_sources_1091 where workspace_id='wa' and location_id='site-a'
        and group_key='email:r10-known@example.test' group by source_kind order by source_kind`)).rows;
    assert.deepEqual(grouped, [{ source_kind: 'crm', n: 1 }, { source_kind: 'lead', n: 2 }]);
    assert.equal(await groupCount(), countBeforeManual);

    // Linked cards can move the first eligible date earlier without creating another group.
    await db.query(`update contacts_projection_groups_1091 set first_source_at = $1, last_source_at = $1
      where workspace_id = 'wa' and location_id = 'site-a' and email = 'camille.martin@example.test'`, [times.repeat]);
    await db.query('update loyalty_identities set created_at = $2 where id = $1', [linkedCard, times.linked]);
    await db.query('update loyalty_identities set created_at = $2 where id = $1', [cardOnly, times.card]);
    await db.query(`insert into contacts_projection_groups_1091(workspace_id,location_id,group_key,first_source_at,
      last_source_at,source_count,participation_count,prize_count) values ('wb','site-b','other-shop',$1,$1,1,1,0)`, [times.first]);
    const localDate = (time, zone) => new Intl.DateTimeFormat('sv-SE', { timeZone: zone, dateStyle: 'short' }).format(time);

    await db.exec('set role service_role');
    const paris = await read();
    assert.equal(paris.state, 'complete');
    assert.equal(paris.total, countBeforeManual + 1);
    assert.equal(paris.timeZone, 'Europe/Paris');
    assert.ok(paris.verifiedAt);
    assert.equal(dayCount(paris, localDate(times.first, paris.timeZone)), 2);
    assert.equal(dayCount(paris, localDate(times.repeat, paris.timeZone)), 0);
    assert.equal(dayCount(paris, localDate(times.card, paris.timeZone)), 1);
    assert.equal(dayCount(paris, localDate(times.linked, paris.timeZone)), 1);
    assert.equal(paris.days.reduce((total, day) => total + day.count, 0), 4);
    assert.equal(await read({ user: 'user-b' }), null);
    assert.equal(await read({ user: 'user-b', stockOnly: true }), null);
    assert.equal(await read({ workspace: 'wb', location: 'site-b' }), null);
    assert.equal(await read({ proof: null }), null);
    assert.equal(await read({ proof: { ...lease, revision: 42 } }), null);
    assert.equal(await read({ proof: { ...lease, expiresAt: '2020-01-01' } }), null);
    assert.equal(await read({ proof: { ...lease, expiresAt: '2020-01-01' }, stockOnly: true }), null);
    const loyaltyDenied = await read({ loyaltyScope: null });
    assert.equal(loyaltyDenied.total, null);
    assert.equal(loyaltyDenied.sources.loyalty, 'unavailable');
    assert.ok(loyaltyDenied.days.every(day => day.count === null));
    const noLoyalty = await read({ loyalty: false });
    assert.equal(noLoyalty.total, paris.total - 1);
    assert.equal(noLoyalty.sources.loyalty, 'absent');
    assert.equal(dayCount(noLoyalty, localDate(times.repeat, paris.timeZone)), 1);
    await assert.rejects(db.query('select * from contacts_projection_groups_1091'), /permission denied/);
    await db.exec('reset role');
    await db.exec('set role authenticated');
    await assert.rejects(read(), /permission denied/);
    await db.exec('reset role');

    const emptyArgs = { user: 'user-empty', workspace: 'wempty', location: 'site-empty',
      contactScope: emptyScope, loyalty: false, loyaltyScope: null };
    await db.exec(`insert into merchants(id,workspace_id,location_status) values ('site-empty','wempty','active');
      insert into merchant_workspace_memberships values ('mempty','wempty','user-empty','owner','active');
      insert into merchant_membership_locations values ('mempty','site-empty');`);
    await db.query("insert into customer_scopes values ($1,'wempty','active')", [emptyScope]);
    await db.query("insert into customer_scope_locations values ($1,'wempty','site-empty','2020-01-01',null)", [emptyScope]);
    assert.equal(await read(emptyArgs), null);
    await db.exec("insert into crm_source_recovery.coverage values ('wempty','leads','2025-01-01',gen_random_uuid())");
    const certifiedEmpty = await read(emptyArgs);
    assert.equal(certifiedEmpty.state, 'complete');
    assert.equal(certifiedEmpty.total, 0);
    assert.ok(certifiedEmpty.days.length === 30 && certifiedEmpty.days.every(day => day.count === 0));

    await db.exec("update merchants set time_zone = 'America/Toronto' where id = 'site-a'");
    const toronto = await read();
    const torontoDate = localDate(times.first, toronto.timeZone);
    assert.notEqual(torontoDate, localDate(times.first, paris.timeZone));
    assert.equal(dayCount(toronto, torontoDate), 2);
    await db.exec(`update r10_synthetic_coverage set game = 'partial',
      first_seen_from = statement_timestamp() - interval '3 days'`);
    const partial = await read();
    assert.equal(partial.state, 'partial');
    assert.equal(partial.total, null);
    assert.equal(dayCount(partial, torontoDate), null);
    assert.equal(dayCount(partial, localDate(times.card, toronto.timeZone)), 1);
    assert.ok(partial.days.some(day => day.count === 0));

    await db.exec("update merchant_workspace_memberships set status = 'suspended' where id = 'ma'");
    assert.equal(await read(), null);
    await db.exec("update merchant_workspace_memberships set status = 'active' where id = 'ma'");
    await db.query(`insert into customer_scope_locations values ($1,'wa','site-b','2020-01-01',null)`, [scope]);
    assert.equal(await read(), null);
    await db.exec("delete from customer_scope_locations where workspace_id = 'wa' and location_id = 'site-b'");

    await db.exec('update crm_source_recovery.checkpoint set suspended = true');
    assert.equal(await read(), null);
    await db.exec('update crm_source_recovery.checkpoint set suspended = false, generation = gen_random_uuid()');
    assert.equal(await read(), null);

    await db.exec('update crm_source_recovery.checkpoint set armed = false, suspended = true');
    assert.equal(await read({ proof: null }), null);
    await db.exec(`update public.contacts_projection_capture_1091
      set enabled=true,pilot_location='site-a',pilot_current_sources=true where singleton`);
    const withoutCertificate = await read({ proof: null });
    assert.equal(withoutCertificate.state, 'unavailable');
    assert.equal(withoutCertificate.total, null);
    assert.equal(withoutCertificate.totalStatus, null);
    const verifiedAt = new Date(Date.now() - 10_000).toISOString();
    await db.query(`insert into public.r10_synthetic_current_certificate
      (workspace_id,location_id,scope_id,verified_at) values ('wa','site-a',$1,$2)`, [scope, verifiedAt]);

    const current = await read({ proof: null });
    assert.equal(current.state, 'partial');
    assert.equal(current.total, paris.total);
    assert.equal(current.totalStatus, null);
    assert.equal(new Date(current.verifiedAt).toISOString(), verifiedAt);
    assert.equal(current.days.length, 30);
    assert.ok(current.days.every(day => day.count === null));
    const stock = await read({ proof: null, stockOnly: true });
    assert.equal(stock.state, 'complete');
    assert.equal(stock.total, current.total);
    assert.deepEqual(stock.days, []);
    assert.equal((await read({ proof: null, loyaltyScope: null })).total, null);
    const stockWithoutLoyaltyRight = await read({ proof: null, loyaltyScope: null, stockOnly: true });
    assert.equal(stockWithoutLoyaltyRight.total, null);
    assert.equal(stockWithoutLoyaltyRight.sources.loyalty, 'unavailable');
    assert.equal((await read({ proof: null, loyalty: false })).total, paris.total - 1);
    assert.equal(await read({ proof: null, user: 'user-b' }), null);
    assert.equal(await read({ proof: null, workspace: 'wb', location: 'site-b' }), null);
    assert.equal(await read({ proof: { ...lease, revision: 42 } }), null);
    await db.exec(`update public.r10_synthetic_current_certificate
      set first_seen_from = verified_at - interval '33 days', first_seen_until = verified_at`);
    const certifiedCurrent = await read({ proof: null });
    assert.equal(certifiedCurrent.state, 'complete');
    assert.equal(certifiedCurrent.total, paris.total);
    assert.equal(certifiedCurrent.days.length, 30);
    assert.equal(dayCount(certifiedCurrent, torontoDate), 2);
    assert.equal(dayCount(certifiedCurrent, localDate(times.repeat, toronto.timeZone)), 0);
    assert.equal(certifiedCurrent.days.reduce((total, day) => total + day.count, 0), 4);
    assert.equal(certifiedCurrent.stockVersion, null);
    await db.query(`update public.r10_synthetic_current_certificate set loyalty_applicability='applies',
      stock_version=$1,series_version=$2,standard_stock_version=$1,standard_series_version=$2,
      standard_first_seen_from=first_seen_from,standard_first_seen_until=first_seen_until`, [stockVersionId, seriesVersionId]);
    const versioned = await read({ proof: null });
    assert.equal(versioned.stockVersion, stockVersionId + ':all:v2');
    assert.equal(versioned.seriesScope, 'all');
    assert.ok(versioned.seriesVersion.startsWith(seriesVersionId));
    assert.ok(versioned.seriesVersion.endsWith(':all:v2'));
    const previousRule = await read({ proof: null, stockOnly: true,
      knownStock: stockVersionId+':all', knownSeries: versioned.seriesVersion.slice(0,-3) });
    assert.equal(previousRule.stockUnchanged,false);
    assert.equal(previousRule.seriesConfirmed,false);
    assert.equal(previousRule.total,versioned.total);

    await db.exec('begin');
    try {
      // The first game must replace the later standalone card in the series, not add a contact.
      await db.query(`insert into leads(id,campaign_id,first_name,email,created_at,status,contact_pending)
        values ('r10-game-and-card','game-a','Personne fictive','louise.robert@example.test',$1,'lost',false)`,[times.first]);
      await db.exec("select public.contacts_projection_tick_1091('site-a',200,50)");
      const combined=await read({proof:null});
      assert.equal(combined.total,versioned.total);
      assert.equal(dayCount(combined,torontoDate),3);
      assert.equal(dayCount(combined,localDate(times.card,combined.timeZone)),0);
      assert.equal(combined.days.reduce((total,day)=>total+day.count,0),4);
      assert.equal((await read({proof:null,stockOnly:true})).total,versioned.total);
      assert.equal((await read({proof:null,loyalty:false,stockOnly:true})).total,versioned.total);

      // An earlier source can suppress a point even when it lies outside the displayed window.
      await db.exec(`update contacts_projection_groups_1091 set first_source_at=statement_timestamp()-interval '60 days'
        where workspace_id='wa' and location_id='site-a' and group_key='email:louise.robert@example.test'`);
      const earlier=await read({proof:null});
      assert.equal(earlier.total,versioned.total);
      assert.equal(dayCount(earlier,localDate(times.card,earlier.timeZone)),0);
      assert.equal(earlier.days.reduce((total,day)=>total+day.count,0),3);
    } finally {await db.exec('rollback');}
    const known = { proof: null, stockOnly: true, knownStock: versioned.stockVersion, knownSeries: versioned.seriesVersion };
    const unchanged = await read(known);
    assert.equal(unchanged.total, null);
    assert.equal(unchanged.stockUnchanged, true);
    assert.equal(unchanged.seriesConfirmed, true);
    assert.deepEqual(unchanged.days, []);
    assert.equal(await read({ ...known, user: 'user-b' }), null);
    assert.equal(await read({ ...known, workspace: 'wb', location: 'site-b' }), null);
    await db.exec("update merchants set time_zone = 'America/Vancouver' where id = 'site-a'");
    assert.equal((await read(known)).seriesConfirmed, false);
    await db.exec("update merchants set time_zone = 'America/Halifax' where id = 'site-a'");
    assert.equal((await read(known)).timeZone, 'America/Halifax');
    await db.exec("update merchants set time_zone = 'Invalid/TimeZone' where id = 'site-a'");
    assert.equal(await read(known), null);
    await db.exec("update merchants set time_zone = 'America/Toronto' where id = 'site-a'");
    const standardOnly = await read({ proof: null, loyaltyScope: null });
    assert.equal(standardOnly.state, 'partial');
    assert.equal(standardOnly.sources.loyalty, 'unavailable');
    assert.equal(standardOnly.total, null);
    assert.equal(standardOnly.standardTotal, versioned.total - 1);
    assert.equal(standardOnly.totalScope, 'standard');
    assert.equal(standardOnly.stockVersion, stockVersionId + ':standard');
    assert.equal(standardOnly.seriesScope, 'standard');
    assert.notEqual(standardOnly.seriesVersion, versioned.seriesVersion);
    assert.equal(dayCount(standardOnly, localDate(times.card, toronto.timeZone)), 0);
    assert.equal(dayCount(standardOnly, localDate(times.repeat, toronto.timeZone)), 1);
    const changedRepresentation = await read({ ...known, loyaltyScope: null });
    assert.equal(changedRepresentation.seriesConfirmed, false);
    assert.equal(changedRepresentation.stockUnchanged, false);
    assert.equal(changedRepresentation.standardTotal, standardOnly.standardTotal);
    const knownStandard = { ...known, loyaltyScope: null, knownStock: standardOnly.stockVersion, knownSeries: standardOnly.seriesVersion };
    const unchangedStandard = await read(knownStandard);
    assert.equal(unchangedStandard.stockUnchanged, true);
    assert.equal(unchangedStandard.standardTotal, null);
    assert.equal(unchangedStandard.totalScope, 'standard');
    assert.equal(unchangedStandard.seriesConfirmed, true);
    assert.equal(await read({ ...knownStandard, user: 'user-b' }), null);
    await db.exec("update public.r10_synthetic_current_certificate set loyalty_applicability='unknown'");
    const unknownLoyalty = await read(known);
    assert.equal(unknownLoyalty.total, null);
    assert.equal(unknownLoyalty.stockUnchanged, false);
    assert.equal(unknownLoyalty.seriesConfirmed, false);
    await db.exec("update public.r10_synthetic_current_certificate set loyalty_applicability='absent'");
    const inapplicableLoyalty = await read({ ...known, loyaltyScope: null });
    assert.equal(inapplicableLoyalty.sources.loyalty, 'absent');
    assert.equal(inapplicableLoyalty.stockUnchanged, false);
    assert.equal(inapplicableLoyalty.total, versioned.total - 1);
    assert.equal(inapplicableLoyalty.stockVersion, stockVersionId + ':all-standard');
    await db.exec("update public.r10_synthetic_current_certificate set loyalty_applicability='applies'");
    await db.exec(`update public.r10_synthetic_current_certificate set first_seen_from = verified_at - interval '3 days'`);
    const partiallyCertifiedCurrent = await read({ proof: null });
    assert.equal(partiallyCertifiedCurrent.state, 'partial');
    assert.equal(dayCount(partiallyCertifiedCurrent, torontoDate), null);
    assert.equal(dayCount(partiallyCertifiedCurrent, localDate(times.card, toronto.timeZone)), 1);
    assert.ok(partiallyCertifiedCurrent.days.some(day => day.count === 0));
    await db.exec(`update public.r10_synthetic_current_certificate set stock_pending = true`);
    const updatingStock = await read({ proof: null });
    assert.equal(updatingStock.state, 'partial');
    assert.equal(updatingStock.total, null);
    assert.equal(updatingStock.totalStatus, 'updating');
    assert.deepEqual(updatingStock.days, partiallyCertifiedCurrent.days);
    const updatingStockOnly = await read(known);
    assert.equal(updatingStockOnly.total, null);
    assert.equal(updatingStockOnly.totalStatus, 'updating');
    assert.equal(updatingStockOnly.stockUnchanged, false);
    assert.deepEqual(updatingStockOnly.days, []);
    assert.equal(dayCount(updatingStock, torontoDate), null);
    assert.ok(updatingStock.days.some(day => day.count === 0));
    assert.equal((await read({ proof: null, loyaltyScope: null })).totalStatus, 'updating');
    await db.exec("update merchant_workspace_memberships set status = 'suspended' where id = 'ma'");
    assert.equal(await read({ proof: null }), null);
    await db.exec("update merchant_workspace_memberships set status = 'active' where id = 'ma'");
    await db.exec('update public.r10_synthetic_current_certificate set verified_at = null');
    const updatingWithoutDays = await read({ proof: null });
    assert.equal(updatingWithoutDays.totalStatus, 'updating');
    assert.equal(updatingWithoutDays.verifiedAt, null);
    assert.ok(updatingWithoutDays.days.every(day => day.count === null));
    await db.query(`update public.r10_synthetic_current_certificate set stock_pending = false, verified_at = $1`, [verifiedAt]);
    await db.exec(`update public.r10_synthetic_current_certificate set first_seen_until = verified_at + interval '1 second',
      standard_first_seen_until = null`);
    assert.ok((await read({ proof: null })).days.every(day => day.count === null));
    await db.exec('update public.r10_synthetic_current_certificate set verified_at = null');
    assert.equal((await read({ proof: null })).total, null);

    await db.exec("update public.contacts_projection_capture_1091 set pilot_location='site-empty' where singleton");
    assert.equal((await read({ ...emptyArgs, proof: null })).total, null);
    await db.query(`insert into public.r10_synthetic_current_certificate
      (workspace_id,location_id,scope_id,verified_at) values ('wempty','site-empty',$1,$2)`, [emptyScope, verifiedAt]);
    const currentEmpty = await read({ ...emptyArgs, proof: null });
    assert.equal(currentEmpty.state, 'partial');
    assert.equal(currentEmpty.total, 0);
    assert.equal(currentEmpty.totalStatus, null);
    assert.ok(currentEmpty.days.length === 30 && currentEmpty.days.every(day => day.count === null));
    const stockEmpty = await read({ ...emptyArgs, proof: null, stockOnly: true });
    assert.equal(stockEmpty.total, 0);
    assert.deepEqual(stockEmpty.days, []);
    await db.query(`update public.r10_synthetic_current_certificate set loyalty_applicability='applies',
      standard_stock_version=$1 where location_id='site-empty'`, [stockVersionId]);
    const emptyStandardOnly = await read({ ...emptyArgs, loyalty: true, proof: null, stockOnly: true });
    assert.equal(emptyStandardOnly.total, null);
    assert.equal(emptyStandardOnly.standardTotal, 0);
    assert.equal(emptyStandardOnly.totalScope, 'standard');
    await db.exec(`update public.r10_synthetic_current_certificate
      set first_seen_from = verified_at - interval '33 days', first_seen_until = verified_at where location_id = 'site-empty'`);
    const certifiedCurrentEmpty = await read({ ...emptyArgs, proof: null });
    assert.equal(certifiedCurrentEmpty.state, 'complete');
    assert.ok(certifiedCurrentEmpty.days.every(day => day.count === 0));

    await db.exec(await sql(`rollback/${migration}`));
    assert.equal((await db.query("select to_regclass('public.contacts_projection_groups_1091') is not null as intact")).rows[0].intact, true);
  } finally {
    await db.close();
  }
});

test('R10 server reader keeps the pilot, scope, lease and data boundary', async () => {
  const env = { OKADO_CRM_UI_ENABLED: 'pilot', OKADO_CONTACTS_PILOT_LOCATION_ID: 'site-a',
    OKADO_CONTACTS_PROJECTED_READ_ENABLED: 'true', OKADO_CONTACTS_PILOT_HISTORY_ENABLED: 'true',
    OKADO_LOYALTY_ENABLED: 'true', OKADO_CONTACTS_LOYALTY_SUMMARY_ENABLED: 'true' };
  const state = { enabled: true, allowed: true, error: false,
    lease: { expiresAt: new Date(Date.now() + 60_000).toISOString() } };
  const access = { userId: 'user-a', workspaceId: 'wa', locationId: 'site-a', scopeId: scope };
  const request = { session: { activeLocationId: 'site-a' } };
  const data = { state: 'complete', total: 0, sources: { game: 'complete', manual: 'complete', loyalty: 'complete' },
    verifiedAt: new Date().toISOString(), timeZone: 'Europe/Paris', ignored: 'sensitive',
    days: Array.from({ length: 30 }, (_, i) => ({ date: `2026-04-${String(i + 1).padStart(2, '0')}`, count: 0, ignored: 'sensitive' })) };
  const calls = [];
  const mode = { exports: {} };
  const modeSource = await readFile(new URL('./contacts-pilot-server.ts', import.meta.url), 'utf8');
  const modeCode = ts.transpileModule(modeSource, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  vm.runInNewContext(modeCode, { module: mode, exports: mode.exports, process: { env }, require: () => ({}) });
  const deps = {
    'server-only': {},
    '@/lib/contacts-pilot-server': {
      ...mode.exports,
      contactsSiteEnabled: id => state.enabled && mode.exports.contactsSiteEnabled(id),
    },
    '@/lib/crm-source-recovery-reader.mjs': { readCrmSourceRecoveryLease: async () => state.lease },
    '@/lib/customer-scope-evidence-server': { readCustomerScopeEvidence: async () => ({}) },
    '@/lib/customer-scope-server': { getContactsAccess: async () => state.allowed ? { contacts_read: access } : null },
    '@/lib/loyalty-scope-server': { resolveLoyaltyContext: async () => access },
    '@/lib/supabase': { getSupabaseAdmin: () => ({ rpc: (name, args) => ({ abortSignal: async signal => {
      calls.push({ name, args });
      assert.equal(signal.aborted, false);
      return state.error ? { error: { message: 'sensitive' }, data: null } : { data };
    } }) }) },
  };
  const mod = { exports: {} };
  const source = await readFile(new URL('./contacts-home-indicators-server.ts', import.meta.url), 'utf8');
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  vm.runInNewContext(code, { module: mod, exports: mod.exports, process: { env }, AbortSignal, require: name => {
    assert.ok(name in deps, name);
    return deps[name];
  } });
  const read = (stockOnly, expectedScope) => mod.exports.readContactsHomeIndicators(request, stockOnly, expectedScope);
  const stillValid = mod.exports.contactsHomeDaysStillValid;
  const knownDays = [{ date: "2026-04-01", count: 0 }, { date: "2026-04-02", count: 2 }];
  assert.equal(stillValid(knownDays, [...knownDays, { date: "2026-04-03", count: 0 }]), true);
  assert.equal(stillValid(knownDays, [{ date: "2026-04-01", count: null }, knownDays[1]]), false);
  assert.equal(stillValid(knownDays, [knownDays[1]]), false);
  assert.equal(stillValid(knownDays, [knownDays[0], { date: "2026-04-02", count: 1 }]), false);
  assert.equal((await read(false, emptyScope)).state, "unavailable");
  assert.equal(calls.length, 0);
  state.enabled = false;
  assert.equal((await read()).state, 'absent');
  state.enabled = true;
  state.allowed = false;
  assert.equal((await read()).state, 'unavailable');
  state.allowed = true;
  env.OKADO_CONTACTS_PILOT_HISTORY_ENABLED = 'false';
  assert.equal((await read()).state, 'unavailable');
  env.OKADO_CONTACTS_PILOT_HISTORY_ENABLED = 'true';
  const lease = state.lease;
  state.lease = { expiresAt: '2020-01-01' };
  assert.equal((await read()).state, 'unavailable');
  state.lease = null;
  env.OKADO_CRM_UI_ENABLED = 'true';
  assert.equal((await read()).state, 'unavailable');
  assert.equal(calls.length, 0);
  env.OKADO_CRM_UI_ENABLED = 'pilot';
  state.lease = lease;
  const result = await read();
  assert.equal(result.state, 'complete');
  assert.equal(result.total, 0);
  assert.ok(!('totalStatus' in result));
  assert.equal(calls[0].name, 'contacts_home_indicators_r10');
  assert.equal(calls[0].args.p_location, 'site-a');
  assert.ok(!('p_stock_only' in calls[0].args));
  assert.ok(!JSON.stringify(result).includes('sensitive'));
  data.sources.game = 'partial';
  assert.equal((await read()).total, null);
  data.state = 'partial';
  data.total = null;
  data.days[0].count = null;
  assert.equal((await read()).state, 'partial');
  assert.equal((await read()).days[0].count, null);
  assert.equal((await read()).days[1].count, 0);
  state.lease = null;
  const current = await read();
  assert.equal(current.state, 'partial');
  assert.equal(calls.at(-1).args.p_proof, null);
  env.OKADO_CRM_UI_ENABLED = 'rollout';
  assert.equal((await read()).state, 'partial', 'the rollout maintains the pilot reader for the configured location');
  assert.equal(calls.at(-1).args.p_location, 'site-a');
  assert.equal(calls.at(-1).args.p_proof, null);

  const otherSite = { session: { activeLocationId: 'site-b' } };
  const beforeStandard = calls.length;
  for (const candidateLease of [null, lease]) {
    state.lease = candidateLease;
    const standardSite = await mod.exports.readContactsHomeIndicators(otherSite);
    assert.equal(standardSite.state, 'unavailable');
    assert.equal(standardSite.total, null);
    assert.ok(standardSite.days.every(day => day.count === null));
  }
  assert.equal(calls.length, beforeStandard, 'a standard site must not call the pilot aggregate RPC');
  env.OKADO_CRM_UI_ENABLED = 'pilot';
  state.lease = null;
  data.totalStatus = 'updating';
  const updating = await read();
  assert.equal(updating.totalStatus, 'updating');
  assert.equal(updating.total, null);
  assert.equal(updating.days[0].count, null);
  assert.equal(updating.days[1].count, 0);
  data.total = 0;
  assert.equal((await read()).state, 'unavailable');
  data.total = null;
  assert.equal((await read(true)).state, 'unavailable');
  data.days = [];
  const stockOnly = await read(true);
  assert.equal(stockOnly.totalStatus, 'updating');
  assert.deepEqual(Array.from(stockOnly.days), []);
  assert.equal(calls.at(-1).args.p_stock_only, true);
  const known = { stockVersion: `${stockVersionId}:all`, seriesVersion: `${seriesVersionId}:2026-04-30:Europe/Paris:all` };
  const check = (expectedScope = scope) => mod.exports.readContactsHomeStockConditionally(request, known, expectedScope);
  assert.equal((await check()).kind, 'updating');
  assert.equal(calls.at(-1).args.p_known_stock_version, known.stockVersion);
  assert.equal(calls.at(-1).args.p_known_series_version, known.seriesVersion);
  const callsBeforeScopeChange = calls.length;
  assert.equal((await check(emptyScope)).kind, 'closed');
  assert.equal(calls.length, callsBeforeScopeChange);
  delete data.totalStatus;
  data.state = 'complete';
  data.sources.game = 'complete';
  data.stockVersion = known.stockVersion;
  data.stockUnchanged = true;
  data.seriesConfirmed = true;
  const unchanged = await check();
  assert.equal(unchanged.kind, 'unchanged');
  assert.equal(unchanged.seriesConfirmed, true);
  assert.ok(!('total' in unchanged));
  data.stockVersion = `${seriesVersionId}:all`;
  assert.equal((await check()).kind, 'closed');
  data.stockUnchanged = false;
  data.total = 0;
  const currentStock = await check();
  assert.equal(currentStock.kind, 'current');
  assert.equal(currentStock.total, 0);
  assert.equal(currentStock.totalScope, 'all');
  data.state = 'partial';
  data.total = null;
  data.standardTotal = 0;
  data.totalScope = 'standard';
  data.sources.loyalty = 'unavailable';
  data.stockVersion = `${stockVersionId}:standard`;
  const standardStock = await check();
  assert.equal(standardStock.kind, 'current');
  assert.equal(standardStock.total, 0);
  assert.equal(standardStock.totalScope, 'standard');
  data.stockUnchanged = true;
  data.standardTotal = null;
  assert.equal((await mod.exports.readContactsHomeStockConditionally(request, { stockVersion: data.stockVersion }, scope)).kind, 'unchanged');
  state.allowed = false;
  assert.ok(!('totalStatus' in (await read(true))));
  assert.equal((await check()).kind, 'closed');
  state.allowed = true;
  state.error = true;
  const error = await read();
  assert.equal(error.state, 'unavailable');
  assert.ok(!('totalStatus' in error));
});

test('a saved contact announces only a stock change to other tabs', async () => {
  const source = await readFile(new URL('./contacts-stock-change.ts', import.meta.url), 'utf8');
  const calls = [];
  const mod = { exports: {} };
  const code = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  class Channel {
    constructor(name) { calls.push(name); }
    postMessage(message) { calls.push(message); }
    close() { calls.push('close'); }
  }
  vm.runInNewContext(code, { exports: mod.exports, BroadcastChannel: Channel });
  mod.exports.announceContactsStockChange();
  assert.deepEqual(calls, ['okado:contacts-stock', 'changed', 'close']);
  vm.runInNewContext(code, { exports: mod.exports });
  assert.doesNotThrow(() => mod.exports.announceContactsStockChange());
});
