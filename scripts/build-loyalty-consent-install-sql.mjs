import { mkdir, readFile, writeFile } from "node:fs/promises";

const release = "20270101130000_loyalty_marketing_consent";
const supabase = new URL("../supabase/", import.meta.url);
const output = new URL("install/loyalty-marketing-1177/", supabase);
const read = async path => (await readFile(new URL(path, supabase), "utf8")).replace(/\r\n/g, "\n").trim();
const [pre, install, post, rollback] = await Promise.all([
  read(`checks/${release}_pre.sql`),
  read(`migrations/${release}.sql`),
  read(`checks/${release}_post.sql`),
  read(`rollback/${release}.sql`),
]);

const header = "-- Généré par node scripts/build-loyalty-consent-install-sql.mjs. Copier le fichier entier.\n";
const transactionSettings = `set local search_path = pg_catalog, public;
set local lock_timeout = '3s';
set local statement_timeout = '1min';
do $loyalty_install_lock$
begin
  if not pg_try_advisory_xact_lock(1177, 0) then
    raise exception 'Une opération SQL Consentement Fidélité est déjà en cours';
  end if;
end $loyalty_install_lock$;`;

function guard(query, operation) {
  return `do $loyalty_consent_guard$
declare failures text;
begin
  select string_agg(result.key, ', ' order by result.key) into failures
  from (
${query.replace(/;$/, "").split("\n").map(line => "    " + line).join("\n")}
  ) as checks
  cross join lateral jsonb_each(to_jsonb(checks)) as result
  where result.value is distinct from 'true'::jsonb;
  if failures is not null then
    raise exception '${operation} Consentement Fidélité refusée : %', failures;
  end if;
end $loyalty_consent_guard$;`;
}

const files = [
  ["01-precontrole.sql", pre],
  ["02-installation.sql", install.replace(/^begin;\n/, `begin;\n${transactionSettings}\n${guard(pre, "Installation")}\n`)
    .replace(/\ncommit;$/, `\n${guard(post, "Installation")}\ncommit;`)],
  ["03-postcontrole.sql", post],
  ["04-retour.sql", rollback.replace(/^begin;\n/, `begin;\n${transactionSettings}\n`)],
];

const check = process.argv[2] === "--check";
if (!check) await mkdir(output, { recursive: true });
for (const [file, contents] of files) {
  const target = new URL(file, output);
  const expected = header + contents + "\n";
  if (check) {
    if ((await readFile(target, "utf8")).replace(/\r\n/g, "\n") !== expected) {
      throw new Error(`${file} : régénérer les scripts de livraison Consentement Fidélité.`);
    }
  } else {
    await writeFile(target, expected);
  }
}
