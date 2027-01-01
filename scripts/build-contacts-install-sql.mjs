import { createHash } from 'node:crypto';
import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';

const root = new URL('../supabase/', import.meta.url);
const out = new URL('install/contacts-1098-1100/', root);
const versions = [
  '20261229190000', '20261229210000', '20261229220000', '20261229230000',
  '20261229240000', '20261229250000', '20261229260000', '20261229270000',
  '20261229280000', '20261229290000', '20261230010000', '20261230110000',
  '20261230111000', '20261231120000', '20261231121000',
];
const candidateOut = new URL('install/contacts-pilot-1091/', root);
const candidateNames = [
  '20261231230000_contacts_history_pilot_1091.sql',
  '20270101010000_crm_pregame_provenance_1091.sql',
  '20270101020000_crm_game_email_choice_1091.sql',
  '20270101030000_contacts_pilot_queue_1091.sql',
];
const files = await readdir(new URL('migrations/', root));
const sql = (path) => readFile(new URL(path, root), 'utf8').then(text => text.replaceAll('\r\n', '\n'));
const migrations = await Promise.all(versions.map(async version => {
  const names = files.filter(name => name.startsWith(version + '_'));
  if (names.length !== 1) throw new Error('Expected exactly one migration for ' + version);
  const [name] = names;
  return { name, update:await sql('migrations/' + name), rollback:await sql('rollback/' + name) };
}));
const b2 = migrations.slice(0, -2);
const recovery = migrations.slice(-2);
const quote = value => "'" + value.replaceAll("'", "''") + "'";
const md5 = value => createHash('md5').update(value, 'utf8').digest('hex');

