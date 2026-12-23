import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';

test('projection reads frozen cycle and unredeemed rights; revoked cards are absent', async () => {
  const db = new PGlite();
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role;
      create table wallet_cards_1076(id uuid,workspace_id text,scope_id uuid,identity_id uuid,program_id uuid,revoked_at timestamptz);
      create table loyalty_identity_contacts_1058(workspace_id text,scope_id uuid,identity_id uuid,contact_id uuid);
      create table customer_scopes(workspace_id text,id uuid,display_name text);
      create table loyalty_programs_1051(workspace_id text,scope_id uuid,id uuid,threshold integer,reward_terms jsonb);
      create table loyalty_cycles_1051(workspace_id text,scope_id uuid,program_id uuid,contact_id uuid,id uuid,threshold integer,reward_terms jsonb,completed_at timestamptz);
      create table loyalty_stamps_1051(workspace_id text,scope_id uuid,program_id uuid,contact_id uuid,cycle_id uuid);
      create table loyalty_rewards_1051(workspace_id text,scope_id uuid,program_id uuid,contact_id uuid,id uuid);
      create table loyalty_reward_redemptions_1062(reward_id uuid,workspace_id text,scope_id uuid);
      insert into wallet_cards_1076 values ('00000000-0000-0000-0000-000000000001','w','00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000004',null);
      insert into loyalty_identity_contacts_1058 values ('w','00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000003','00000000-0000-0000-0000-000000000005');
      insert into customer_scopes values ('w','00000000-0000-0000-0000-000000000002','Test');
      insert into loyalty_programs_1051 values ('w','00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000004',9,'{"reward":"new"}');
      insert into loyalty_cycles_1051 values ('w','00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000004','00000000-0000-0000-0000-000000000005','00000000-0000-0000-0000-000000000006',5,'{"reward":"frozen","conditions":"test"}',null);
      insert into loyalty_stamps_1051 values ('w','00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000004','00000000-0000-0000-0000-000000000005','00000000-0000-0000-0000-000000000006');
      insert into loyalty_rewards_1051 values ('w','00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000004','00000000-0000-0000-0000-000000000005','00000000-0000-0000-0000-000000000007');`);
    await db.exec(await readFile(new URL('../../../../supabase/migrations/20261225110000_wallet_projection_1076.sql', import.meta.url), 'utf8'));
    const query = "select wallet_projection_1076('00000000-0000-0000-0000-000000000001') as p";
    assert.deepEqual((await db.query(query)).rows[0].p, { commerce:'Test', threshold:5, stamps:1, reward:'frozen', conditions:'test', availableRewards:1 });
    await db.exec("update wallet_cards_1076 set revoked_at=now()");
    assert.equal((await db.query(query)).rows[0].p, null);
    await db.exec('set role service_role');
    await assert.rejects(() => db.query(query), { code:'42501' });
  } finally { await db.close(); }
});
