import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { PGlite } from '@electric-sql/pglite';

const file = path => new URL(`../../../../${path}`, import.meta.url);
const read = path => readFile(file(path), 'utf8');

test('wallet associations are scoped, private, unique and protect rollback', async () => {
  const db = new PGlite();
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
      create table loyalty_identity_contacts_1058(workspace_id text, scope_id uuid, identity_id uuid, primary key(workspace_id,scope_id,identity_id));
      create table loyalty_programs_1051(workspace_id text, scope_id uuid, id uuid, primary key(workspace_id,scope_id,id));
      insert into loyalty_identity_contacts_1058 values ('a','00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000002');
      insert into loyalty_programs_1051 values ('a','00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000003');`);
    assert.ok(Object.values((await db.query(await read('scripts/precheck-wallet-1076.sql'))).rows[0]).every(Boolean));
    await db.exec(await read('supabase/migrations/20261225100000_wallet_cards_1076.sql'));
    assert.ok(Object.values((await db.query(await read('scripts/check-wallet-1076.sql'))).rows[0]).every(Boolean));
    const insert = `insert into wallet_cards_1076(workspace_id,scope_id,identity_id,program_id,provider,reference_digest) values ($1,$2,$3,$4,$5,$6)`;
    const base = ['a','00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000003','apple','a'.repeat(64)];
    await db.query(insert, base);
    await assert.rejects(() => db.query(insert, [...base.slice(0,5), 'b'.repeat(64)]), { code: '23505' });
    await db.query(insert, [...base.slice(0,4), 'google', 'd'.repeat(64)]);
    await assert.rejects(() => db.query(insert, [...base.slice(0,4), 'google', 'a'.repeat(64)]), { code: '23505' });
    await assert.rejects(() => db.query(insert, [...base.slice(0,4), 'other', 'e'.repeat(64)]), { code: '23514' });
    await assert.rejects(() => db.query(insert, [...base.slice(0,4), 'apple', 'opaque-raw-value']), { code: '23514' });
    await assert.rejects(() => db.query(insert, ['b', ...base.slice(1,5), 'c'.repeat(64)]), { code: '23503' });
    await assert.rejects(() => db.query(insert, [base[0], '00000000-0000-0000-0000-000000000099', ...base.slice(2,5), 'c'.repeat(64)]), { code: '23503' });
    await assert.rejects(() => db.query(insert, [...base.slice(0,3), '00000000-0000-0000-0000-000000000099', 'apple', 'c'.repeat(64)]), { code: '23503' });
    await db.exec("update wallet_cards_1076 set revoked_at=now() where provider='apple'");
    await db.query(insert, [...base.slice(0,5), 'b'.repeat(64)]);
    assert.deepEqual((await db.query('select provider, count(*)::int as n from wallet_cards_1076 where revoked_at is null group by provider order by provider')).rows, [{provider:'apple',n:1},{provider:'google',n:1}]);
    assert.equal((await db.query('select count(*)::int as n from loyalty_identity_contacts_1058')).rows[0].n, 1);
    const rollback = await read('supabase/rollback/20261225100000_wallet_cards_1076.sql');
    await assert.rejects(() => db.exec(rollback), /Rollback refusé/);
    await db.exec('rollback');
    for (const role of ['anon', 'authenticated', 'service_role']) {
      await db.exec(`set role ${role}`);
      await assert.rejects(() => db.query('select * from wallet_cards_1076'), { code: '42501' });
      await db.exec('reset role');
    }
    await db.exec('delete from wallet_cards_1076');
    await db.exec(rollback);
    assert.equal((await db.query("select to_regclass('public.wallet_cards_1076') as name")).rows[0].name, null);
  } finally { await db.close(); }
});
