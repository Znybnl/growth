import { mkdir, readFile, writeFile } from "node:fs/promises";

const releases = [
  "20270101090000_contacts_home_indicators_r10",
  "20270101100000_contacts_home_checkpoint_r10",
  "20270101130500_loyalty_home_indicators_r10",
];
const supabase = new URL("../supabase/", import.meta.url);
const output = new URL("install/r10-home-1176/", supabase);
const read = async path => (await readFile(new URL(path, supabase), "utf8")).replace(/\r\n/g, "\n").trim();

function body(sql) {
  const match = /^begin;\n([\s\S]*)\ncommit;$/i.exec(sql);
  if (!match) throw new Error("Transaction SQL R10 manquante ou inattendue.");
  return match[1].trim();
}

const [reader, certificate, loyalty] = await Promise.all(releases.map(async file => body(await read(`migrations/${file}.sql`))));
const [readerRollback, certificateRollback] = await Promise.all(releases.slice(0, 2).map(async file => body(await read(`rollback/${file}.sql`))));

for (const sql of [reader, certificate, loyalty, readerRollback, certificateRollback]) {
  if (/\bset\s+(?:local\s+|session\s+)?"?okado\./i.test(sql)) {
    throw new Error("Un paramètre de session Okado doit être géré dans le corps SQL avec set_config.");
  }
}

const checkpoint = "crm_source_recovery.contacts_home_checkpoint_r10";
const indexes = [
  ["public.contacts_projection_groups_first_r10", "public.contacts_projection_groups_1091"],
  ["public.contacts_projection_manual_link_r10", "public.contacts_projection_sources_1091"],
];
const functions = [
  ["public.contacts_home_indicators_r10(text,text,text,uuid,uuid,boolean,jsonb,boolean,text,text)", true, "pg_catalog"],
  ["public.advance_contacts_home_for_pilot_r10(text)", true, "pg_catalog"],
  ["public.refresh_contacts_home_checkpoint_r10(text,text,text,uuid)", true, "pg_catalog"],
  ["public.refresh_contacts_home_for_pilot_r10(text)", true, "pg_catalog"],
  ["public.loyalty_home_indicators_r10(text,text,text,uuid)", true, "pg_catalog, public"],
  ["crm_source_recovery.contacts_home_evidence_r10(text,text,uuid,uuid,uuid,bigint,uuid)", false, "pg_catalog"],
  ["crm_source_recovery.contacts_home_current_evidence_r10(text,text,uuid,uuid)", false, "pg_catalog"],
  ["crm_source_recovery.invalidate_contacts_home_checkpoint_r10()", false, "pg_catalog", true],
  ["crm_source_recovery.invalidate_contacts_home_boundary_r10()", false, "pg_catalog", true],
  ["crm_source_recovery.invalidate_contacts_home_ambiguous_lead_r10()", false, "pg_catalog", true],
  ["crm_source_recovery.invalidate_contacts_home_loyalty_r10()", false, "pg_catalog", true],
];
const triggers = [...certificate.matchAll(/^create trigger (\w+)[^;]*?\bon ([\w.]+)\s+for each (?:row|statement)[^;]*?execute function ([\w.]+)\(\);/gim)]
  .map(([, name, relation, fn]) => [name, relation, `${fn}()`]);
if (!triggers.length || triggers.length !== [...certificate.matchAll(/^create trigger /gim)].length) {
  throw new Error("Inventaire des déclencheurs R10 incomplet.");
}

const requiredRelations = [
  "crm_source_recovery.checkpoint", "crm_source_recovery.erasure",
  "public.archived_leads", "public.campaigns",
  "public.contacts_projection_bootstrap_1091", "public.contacts_projection_capture_1091",
  "public.contacts_projection_crm_pending_1091", "public.contacts_projection_groups_1091",
  "public.contacts_projection_pending_1091", "public.contacts_projection_sources_1091",
  "public.crm_contact_points", "public.crm_contacts", "public.crm_history_links_1038",
  "public.customer_scope_locations", "public.customer_scopes", "public.leads",
  "public.loyalty_cycles_1051", "public.loyalty_identities", "public.loyalty_identity_contacts_1058",
  "public.loyalty_identity_restrictions_1066", "public.loyalty_program_sites_1051", "public.loyalty_programs_1051",
  "public.loyalty_reward_redemptions_1062", "public.loyalty_stamps_1051",
  "public.merchant_membership_locations", "public.merchant_workspace_memberships", "public.merchants",
];
const requiredFunctions = [
  "crm_source_recovery.lock_segment(text,text,uuid,bigint,uuid,timestamptz)",
  "crm_source_recovery.source_erased(text)",
  "crm_source_recovery.source_tokens(text,timestamptz,timestamptz)",
  "public.contacts_history_email_1091(text)",
  "public.contacts_history_pilot_1091(text,uuid,jsonb,jsonb)",
  "public.contacts_loyalty_access_b2(text,text,text,uuid)",
  "public.contacts_loyalty_facts_b2(text,text,uuid,uuid)",
  "public.contacts_projection_ingest_lead_1091()",
  "public.contacts_projection_ingest_manual_1091()",
  "public.loyalty_pilot_site_allowed_1066(text,uuid,text,boolean)",
];
const requiredColumns = [
  ["public.contacts_projection_capture_1091", "pilot_location"],
  ["public.contacts_projection_capture_1091", "pilot_current_sources"],
  ["public.leads", "pre_game_collected_at"],
  ["public.merchants", "time_zone"],
];

const values = rows => "values\n    " + rows.map(row => "(" + row.map(value => typeof value === "boolean" ? String(value) : `'${value}'`).join(", ") + ")").join(",\n    ");
const names = names => values(names.map(name => [name]));

