import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { pg_trgm } from "@electric-sql/pglite/contrib/pg_trgm";

const migration = "20261231131000_results_contact_search_1141.sql";
const read = (folder, file = migration) =>
  readFileSync(new URL(`../../../../supabase/${folder}/${file}`, import.meta.url), "utf8");

test("recherche de jeu et contacts paginés, littéraux et séparés par établissement", async () => {
  const db = new PGlite({ extensions: { pg_trgm } });
  try {
    await db.exec(`
      create role anon; create role authenticated; create role service_role;
      create schema extensions;
      create table campaigns(id text primary key, merchant_id text);
      create table leads(id text primary key, campaign_id text references campaigns(id), first_name text,
        email text, redemption_code text, created_at timestamptz);
      create index on leads(campaign_id,created_at);
      create index on campaigns(merchant_id);
      grant select on leads, campaigns to service_role;
      insert into campaigns
      select 'game-' || (i%2+1)::text || '-' || lpad(i::text,3,'0'), 'site-' || (i%2+1)::text
      from generate_series(0,119) i;
      insert into leads
      select 'lead-' || lpad(i::text,7,'0'),
        'game-' || (i%2+1)::text || '-' || lpad((i%120)::text,3,'0'),
        case when i%755=0 then 'Ambre' when i%13=0 then 'Camille' else 'Contact ' || i end,
        'contact-' || i || '@example.test', 'OK-' || i, '2025-01-01'::timestamptz + (i/3) * interval '1 second'
      from generate_series(1,24000) i;
      insert into leads values
        ('a','game-1-000','Élodie D’Artagnan','a%_+(b),.c@example.test',E'OK-C.*[A]\\\\(B)',now()-interval '1 minute'),
        ('b','game-1-000','Élodie D''Artagnan','regular@example.test','ÁB—42',now()-interval '2 minutes'),
        ('c','game-2-001','Élodie D’Artagnan','a%_+(b),.c@example.test',E'OK-C.*[A]\\\\(B)',now()),
        ('d','game-1-000','Elodie','d''artagnan@example.test','different',now());
      analyze;
    `);
    let queries = 0;
    async function select(sql, values) {
      queries++;
      return (await db.query(sql, values)).rows;
    }
    const original = "(l.first_name ilike $2 or l.email ilike $2 or l.redemption_code ilike $2)";
    const order = "order by l.created_at desc, l.id";
    async function before(term) {
      const games = await select("select id from campaigns where merchant_id=$1 order by id", ["site-1"]);
      return select(`select l.campaign_id from leads l where l.campaign_id=any($1)
        and ${original} ${order} limit 1`, [games.map(game => game.id), `%${term}%`]);
    }
    const oldPage = (term, offset, limit) => select(
      `select l.id,count(*) over()::int total from leads l where l.campaign_id=$1 and ${original}
       ${order} limit $3 offset $4`, ["game-1-000", `%${term}%`, limit, offset],
    );
    async function sample(find, page) {
      const samples = [];
      let output;
      for (let i = 0; i < (process.env.OKADO_BENCHMARK ? 8 : 1); i++) {
        queries = 0;
        const start = performance.now();
        const game = await find("Ambre");
        const middle = performance.now();
        output = [game, await page("contact", 30, 50)];
        samples.push([middle - start, performance.now() - middle]);
      }
      const med = index => {
        const values = samples.slice(1).map(pair => pair[index]).sort((a, b) => a - b);
        return (values[Math.floor(values.length / 2)] ?? samples[0][index]).toFixed(1);
      };
      console.log({ gameMs: med(0), pageMs: med(1), queries });
      return output;
    }
    const baseline = await sample(before, oldPage);
    if (process.env.OKADO_BENCHMARK === "before") return;
    const { contactSearchPattern, matchesContactSearch } = await import("./contact-search.ts");
    await db.exec(read("checks", "20261231131000_results_contact_search_pre.sql"));
    await db.exec(read("migrations"));
    await db.exec(read("migrations", "20261231131100_results_contact_search_index_1141.sql"));
    await db.exec(read("migrations", "20261231131200_results_contact_search_statistics_1141.sql"));
    await db.exec(read("checks", "20261231131000_results_contact_search_post.sql"));
    await db.exec("set role service_role");
    const matches = "lead_contact_search(l) ~ $2";
    const after = term => select(`select l.campaign_id from leads l join campaigns c on c.id=l.campaign_id
      where c.merchant_id=$1 and ${matches} ${order} limit 1`, ["site-1", contactSearchPattern(term)]);
    const page = (term, offset = 0, limit = 50) => select(
      `select l.id,count(*) over()::int total from leads l where l.campaign_id=$1 and ${matches}
       ${order} limit $3 offset $4`, ["game-1-000", contactSearchPattern(term), limit, offset],
    );
    assert.deepEqual(await sample(after, page), baseline);
    assert.ok(baseline[0].length && baseline[1].length);
    assert.equal(queries, 2);
    for (const [term, expected] of [
      ["  ÉLODIE D'Artagnan  ", ["a", "b"]], ["a%_+(b),.c@", ["a"]],
      ["C.*[A]\\(B)", ["a"]], ["Áb-42", ["b"]], ["%_", ["a"]], ["fake.*", []],
      ["elodie d'artagnan@", []], ["\u001f", []],
    ]) {
      const rows = await page(term);
      assert.deepEqual(rows.map(row => row.id), expected, term);
    }
    assert.deepEqual(await after("elodie d’artagnan"), [{ campaign_id: "game-1-000" }]);
    assert.deepEqual(await page("elodie d’artagnan", 1, 1), [{ id: "b", total: 2 }]);
    assert.ok(matchesContactSearch("Elodie D'Artagnan", "Élodie D’Artagnan"));
    assert.ok(!matchesContactSearch("Elodie D'Artagnan", "Élodie", "D’Artagnan"));
    await db.exec("reset role");
    for (const role of ["anon", "authenticated"]) {
      assert.equal((await db.query("select has_function_privilege($1,'lead_contact_search(leads)','execute') allowed", [role])).rows[0].allowed, false);
    }
    await db.exec(read("rollback"));
    assert.equal((await db.query("select to_regprocedure('lead_contact_search(leads)') fn")).rows[0].fn, null);
    assert.equal((await db.query("select count(*)::int total from leads")).rows[0].total, 24004);
  } finally {
    await db.close();
  }
});
