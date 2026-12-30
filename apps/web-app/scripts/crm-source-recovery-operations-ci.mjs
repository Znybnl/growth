import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { performance } from 'node:perf_hooks';

const schema = 'crm_source_recovery';
const deadline = () => new Date(Date.now() + 60_000).toISOString();
const readGate = async (app, proof, segment = 'leads') => (
  await app.query(`select ${schema}.segment_state('workspace',$5,$1,$2,$3,$4) as state`,
    [proof?.generation, proof?.revision, proof?.receipt, proof?.expiresAt, segment])
).rows[0].state;
const stageSql = `select ${schema}.stage_erasure($1,$2,$3,$4,$5) as staged`;

export async function prepareSourceOperations(admin) {
  await admin.query(`
    insert into campaigns(id, merchant_id) values ('source-operations','shop'), ('empty-operations','shop');
    insert into leads(id,campaign_id,email,created_at,status,first_name,marketing_consent,action_confirmed) values
      ('source-erased','source-operations','same@example.test',now(),'lost','Fictif',false,false),
      ('source-retained','source-operations','same@example.test',now(),'lost','Fictif',false,false),
      ('source-archive','source-operations','archive@example.test',now()-interval '4 years','lost','Fictif',false,false);
  `);
  const { rows: [initial] } = await admin.query(`
    update ${schema}.checkpoint set armed=true,suspended=false returning generation,revision,receipt
  `);
  await admin.query(`
    insert into ${schema}.coverage values ('workspace','leads',clock_timestamp()-interval '1 day',gen_random_uuid())
  `);
  return async () => ({ ...initial, expiresAt: deadline() });
}

async function transaction(pool, run) {
  const client = await pool.connect();
  try {
    await client.query('begin');
    await run(client);
    await client.query('commit');
  } finally {
    try { await client.query('rollback'); } finally { client.release(); }
  }
}

async function visible(app, proof) {
  return (await app.query(`
    with gate as materialized (
      select ${schema}.segment_state('workspace','leads',$1,$2,$3,$4) as state
    ), eligible as materialized (
      select id,email from public.leads cross join gate
      where campaign_id='source-operations' and state='ready'
        and ${schema}.source_erased(${schema}.source_key(id,created_at)) is false
    )
    select state, array(select id from eligible order by id limit 1) as list,
      array(select id from eligible where id='source-erased') as detail,
      case when state='ready' then (select count(distinct email)::int from eligible) end as total,
      case when state='ready' then array(select id from eligible order by id) end as export
    from gate`, [proof.generation, proof.revision, proof.receipt, proof.expiresAt])).rows[0];
}