const pre = `select
  (select count(*) = 3 from pg_roles where rolname in ('anon','authenticated','service_role')) as roles_supabase,
  to_regnamespace('crm_source_recovery') is not null as schema_prive,
  not exists (select from (${names(requiredRelations)}) x(name) where to_regclass(name) is null)
    as relations_requises,
  not exists (select from (${names(requiredFunctions)}) x(name) where to_regprocedure(name) is null)
    as fonctions_requises,
  not exists (select from (${values(requiredColumns)}) x(relation, column_name) where not exists (
    select from pg_attribute where attrelid = to_regclass(x.relation) and attname = x.column_name
      and attnum > 0 and not attisdropped
  )) as colonnes_requises,
  not exists (select from (${names([checkpoint, ...indexes.map(([index]) => index)])}) x(name)
    where to_regclass(name) is not null) as tables_et_index_r10_absents,
  not exists (select from (${names(functions.map(([fn]) => fn))}) x(name)
    where to_regprocedure(name) is not null) as fonctions_r10_absentes,
  not exists (select from (${values(triggers)}) x(name, relation, fn)
    join pg_trigger t on t.tgrelid = to_regclass(x.relation) and t.tgname = x.name)
    as declencheurs_r10_absents;`;

const post = `select
  coalesce((select relrowsecurity from pg_class where oid = '${checkpoint}'::regclass), false) as certificat_rls,
  not exists (select from pg_roles r where r.rolname in ('anon','authenticated','service_role') and (
    has_table_privilege(r.oid, '${checkpoint}', 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER')
    or has_any_column_privilege(r.oid, '${checkpoint}', 'SELECT,INSERT,UPDATE,REFERENCES')
  )) as certificat_prive,
  not exists (select from (${values(functions.map(([fn, rpc, path, definer]) => [fn, rpc, path, definer ?? rpc]))}) x(fn, rpc, path, definer)
    left join pg_proc p on p.oid = to_regprocedure(x.fn)
    where p.oid is null or p.prosecdef is distinct from x.definer
      or not coalesce(p.proconfig @> array['search_path=' || x.path], false)
      or exists (select from unnest(p.proconfig) as cfg where cfg like 'okado.%')
      or has_function_privilege('anon', p.oid, 'EXECUTE')
      or has_function_privilege('authenticated', p.oid, 'EXECUTE')
      or has_function_privilege('service_role', p.oid, 'EXECUTE') is distinct from x.rpc
  ) as fonctions_et_droits_conformes,
  not exists (select from (${values(indexes)}) x(index_name, relation)
    where not exists (select from pg_index i where i.indexrelid = to_regclass(x.index_name)
      and i.indrelid = to_regclass(x.relation) and i.indisvalid and i.indisready)
  ) as index_valides,
  not exists (select from (${values(triggers)}) x(name, relation, fn)
    where not exists (select from pg_trigger t where t.tgrelid = to_regclass(x.relation)
      and t.tgname = x.name and t.tgfoid = to_regprocedure(x.fn) and t.tgenabled = 'O')
  ) as declencheurs_actifs,
  not exists (select from ${checkpoint}
    where verified_at is not null or observed_from is not null or closed_through is not null or delta_open)
    as aucune_certification_lancee;`;

const settings = `set local search_path = pg_catalog, public;
set local lock_timeout = '4s';
set local statement_timeout = '1min';
do $r10_install_lock$
begin
  if not pg_try_advisory_xact_lock(1176, 0) then
    raise exception 'Une opération SQL Accueil R10 est déjà en cours';
  end if;
end $r10_install_lock$;`;

function guard(query, operation) {
  return `do $r10_install_guard$
declare failures text;
begin
  select string_agg(result.key, ', ' order by result.key) into failures
  from (
${query.replace(/;$/, "").split("\n").map(line => "    " + line).join("\n")}
  ) as checks
  cross join lateral jsonb_each(to_jsonb(checks)) as result
  where result.value is distinct from 'true'::jsonb;
  if failures is not null then
    raise exception '${operation} Accueil R10 refusé : %', failures;
  end if;
end $r10_install_guard$;`;
}

const rollbackGuard = `lock table ${checkpoint} in access exclusive mode;
${guard(post, "Retour")}
do $r10_rollback_guard$
begin
  if exists (select from ${checkpoint} where revision <> 0) then
    raise exception 'Retour Accueil R10 refusé : le certificat a déjà changé';
  end if;
end $r10_rollback_guard$;`;
const header = "-- Généré par node scripts/build-r10-home-install-sql.mjs. Copier le fichier entier.\n";
const files = [
  ["01-precontrole.sql", pre],
  ["02-installation.sql", [
    "begin;", settings, guard(pre, "Installation"),
    ...[reader, certificate, loyalty].map((sql, index) => `-- ${releases[index]}.sql\n${sql}`),
    guard(post, "Installation"), "commit;",
  ].join("\n\n")],
  ["03-postcontrole.sql", post],
  ["04-retour.sql", [
    "-- À utiliser avant activation, après autorisation. Après usage, suspendre via les flags.",
    "begin;", settings, rollbackGuard,
    "drop function public.loyalty_home_indicators_r10(text,text,text,uuid);",
    certificateRollback, readerRollback, guard(pre, "Retour"), "commit;",
  ].join("\n\n")],
];

const check = process.argv[2] === "--check";
if (!check) await mkdir(output, { recursive: true });
for (const [file, contents] of files) {
  const path = new URL(file, output);
  const expected = header + contents + "\n";
  if (check) {
    if ((await readFile(path, "utf8")).replace(/\r\n/g, "\n") !== expected) {
      throw new Error(`${file} : régénérer les scripts de livraison Accueil R10.`);
    }
  } else {
    await writeFile(path, expected);
  }
}
