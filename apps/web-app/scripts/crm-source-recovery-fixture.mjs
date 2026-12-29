import assert from 'node:assert/strict';
import { createHmac, randomUUID } from 'node:crypto';
import { readFile, rm, writeFile } from 'node:fs/promises';
import { setTimeout as delay } from 'node:timers/promises';

const schema = 'crm_source_recovery_fixture';
const workspace = 'fixture-workspace';
const foreignWorkspace = 'other-workspace';
const key = Buffer.alloc(32, 7);
const sourceToken = (origin, id) => createHmac('sha256', key)
  .update(JSON.stringify(['fixture-source', origin, id])).digest('hex');
const erasedToken = sourceToken(workspace, 'erased');
const retainedToken = sourceToken(workspace, 'retained');
const future = () => new Date(Date.now() + 60_000).toISOString();

export async function prepareSourceRecoveryFixture(admin) {
  const definition = await readFile(new URL('./crm-source-recovery-fixture.sql', import.meta.url), 'utf8');
  await admin.query(definition);
  const checkpoint = [randomUUID(), '0', randomUUID()];
  await admin.query(`insert into ${schema}.checkpoint values (true,$1,$2,$3)`, checkpoint);
  await admin.query(`insert into ${schema}.coverage values ($1,'leads'),($2,'leads')`, [workspace, foreignWorkspace]);
  await admin.query(`
    insert into ${schema}.historical_row values
      ('erased',$1,'archives',$3,''),
      ('erased',$1,'leads',$3,'shared@example.test'),
      ('retained',$1,'leads',$4,'shared@example.test'),
      ('unknown',$1,'leads',null,''),
      ('foreign',$2,'leads',$5,'shared@example.test')`,
  [workspace, foreignWorkspace, erasedToken, retainedToken, sourceToken(foreignWorkspace, 'erased')]);
  return checkpoint;
}

async function observe(app, proof, { tenant = workspace, segment = 'leads', detail = null } = {}) {
  const args = proof ?? [null, null, null, null];
  // Each consumer filters the authorized source rows before deriving a result.
  const { rows: [result] } = await app.query(`
    with gate as materialized (
      select ${schema}.segment_state($1,$2,$3,$4,$5,$6) as state
    ), visible as materialized (
      select id, email from ${schema}.historical_row cross join gate
      where workspace_id = $1 and segment = $2 and state = 'ready'
        and ${schema}.source_erased(source_token) is false
    )
    select state, (select count(distinct email)::int from visible) as total,
      (select count(*)::int from visible) as sources,
      array(select id from visible order by id limit 1) as list,
      array(select id from visible where id = $7) as detail,
      array(select id from visible order by id) as export
    from gate`, [tenant, segment, ...args, detail]);
  return result;
}

export async function testSourceRecoveryFixture({ admin, app, restored, restoredApp, checkpoint, witnessFile }) {
  await assert.rejects(app.query(`select * from ${schema}.erasure`), { code: '42501' });
  assert.equal((await admin.query(`select has_schema_privilege('authenticated',$1,'usage') as visible`, [schema]))
    .rows[0].visible, false);

  const expiresAt = (await admin.query("select clock_timestamp() + interval '2 seconds' as deadline"))
    .rows[0].deadline;
  const before = [...checkpoint, expiresAt];
  assert.deepEqual(await observe(app, before, { detail: 'erased' }), {
    state: 'ready', total: 1, sources: 2, list: ['erased'], detail: ['erased'], export: ['erased', 'retained'],
  });
  assert.equal((await observe(app, before, { segment: 'archives' })).state, 'uncovered');
  assert.equal((await observe(app, null)).state, 'unavailable');
  assert.equal((await observe(app, [...checkpoint, 'infinity'])).state, 'unavailable');
  assert.equal((await observe(restoredApp, before)).state, 'ready');

  // A file outside pg_dump models an independently supplied proof. The
  // fixture never promotes an old PostgreSQL checkpoint into that file.
  const pending = { status: 'pending', checkpoint: [checkpoint[0], '1', randomUUID()], token: erasedToken };
  const readProof = async () => {
    try {
      const state = JSON.parse(await readFile(witnessFile, 'utf8'));
      return state.status === 'ready' ? [...state.checkpoint, state.expiresAt] : null;
    } catch {
      return null;
    }
  };
  assert.equal((await observe(app, await readProof())).state, 'unavailable');
  await writeFile(witnessFile, JSON.stringify(pending));
  assert.equal((await observe(app, await readProof())).state, 'unavailable');

  // The issuer must drain earlier leases before applying an erasure. Use a
  // short lease in the fixture and observe PostgreSQL reject it after expiry.
  await delay(Math.max(0, expiresAt.getTime() - Date.now()) + 100);
  assert.equal((await observe(restoredApp, before)).state, 'unavailable');

  const apply = async (pool, next) => {
    const writer = await pool.connect();
    try {
      await writer.query('begin');
      await writer.query(`insert into ${schema}.erasure values ($1,1)`, [erasedToken]);
      await writer.query(`update ${schema}.checkpoint set generation=$1, revision=$2, receipt=$3`, next);
      if (pool === admin) {
        const deleted = await writer.query(`delete from ${schema}.historical_row where source_token=$1`, [erasedToken]);
        assert.equal(deleted.rowCount, 2);
        assert.equal((await observe(app, [...next, future()])).state, 'unavailable');
      }
      await writer.query('commit');
    } finally {
      await writer.query('rollback');
      writer.release();
    }
  };
  await apply(admin, pending.checkpoint);
  assert.equal((await observe(app, await readProof())).state, 'unavailable');
  await writeFile(witnessFile, JSON.stringify({ ...pending, status: 'ready', expiresAt: future() }));
  const current = await readProof();
  assert.deepEqual(await observe(app, current, { detail: 'erased' }), {
    state: 'ready', total: 1, sources: 1, list: ['retained'], detail: [], export: ['retained'],
  });
  assert.equal((await observe(app, current, { detail: 'retained' })).detail[0], 'retained');
  assert.deepEqual((await observe(app, current, { tenant: foreignWorkspace })).export, ['foreign']);
  assert.equal((await observe(app, [randomUUID(), ...current.slice(1)])).state, 'unavailable');
  assert.equal((await observe(app, [...current.slice(0, 2), randomUUID(), current[3]])).state, 'unavailable');
  assert.equal((await observe(app, current, { tenant: 'unknown-workspace' })).state, 'uncovered');

  // The dump contains the old checkpoint and no erasure. Recovery requires
  // replay in the restored target and a new generation issued after approval.
  assert.equal((await observe(restoredApp, current)).state, 'unavailable');
  assert.equal((await restored.query(`select 1 from ${schema}.historical_row where source_token=$1`, [erasedToken])).rowCount, 2);
  const recovered = [randomUUID(), current[1], randomUUID()];
  await apply(restored, recovered);
  assert.equal((await observe(restoredApp, current)).state, 'unavailable');
  await writeFile(witnessFile, JSON.stringify({ status: 'ready', checkpoint: recovered, expiresAt: future() }));
  const reopened = await readProof();
  assert.deepEqual(await observe(restoredApp, reopened, { detail: 'erased' }), {
    state: 'ready', total: 1, sources: 1, list: ['retained'], detail: [], export: ['retained'],
  });
  assert.equal((await observe(restoredApp, reopened, { segment: 'archives' })).state, 'uncovered');
  await writeFile(witnessFile, 'interrupted fixture write');
  assert.equal((await observe(restoredApp, await readProof())).state, 'unavailable');
  await rm(witnessFile);
  assert.equal((await observe(restoredApp, await readProof())).state, 'unavailable');
}
