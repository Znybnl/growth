import { mkdir, readFile, writeFile } from "node:fs/promises";

const supabase = new URL("../supabase/", import.meta.url);
const target = new URL("install/contacts-rollout-1182/", supabase);
const read = async path => (await readFile(new URL(path, supabase), "utf8")).replace(/\r\n/g, "\n").trim();
const migrations = [
  "20270102010000_contacts_rollout_scheduler_1182",
  "20270102011000_contacts_rollout_projection_1182",
  "20270102012000_contacts_rollout_reader_1182",
];
const body = async path => {
  const sql = await read(path);
  if (!sql.startsWith("begin;\n") || !sql.endsWith("\ncommit;")) throw new Error(`Transaction attendue dans ${path}`);
  return sql.slice("begin;\n".length, -"\ncommit;".length);
};

function guard(select, label) {
  return `do $guard$
declare failure text;
begin
  select string_agg(key, ', ' order by key) into failure
  from (${select.replace(/;$/, "")}) checks cross join lateral jsonb_each(to_jsonb(checks))
  where value is distinct from 'true'::jsonb;
  if failure is not null then raise exception '${label} #1182 : %', failure; end if;
end
$guard$;`;
}

const pre = await read("checks/contacts-rollout-1182-pre.sql");
const post = await read("checks/contacts-rollout-1182-post.sql");
const install = await Promise.all(migrations.map(version => body(`migrations/${version}.sql`)));
const rollback = await Promise.all([...migrations].reverse().map(version => body(`rollback/${version}.sql`)));
const lock = "select pg_advisory_xact_lock(1182, 0);";
const transaction = statements => ["begin;", "set local lock_timeout='4s';", lock, ...statements, "commit;"].join("\n\n");
const outputs = {
  "01-precontrole.sql": pre,
  "02-installation-inactive.sql": transaction([guard(pre, "Précontrôle en échec"), ...install, guard(post, "Postcontrôle en échec")]),
  "03-postcontrole.sql": post,
  "04-suspendre.sql": "update crm_source_recovery.contacts_rollout_control_1182 set mode='off' where singleton returning mode;",
  "05-retour.sql": transaction(rollback),
};
const testing = process.argv.includes("--check");
if (!testing) await mkdir(target, { recursive: true });
for (const [name, content] of Object.entries(outputs)) {
  const path = new URL(name, target);
  const text = "-- Généré par scripts/build-contacts-rollout-install-sql.mjs. Copier le fichier entier.\n" + content + "\n";
  if (testing) {
    if ((await readFile(path, "utf8")).replace(/\r\n/g, "\n") !== text) throw new Error(`Régénérer ${name}`);
  } else await writeFile(path, text);
}
console.log("5 scripts SQL #1182 vérifiés");