function catalogue(entries) {
  const result = { functions:new Map(), tables:new Set(), indexes:new Set(), sequences:new Set(), triggers:new Map() };
  const exposed = new Set();
  for (const {update} of entries) {
    for (const part of update.matchAll(/^grant execute on function\s+([\s\S]*?)\s+to service_role;/gmi)) {
      for (const signature of part[1].matchAll(/\b(\w+\.\w+)\s*\(/g)) exposed.add(signature[1]);
    }
    for (const match of update.matchAll(/^create (?:or replace )?function (\w+\.\w+)\s*\(([^)]*)\)([\s\S]*?)\bas\s+(\$\w*\$)([\s\S]*?)\4;/gmi)) {
      const [, name, params, attributes, , body] = match;
      const volatility = /\bimmutable\b/i.test(attributes) ? 'i' : /\bstable\b/i.test(attributes) ? 's' : 'v';
      const security = /\bsecurity definer\b/i.test(attributes);
      const searchPath = attributes.match(/\bset search_path\s*=\s*(pg_catalog(?:\s*,\s*public)?)/i)?.[1].replace(/\s/g,'') ?? null;
      result.functions.set(name, {name, args:params.trim() ? params.split(',').length : 0, volatility, security, searchPath, digest:md5(body)});
    }
    for (const match of update.matchAll(/^create table (\w+\.\w+)\s*\(/gmi)) result.tables.add(match[1]);
    for (const match of update.matchAll(/^create sequence (\w+\.\w+)/gmi)) result.sequences.add(match[1]);
    for (const match of update.matchAll(/^create (?:unique )?index (\w+) on (\w+)\.(\w+)/gmi)) result.indexes.add(match[2] + '.' + match[1]);
    if (/^create index on crm_source_recovery\.erasure \(operation_id\) where not observed;/mi.test(update)) {
      result.indexes.add('crm_source_recovery.erasure_operation_id_idx');
    }
    for (const match of update.matchAll(/^create (?:constraint )?trigger (\w+) (before|after) ([\s\S]*?) on (\w+\.\w+)([\s\S]*?)execute function (\w+\.\w+)\(\);/gmi)) {
      const [,name,when,events,table,options,routine] = match;
      const type = (/\brow\b/i.test(options) ? 1 : 0) + (when==='before' ? 2 : 0) +
        Object.entries({insert:4,delete:8,update:16,truncate:32}).reduce((sum,[event, bit])=>sum+ (new RegExp('\\b'+event+'\\b','i').test(events)?bit:0),0);
      result.triggers.set(table + '.' + name, {table,name,routine,type,deferred:/initially deferred/i.test(options)});
    }
  }
  for(const name of exposed) {
    if (!result.functions.has(name)) throw new Error('Unparsed function grant: ' + name);
    result.functions.get(name).service=true;
  }
  return result;
}

const requiredRelations = [
  'archived_campaign_events','archived_leads','campaign_events','campaign_participations','campaigns',
  'crm_consent_events','crm_consent_preferences','crm_contact_points','crm_contacts','crm_erasure_journal',
  'crm_history_links_1038','customer_scope_locations','customer_scopes','leads','loyalty_cycles_1051',
  'loyalty_identities','loyalty_identity_contacts_1058','loyalty_identity_restrictions_1066',
  'loyalty_pilot_authorizations_1066','loyalty_program_sites_1051','loyalty_programs_1051',
  'loyalty_reward_redemptions_1062','loyalty_rewards_1051','loyalty_stamps_1051',
  'merchant_membership_locations','merchant_team_auth_links','merchant_workspace_memberships','merchants','prizes',
  'reward_email_deliveries','reward_email_events',
];
const requiredRoutines = [
  'list_crm_contacts_1044(text,text,text,uuid,text,text,text,integer,integer,boolean,uuid)',
  'loyalty_checkout_access_1062(text,text,text,uuid)',
  'loyalty_pilot_site_allowed_1066(text,uuid,text,boolean)',
  'loyalty_identity_restricted_1066(text,uuid,uuid)',
  'mutate_merchant_lead_prize_1121(text,text,text,text,boolean)',
];
const inheritedColumns = {
  leads:'id campaign_id created_at first_name email phone marketing_consent consent_timestamp prize_id status action_confirmed redemption_code reward_available_at reward_expires_at redeemed_at purchase_verified contact_pending',
  archived_leads:'id campaign_id merchant_id original_created_at first_name email phone marketing_consent consent_timestamp prize_id status action_confirmed redemption_code reward_available_at reward_expires_at redeemed_at purchase_verified',
  campaign_events:'campaign_id lead_id event_type metadata created_at',
  archived_campaign_events:'campaign_id event_type',
  crm_contacts:'id workspace_id scope_id source created_at',
  crm_contact_points:'id workspace_id scope_id contact_id kind value',
  loyalty_program_sites_1051:'workspace_id scope_id program_id location_id selected active',
};
const field = (relation, column) => 'select 1 from pg_attribute where attrelid=to_regclass(' + quote('public.'+relation) +
  ') and attname='+quote(column)+' and attnum>0 and not attisdropped';
const extraManual = ['manual_first_name','manual_last_name','manual_revision'];
const crmKind = expression => "exists(select 1 from pg_constraint where conrelid=to_regclass('public.crm_contact_points') " +
  "and conname='crm_contact_points_kind_check' and contype='c' and convalidated and pg_get_expr(conbin,conrelid)="+quote(expression)+")";
const baseKind = crmKind("(kind = 'email'::text)");
const extendedKind = crmKind("(kind = ANY (ARRAY['email'::text, 'retired_email'::text]))");
const roles = ['anon','authenticated','service_role'];
const noAccess = (view, privilege, roleList=roles) => roleList.map(role=> 'not has_'+view+'_privilege('+quote(role)+', c.oid, '+quote(privilege)+')').join(' and ');
const triggerName = trigger => trigger.table+'.'+trigger.name;
const tableAccess = 'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER';
const snapshot = (entries) => {
  const c = catalogue(entries);
  const checks = [];
  for (const f of c.functions.values()) {
    const [schema,name] = f.name.split('.');
    const condition = 'n.nspname='+quote(schema)+' and p.proname='+quote(name);
    checks.push([f.name,'(select count(*)=1 and bool_and(p.pronargs='+f.args+
      ' and md5(replace(p.prosrc, chr(13), \'\'))='+quote(f.digest)+
      ' and p.provolatile='+quote(f.volatility)+' and p.prosecdef='+Boolean(f.security)+
      (f.searchPath ? " and exists(select from unnest(p.proconfig) cfg where replace(cfg,' ','')="+quote('search_path='+f.searchPath)+")" :
        " and not exists(select from unnest(p.proconfig) cfg where cfg like 'search_path=%')") +
      " and has_function_privilege('service_role', p.oid, 'execute')="+Boolean(f.service)+
      " and not has_function_privilege('anon', p.oid, 'execute') and not has_function_privilege('authenticated', p.oid, 'execute'))" +
      ' from pg_proc p join pg_namespace n on n.oid=p.pronamespace where '+condition+')']);
  }
  for (const name of c.tables) {
    checks.push([name,'exists(select 1 from pg_class c where c.oid=to_regclass('+quote(name)+
      ") and c.relkind='r' and c.relrowsecurity and "+noAccess('table',tableAccess)+')']);
  }
  for (const name of c.sequences) {
    checks.push([name,'exists(select 1 from pg_class c where c.oid=to_regclass('+quote(name)+
      ") and c.relkind='S' and "+noAccess('sequence','USAGE,SELECT,UPDATE')+')']);
  }
  for (const name of c.indexes) checks.push([name,'exists(select 1 from pg_index where indexrelid=to_regclass('+quote(name)+') and indisready and indisvalid)']);
  for (const t of c.triggers.values()) {
    checks.push([triggerName(t),'exists(select 1 from pg_trigger where tgrelid=to_regclass('+quote(t.table)+
      ') and tgname='+quote(t.name)+" and tgenabled='O' and not tgisinternal and tgtype="+t.type+
      ' and tginitdeferred='+t.deferred+' and tgfoid=to_regprocedure('+quote(t.routine+'()')+'))']);
  }
  return checks;
};

const absence = (entries, already=[]) => {
  const c=catalogue(entries), previous=catalogue(already);
  const checks = [];
  for (const name of c.functions.keys()) {
    if(previous.functions.has(name)) continue;
    const [schema,routine]=name.split('.');
    checks.push([name,'not exists(select 1 from pg_proc p join pg_namespace n on n.oid=p.pronamespace where n.nspname='+quote(schema)+' and p.proname='+quote(routine)+')']);
  }
  for (const name of [...c.tables,...c.indexes,...c.sequences]) checks.push([name,'to_regclass('+quote(name)+') is null']);
  for (const t of c.triggers.values()) {
    if (previous.triggers.has(triggerName(t))) continue;
    checks.push([triggerName(t),'not exists(select 1 from pg_trigger where tgrelid=to_regclass('+quote(t.table)+') and tgname='+quote(t.name)+')']);
  }
  return checks;
};

const prerequisites = [
  ...requiredRelations.map(name=>[name,'to_regclass('+quote('public.'+name)+') is not null']),
  ...requiredRoutines.map(signature=>[signature,'to_regprocedure('+quote('public.'+signature)+') is not null']),
  ...Object.entries(inheritedColumns).flatMap(([table,columns])=>columns.split(' ').map(column=>[table+'.'+column,'exists('+field(table,column)+')'])),
  ...['crm_contacts','crm_contact_points'].map(name=>[name+' RLS et 20261229200000',
    'exists(select 1 from pg_class c where c.oid=to_regclass('+quote('public.'+name)+
    ") and c.relrowsecurity and "+noAccess('table','TRUNCATE,REFERENCES,TRIGGER',['service_role'])+
    ' and '+noAccess('table',tableAccess,['anon','authenticated'])+')']),
];
const noC = [['schema crm_source_recovery',"to_regnamespace('crm_source_recovery') is null"],...absence(recovery,b2)];
const unavailable = [
  ...absence(b2), ...noC,
  ['crm_contact_points.kind avant B2',baseKind],
  ...extraManual.map(column=>['crm_contacts.'+column,'not exists('+field('crm_contacts',column)+')']),
];

const quiet = [
  ['crm_contact_points.kind après B2',extendedKind],
  ['capture inactive', '(select count(*)=1 and bool_and(singleton and not enabled) from public.contacts_projection_capture_1091)'],
  ...extraManual.map(column=>['crm_contacts.'+column,'exists('+field('crm_contacts',column)+')']),
  ...['bootstrap','pending','groups','sources','receipts','state','crm_pending'].map(name=>['projection '+name+' vide','not exists(select 1 from public.contacts_projection_'+name+'_1091)']),
  ['éditeur sans écriture', 'not exists(select 1 from public.contacts_manual_receipts_b2)'],
  ['champs éditeur vierges', 'not exists(select 1 from public.crm_contacts where manual_revision<>0 or manual_first_name is not null or manual_last_name is not null)'],
  ['aucune adresse retirée', "not exists(select 1 from public.crm_contact_points where kind='retired_email')"],
];
const inactiveC = [
  ['schema privé', "has_schema_privilege('service_role','crm_source_recovery','USAGE') and not has_schema_privilege('service_role','crm_source_recovery','CREATE') and not has_schema_privilege('anon','crm_source_recovery','USAGE,CREATE') and not has_schema_privilege('authenticated','crm_source_recovery','USAGE,CREATE')"],
  ['checkpoint désarmé et suspendu', '(select count(*)=1 and bool_and(singleton and not armed and suspended and revision=0) from crm_source_recovery.checkpoint)'],
  ...['coverage','operation','erasure'].map(name=>['journal '+name+' vide','not exists(select 1 from crm_source_recovery.'+name+')']),
  ['Résultats hérité autorisé', "public.crm_legacy_history_available_1098('absent', false, null) is true"],
  ['participations Contacts fermées', 'public.contacts_history_erasure_unverified_1091() is true'],
];

function checksSql(checks) {
  return checks.map(([label,condition])=>'  ('+quote(label)+', ('+condition+'))').join(',\n');
}
function guard(stage, checks) {
  return "do $contacts_install_guard$\ndeclare failures text;\nbegin\n  select string_agg(label, ', ' order by label) into failures\n  from (values\n"+checksSql(checks)+"\n  ) checked(label, ok) where ok is distinct from true;\n  if failures is not null then raise exception "+quote(stage+' — %')+", failures; end if;\nend\n$contacts_install_guard$;\n";
}

function bundle(entries, mode) {
  return entries.map(item => {
    const source=item[mode];
    // Only the explicit top-level transaction wrappers are replaced.
    const begin=[...source.matchAll(/^begin;[ \t]*$/gmi)], end=[...source.matchAll(/^commit;[ \t]*$/gmi)];
    if(begin.length!==1 || end.length!==1 || end[0].index<begin[0].index) throw new Error('Unexpected transaction in '+item.name);
    const digest=createHash('sha256').update(source).digest('hex');
    return '\n-- '+(mode==='update'?'supabase/migrations/':'supabase/rollback/')+item.name+
      '\n-- SHA-256 LF '+digest+'\n'+source.replace(/^begin;[ \t]*$/mi,'').replace(/^commit;[ \t]*$/mi,'').trim()+'\n';
  }).join('\n');
}

const b2Catalogue=snapshot(b2), fullCatalogue=snapshot(migrations);
const afterRecoveryRollback = snapshot([...b2, {update: recovery[1].rollback}]);
const rollbackB2Catalogue = b2Catalogue.map(([name, condition], index) => {
  const [restoredName, restoredCondition] = afterRecoveryRollback[index];
  if (name !== restoredName) throw new Error('Unexpected rollback catalogue order');
  return [name, condition===restoredCondition ? condition : '((' + condition + ') or (' + restoredCondition + '))'];
});
const begin="begin;\nset local search_path = pg_catalog, public;\nset local lock_timeout = '3s';\nset local statement_timeout = '4min';\n"+
  "do $contacts_install_lock$ begin\n  if not pg_try_advisory_xact_lock(1098, 1091) then raise exception 'Installation Contacts déjà en cours'; end if;\nend $contacts_install_lock$;\n";
const header='-- Généré par node scripts/build-contacts-install-sql.mjs. Copier le fichier entier.\n';
const roundTrip=guard('Précontrôle des prérequis', prerequisites);
const documents = new Map([
  ['01-contacts-b1-b2.sql', header+begin+roundTrip+guard('Catalogue inattendu avant Contacts B1 et B2', unavailable)+
    bundle(b2,'update')+guard('Postcontrôle Contacts B1 et B2', [...b2Catalogue,...quiet])+'commit;\n'],
  ['02-chantier-c.sql', header+begin+roundTrip+guard('Contacts B1 et B2 doivent être installés et inactifs', [...b2Catalogue,...quiet])+
    guard('Le chantier C doit être absent',noC)+bundle(recovery,'update')+guard('Postcontrôle chantier C', [...fullCatalogue,...quiet,...inactiveC])+'commit;\n'],
  ['03-postcontrole.sql', header+"-- Lecture seule. Toute valeur false, null ou erreur impose l’arrêt.\n"+
    "select controle, ok from (values\n"+checksSql([...prerequisites,...fullCatalogue,...quiet,...inactiveC])+
    "\n) checked(controle, ok) order by controle;\n"],
  ['04-retour-chantier-c.sql', header+begin+guard('Retour chantier C réservé à une livraison inactive', [...fullCatalogue,...quiet,...inactiveC])+
    bundle([...recovery].reverse(),'rollback')+guard('Vérification après retour chantier C', [...noC,...quiet,...afterRecoveryRollback])+'commit;\n'],
  ['05-retour-contacts-b1-b2.sql', header+begin+guard('Retour Contacts B1 et B2 réservé à une livraison inactive', [...noC,...quiet,...rollbackB2Catalogue])+
    bundle([...b2].reverse(),'rollback')+guard('Vérification après retour Contacts B1 et B2', unavailable)+'commit;\n'],
]);
const candidate = await Promise.all(candidateNames.map(async name => ({
  name, update:await sql('migrations/'+name), rollback:await sql('rollback/'+name),
})));
const readCheck = name => sql('../scripts/'+name).then(input=>input.trim().replace(/;$/, ''));
const pre = await readCheck('precheck-contacts-commercial-candidate-1091.sql');
const post = await readCheck('check-contacts-commercial-candidate-1091.sql');
const checkTable = (label, query) => [label,`not exists(select 1 from (\n${query}\n) checks where ok is distinct from true)`];
const candidatePre = [...fullCatalogue, ...absence(candidate,migrations), checkTable('Précontrôle du pilote',pre)];
const candidatePost = [...snapshot([...migrations, ...candidate]), checkTable('Catalogue et état du pilote',post)];
const candidateDocuments = new Map([
  ['01-precontrole.sql',header+'select controle,ok from (values\n'+checksSql(candidatePre)+
    '\n) checks(controle,ok) order by controle;\n'],
  ['02-installation.sql',header+begin+guard('Le pilote supplémentaire doit être absent',candidatePre)+
    bundle(candidate,'update')+guard('Le pilote doit rester inactif',candidatePost)+'commit;\n'],
  ['03-postcontrole.sql',header+'select controle,ok from (values\n'+checksSql(candidatePost)+
    '\n) checks(controle,ok) order by controle;\n'],
  ['04-retour.sql',header+begin+guard('Retour réservé à un pilote fermé',candidatePost)+
    bundle([...candidate].reverse(),'rollback')+guard('Retour au catalogue installé',candidatePre)+'commit;\n'],
]);
for (const [directory, bundleFiles] of [[out, documents], [candidateOut, candidateDocuments]]) {
  if (process.argv.includes('--check')) {
    for (const [file, contents] of bundleFiles) {
      if ((await readFile(new URL(file, directory),'utf8')).replaceAll('\r\n','\n')!==contents) throw new Error('SQL consolidé à régénérer : '+file);
    }
    console.log(bundleFiles.size+' scripts SQL consolidés vérifiés avec les migrations et rollbacks du dépôt.');
  } else {
    await mkdir(directory,{recursive:true});
    for (const [file, contents] of bundleFiles) await writeFile(new URL(file,directory),contents);
  }
}
