import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { isPendingGain } from "./metric-rules.ts";
import { readAllRows } from "./paginated-read.ts";

const migration = "20261231130000_results_email_attention_1142.sql";
const read = (folder, file = migration) =>
  readFileSync(new URL(`../../../../supabase/${folder}/${file}`, import.meta.url), "utf8");
const statuses = "('failed','bounced','complained','suppressed')";

test("les incidents éligibles sont dédupliqués, comptés et paginés avant de franchir l’API", async () => {
  const db = new PGlite();
  try {
    await db.exec(`
      create role anon; create role authenticated; create role service_role;
      create table campaigns(id text primary key, merchant_id text);
      create table leads(id text primary key, campaign_id text, prize_id text, status text,
        reward_expires_at timestamptz, created_at timestamptz, first_name text);
      create table reward_email_deliveries(id text primary key, campaign_id text, lead_id text,
        status text, support_is_handled boolean);
      create index reward_email_deliveries_campaign_status_idx on reward_email_deliveries(campaign_id,status,lead_id);
      create index on reward_email_deliveries(campaign_id,lead_id);
      create index on leads(campaign_id, created_at);
      grant select on campaigns, leads, reward_email_deliveries to service_role;
      insert into campaigns values ('game','merchant'),('other-game','merchant'),('foreign','other');
      insert into leads
      select 'lead-' || lpad(i::text,7,'0'), 'game', case when i%12=0 then null when i%13=0 then '' else 'prize' end,
        case when i%7=0 then 'redeemed' else 'claimed' end,
        case when i%11=0 then '2000-01-01'::timestamptz when i%5=0 then '2099-01-01'::timestamptz end,
        '2025-01-01'::timestamptz + (i/3) * interval '1 second',
        case when i%3=0 then 'Alpha' else 'Beta' end
      from generate_series(1,12000) i;
      insert into leads values ('other-lead','other-game','prize','claimed',null,now(),'Alpha'),
        ('foreign-lead','foreign','prize','claimed',null,now(),'Alpha'),
        ('wrong-campaign-delivery','game','prize','claimed',null,now(),'Alpha');
      insert into reward_email_deliveries
      select 'delivery-' || lpad(i::text,7,'0'), 'game', 'lead-' || lpad(((i-1)%12000+1)::text,7,'0'),
        (array['failed','delivered','bounced','complained','suppressed','sent'])[1+i%6], i%5=0
      from generate_series(1,18000) i;
      insert into reward_email_deliveries values
        ('other','other-game','other-lead','failed',true),('foreign','foreign','foreign-lead','failed',false),
        ('wrong','foreign','wrong-campaign-delivery','failed',false);
      analyze;
    `);
    const calls = { requests: 0, rows: 0, listBytes: 0 };
    async function readPage(sql, params, offset, limit) {
      calls.requests++;
      const { rows } = await db.query(`${sql} limit ${limit} offset ${offset}`, params);
      calls.rows += rows.length;
      return { data: rows, count: rows[0]?.total, error: null };
    }
    const page = (source, params, offset) => readPage(
      `select id, first_name, count(*) over()::int total from ${source}
       and first_name ilike 'alpha%' order by created_at desc, id`, params, offset, 50,
    );
    async function before(offset) {
      const { data: incidents } = await readAllRows((start, end) => readPage(
        `select lead_id, count(*) over()::int total from reward_email_deliveries
         where campaign_id='game' and status in ${statuses} order by id`, [], start, end - start + 1,
      ));
      const candidates = [...new Set(incidents.map(row => row.lead_id))];
      calls.listBytes = `id=in.(${candidates.join(",")})`.length;
      const { data: leads } = await readAllRows((start, end) => readPage(
        `select id,prize_id,status,reward_expires_at,count(*) over()::int total from leads
         where campaign_id='game' and id=any($1) order by id`, [candidates], start, end - start + 1,
      ));
      const eligible = leads.filter(row => isPendingGain({
        prizeId: row.prize_id, status: row.status, rewardExpiresAt: row.reward_expires_at?.toISOString(),
      })).map(row => row.id);
      return page("leads where campaign_id='game' and id=any($1)", [eligible], offset);
    }
    function after(offset) {
      return page("get_campaign_attention_leads('merchant','game') where true", [], offset);
    }
    async function sample(read) {
      const samples = [];
      let result;
      for (let i = 0; i < (process.env.OKADO_BENCHMARK ? 8 : 1); i++) {
        Object.assign(calls, { requests: 0, rows: 0, listBytes: 0 });
        const start = performance.now();
        result = await read(50);
        samples.push(performance.now() - start);
      }
      const sorted = samples.slice(1).sort((a, b) => a - b);
      console.log({ medianMs: (sorted[Math.floor(sorted.length / 2)] ?? samples[0]).toFixed(1), ...calls });
      return result;
    }
    const baseline = await sample(before);
    if (process.env.OKADO_BENCHMARK === "before") return;
    await db.exec(read("checks", "20261231130000_results_email_attention_pre.sql"));
    await db.exec(read("migrations"));
    await db.exec(read("checks", "20261231130000_results_email_attention_post.sql"));
    await db.exec("set role service_role");
    const optimized = await sample(after);
    assert.deepEqual(optimized, baseline);
    assert.equal(calls.requests, 1);
    assert.equal(calls.rows, 50);
    assert.equal(optimized.count, 2157);
    const first = await after(0);
    assert.equal(first.count, optimized.count);
    assert.equal(new Set([...first.data, ...optimized.data].map(row => row.id)).size, 100);
    assert.deepEqual((await db.query("select id from get_campaign_attention_leads('merchant','other-game')")).rows,
      [{ id: "other-lead" }]);
    assert.equal((await db.query("select id from get_campaign_attention_leads('merchant','foreign')")).rows.length, 0);
    await db.exec("reset role");
    for (const role of ["anon", "authenticated"]) {
      assert.equal((await db.query("select has_function_privilege($1,'get_campaign_attention_leads(text,text)','execute') allowed", [role])).rows[0].allowed, false);
    }
    await db.exec(read("rollback"));
    assert.equal((await db.query("select to_regprocedure('get_campaign_attention_leads(text,text)') fn")).rows[0].fn, null);
    assert.equal((await db.query("select count(*)::int total from reward_email_deliveries")).rows[0].total, 18003);
  } finally {
    await db.close();
  }
});