export async function testSourceOperations({ admin, app, restored, restoredApp, initial }) {
  assert.equal(await readGate(app, initial), 'ready');
  assert.equal(await readGate(app, initial, 'archives'), 'uncovered');
  await assert.rejects(app.query(`select * from ${schema}.erasure`), { code: '42501' });
  assert.equal((await admin.query("select has_schema_privilege('authenticated','crm_source_recovery','usage') as visible")).rows[0].visible, false);
  assert.equal((await admin.query(`select has_function_privilege('service_role','${schema}.stage_erasure(uuid,uuid,bigint,uuid,text[])','execute') as allowed`)).rows[0].allowed, false);
  await assert.rejects(admin.query("delete from leads where id='source-erased'"), /requires a staged intent/);
  await assert.rejects(admin.query("update leads set created_at=now() where id='source-erased'"), /provenance is immutable/);

  const purge = pool => pool.query('select public.purge_personal_data()');
  await purge(admin);
  await purge(restored);
  const { rows: tokens } = await admin.query(`
    select id,${schema}.source_key(id,created_at) as key from leads where id in ('source-erased','source-retained')
    union all
    select id,${schema}.source_key(id,original_created_at) from archived_leads where id='source-archive'
    order by id`);
  assert.equal(tokens.length, 3);
  assert.equal(new Set(tokens.map(source => source.key)).size, 3);
  const [archive, erased, retained] = tokens;
  for (const pool of [admin, restored]) {
    await pool.query("update archived_leads set purge_after=clock_timestamp()-interval '1 day' where id='source-archive'");
  }
  await assert.rejects(purge(admin), /requires a staged intent/);
  assert.equal((await admin.query(`select count(*)::int as n from ${schema}.erasure`)).rows[0].n, 0);
  assert.deepEqual(await visible(app, initial), {
    state: 'ready', list: ['source-erased'], detail: ['source-erased'], total: 1, export: ['source-erased','source-retained'],
  });

  // Preserve authorization and the campaign's real facts. Execute the
  // candidate RPC through the same SQL role as the normal SaaS flow.
  const deleteCampaign = 'select public.delete_empty_campaign_1098($1,$2) as result';
  assert.equal((await app.query(deleteCampaign, ['source-operations','foreign'])).rows[0].result, 'missing');
  assert.equal((await app.query(deleteCampaign, ['source-operations','shop'])).rows[0].result, 'has_history');
  await admin.query("insert into campaigns(id,merchant_id) values ('race-operations','shop')");
  let deleting;
  await transaction(admin, async writer => {
    await writer.query("insert into leads(id,campaign_id,email,created_at,status) values ('race','race-operations','race@example.test',now(),'lost')");
    deleting = app.query(deleteCampaign, ['race-operations','shop']);
  });
  assert.equal((await deleting).rows[0].result, 'has_history');
  assert.equal((await app.query(deleteCampaign, ['empty-operations', null])).rows[0].result, 'deleted');

  // Suspension takes the same row lock as bridge materialization.
  let suspension;
  await transaction(app, async reader => {
    const { rows: [lock] } = await reader.query(
      `select ${schema}.lock_segment('workspace','leads',$1,$2,$3,$4) as state`,
      [initial.generation, initial.revision, initial.receipt, initial.expiresAt],
    );
    assert.equal(lock.state, 'ready');
    suspension = admin.query(`update ${schema}.checkpoint set suspended=true`);
    assert.equal(await readGate(app, initial), 'ready');
  });
  await suspension;
  assert.equal(await readGate(app, initial), 'unavailable');

  const { rows: [newSource] } = await admin.query(`
    insert into leads(id,campaign_id,email,created_at,status)
    values ('source-after-backup','source-operations','later@example.test',now(),'lost')
    returning ${schema}.source_key(id,created_at) as key
  `);
  const receipt = randomUUID();
  const intent = [receipt, initial.generation, initial.revision, initial.receipt, [archive.key, erased.key, newSource.key]];
  await assert.rejects(transaction(admin, async writer => {
    await writer.query(stageSql, intent);
    // An individually valid deletion still rolls back with an incomplete batch.
    await writer.query("delete from leads where id='source-erased'");
  }), /did not match intent/);
  assert.equal((await admin.query("select 1 from leads where id='source-erased'")).rowCount, 1);

  const erase = async (pool, recovery = false) => transaction(pool, async writer => {
    assert.equal((await writer.query(stageSql, intent)).rows[0].staged, true);
    if (recovery) {
      const { rows: [absent] } = await writer.query(`select ${schema}.confirm_restored_absence($1) as n`, [receipt]);
      assert.equal(absent.n, '1');
    }
    await writer.query("delete from leads where id in ('source-erased','source-after-backup')");
    await purge(writer);
    if (!recovery) {
      assert.equal((await admin.query("select 1 from leads where id='source-erased'")).rowCount, 1);
      assert.equal(await readGate(app, initial), 'unavailable');
    }
  });
  await erase(admin);
  assert.equal((await admin.query(`select writer from ${schema}.operation where id=$1`, [receipt])).rows[0].writer, null);
  assert.equal((await admin.query(stageSql, intent)).rows[0].staged, false);
  assert.equal((await app.query(`select ${schema}.source_erased($1) as erased`, [retained.key])).rows[0].erased, false);
  assert.equal((await admin.query("select 1 from archived_leads where id='source-archive'")).rowCount, 0);

  const current = { ...initial, revision: '1', receipt, expiresAt: deadline() };
  await admin.query(`update ${schema}.checkpoint set suspended=false`);
  assert.deepEqual(await visible(app, current), {
    state: 'ready', list: ['source-retained'], detail: [], total: 1, export: ['source-retained'],
  });
  assert.equal(await readGate(restoredApp, current), 'unavailable');
  assert.equal((await restoredApp.query("select 1 from leads where id='source-erased'")).rowCount, 1);

  await restored.query(`update ${schema}.checkpoint set suspended=true`);
  await erase(restored, true);
  assert.equal((await restoredApp.query(`select ${schema}.source_erased($1) as erased`, [newSource.key])).rows[0].erased, true);
  const recovered = { ...current, generation: randomUUID(), receipt: randomUUID(), expiresAt: deadline() };
  await restored.query(`update ${schema}.checkpoint set generation=$1, receipt=$2, suspended=false`, [recovered.generation, recovered.receipt]);
  assert.equal(await readGate(restoredApp, current), 'unavailable');
  assert.equal((await visible(restoredApp, recovered)).detail.length, 0);
  assert.equal((await restoredApp.query("select 1 from leads where id='source-erased'")).rowCount, 0);
  assert.equal((await restoredApp.query("select 1 from archived_leads where id='source-archive'")).rowCount, 0);
  assert.equal(await readGate(restoredApp, recovered, 'archives'), 'uncovered');
  assert.equal(await readGate(restoredApp, { ...recovered, expiresAt: new Date(0).toISOString() }), 'unavailable');

  // Measure only the SQL erasure gate and indexed membership probes.
  const samples = [];
  for (let run = 0; run < 6; run++) {
    const start = performance.now();
    const { rows: [result] } = await app.query(`
      with gate as materialized (
        select ${schema}.segment_state('workspace','leads',$1,$2,$3,$4) as state
      )
      select count(*)::int as n from gate, generate_series(1,1000) n
      where state='ready' and ${schema}.source_erased(encode(sha256(int4send(n)),'hex')) is false
    `, [current.generation, current.revision, receipt, deadline()]);
    assert.equal(result.n, 1000);
    if (run > 0) samples.push(performance.now() - start);
  }
  console.log(`CRM source guard, 1,000 indexed probes, median of five warm queries: ${samples.sort((a,b) => a-b)[2].toFixed(1)} ms.`);

  // Model B's already indexed facts with precomputed canonical source keys.
  // Exercise an exact total before pagination without calling a definer per row.
  await transaction(admin, async model => {
    await model.query(`
      create temporary table source_projection_ci on commit drop as
      select n as id, case when n=1 then $1 else encode(sha256(int4send(n)),'hex') end as source_token
      from generate_series(1,300000) n;
    `, [erased.key]);
    await model.query('alter table source_projection_ci add primary key (id); analyze source_projection_ci');
    const times = [];
    for (let run = 0; run < 6; run++) {
      const start = performance.now();
      const { rows: [result] } = await model.query(`
        with gate as materialized (
          select ${schema}.segment_state('workspace','leads',$1,$2,$3,$4) as state
        )
        select count(*)::int as total, min(f.id) as first
        from source_projection_ci f cross join gate
        where gate.state='ready' and not exists (
          select 1 from ${schema}.erasure e where e.source_token=f.source_token and e.observed
        )
      `, [current.generation, current.revision, receipt, deadline()]);
      assert.deepEqual(result, { total: 299999, first: 2 });
      if (run > 0) times.push(performance.now() - start);
    }
    console.log(`CRM source guard, exact total over 300,000 precomputed facts, median of five warm queries: ${times.sort((a,b) => a-b)[2].toFixed(1)} ms.`);
  });
}
