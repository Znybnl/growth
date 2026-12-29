// Development-only synthetic database. It has no connection string and can
// only create a fresh temporary directory. PGlite is single-connection and
// is not evidence of PostgreSQL server concurrency or production safety.
import { randomUUID } from 'node:crypto';
import { mkdtemp,readFile,rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename,dirname,join,resolve } from 'node:path';
import { PGlite } from '@electric-sql/pglite';

const file = path => readFile(new URL(`../../../${path}`,import.meta.url),'utf8');
const scope='00000000-0000-4000-8000-000000000001';
const args=query=>['user-a','wa','site-a',query.q,query.page,query.perPage,true,query.anchor??null,query.source??'all',query.marketing??'all',query.sort??'recent'];
const rpc='select public.contacts_history_list_1091($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) result';

export async function createSyntheticDemo1091() {
  if (process.env.NODE_ENV !== 'development') throw new Error('Synthetic development database only');
  const directory=await mkdtemp(join(tmpdir(),'okado-contacts-1091-synthetic-'));
  const db=new PGlite(directory);
  await db.exec(await file('apps/web-app/src/lib/fixtures/contacts-history-1091-synthetic.sql'));
  const metrics=await file('supabase/migrations/20261211120000_pre_game_contacts_and_visits_981.sql');
  const view=metrics.match(/create or replace view public\.campaign_participations[\s\S]*?grant select on public\.campaign_participations to service_role;/i)?.[0];
  const consent=await file('supabase/migrations/20261220180000_crm_consent_1033.sql');
  const consentView=consent.match(/create view public\.crm_consent_preferences[\s\S]*?grant select on public\.crm_consent_preferences to service_role;/i)?.[0];
  if (!view || !consentView) throw new Error('Synthetic fixture views missing');
  await db.exec(view);await db.exec(consentView);
  await db.exec(await file('supabase/migrations/20261229190000_contacts_history_read_1091.sql'));
  await db.query('insert into customer_scopes values ($1,$2,$3)',[scope,'wa','active']);
  await db.query('insert into customer_scope_locations values ($1,$2,$3,$4,null)',[scope,'wa','site-a','2020-01-01']);
  await db.exec("insert into leads(id,campaign_id,first_name,email,created_at,status) select 'demo-'||n,'game-a','Client fictif '||n,'client'||n||'@example.test','2026-04-01'::timestamptz,'lost' from generate_series(1,35) n");
  const anchors=new Map(),reverse=new Map();let search='';
  return {
    setSearch(value) { if(typeof value!=='string'||value.length>100||/[\u0000-\u001f\u007f]/u.test(value)) throw new Error('Invalid search');search=value; },
    getSearch() { return search; },
    opaque(id) { let value=reverse.get(id);if(!value){value=randomUUID();reverse.set(id,value);anchors.set(value,id);}return value; },
    anchor(id) { return anchors.get(id)??null; },
    async read(query) { const result=(await db.query(rpc,args(query))).rows[0].result;const {loyaltyIncomplete,...safe}=result;return {...safe,partial:result.crmIncomplete||result.historicalIncomplete||loyaltyIncomplete!==false,crmAvailable:!result.crmIncomplete}; },
    async add(email) {
      if(typeof email!=='string'||email.length>254||!/^[a-z0-9][a-z0-9._+\-]*@example\.test$/i.test(email)) throw new Error('Synthetic address required');
      const id=randomUUID(),point=randomUUID();
      await db.transaction(async tx=>{
        await tx.query('insert into crm_contacts(id,workspace_id,scope_id,source,created_at) values ($1,$2,$3,$4,now())',[id,'wa',scope,'manual']);
        await tx.query('insert into crm_contact_points(id,workspace_id,scope_id,contact_id,kind,value) values ($1,$2,$3,$4,$5,$6)',[point,'wa',scope,id,'email',email]);
      });
    },
    async close(){
      await db.close();
      const target=resolve(directory),temp=resolve(tmpdir());
      if(dirname(target)!==temp||!basename(target).startsWith('okado-contacts-1091-synthetic-')) throw new Error('Invalid synthetic cleanup target');
      await rm(target,{recursive:true,force:true});
    },
  };
}
