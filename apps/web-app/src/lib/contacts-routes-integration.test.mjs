import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { renderToStaticMarkup } from 'react-dom/server';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
import { PGlite } from '@electric-sql/pglite';
import { btree_gist } from '@electric-sql/pglite/contrib/btree_gist';
import { parseContactsQuery } from './contacts-query.mjs';
import { CONTACTS_EXPORT_MAX_ROWS, serializeContactsCsv } from './contacts-export.mjs';

const require = createRequire(import.meta.url);
function load(path, dependencies, env) {
  const mod = {exports:{}};
  const source = ts.transpileModule(readFileSync(new URL(path, import.meta.url), 'utf8'), {fileName:path,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText;
  vm.runInNewContext(source, {module:mod,exports:mod.exports,Request,Response,URL,URLSearchParams,console,process:{env},Error,TypeError,require:name => dependencies[name] ?? (name === '@/lib/contacts-pilot-server' ? load('./contacts-pilot-server.ts', {}, env) : name.startsWith('@/') || name === 'server-only' ? {} : require(name))});
  return mod.exports;
}
const migration = path => readFileSync(new URL(`../../../../supabase/migrations/${path}`, import.meta.url), 'utf8');

test('Contacts : le marchand peut corriger le nom et le serveur verrouille l’adresse', async () => {
  const ids = { request: '00000000-0000-4000-8000-000000000101', contact: '00000000-0000-4000-8000-000000000102', point: '00000000-0000-4000-8000-000000000103' };
  const env = { OKADO_CONTACTS_PROJECTED_READ_ENABLED: 'true' };
  const address = 'original@example.test';
  for (const pilot of [false, true]) {
    const route = load('../app/(merchant)/contacts/create/route.ts', {
      '@/lib/contacts-manual-b2': load('./contacts-manual-b2.ts', {}, env),
      '@/lib/contacts-pilot-server': { isContactsPilot: () => pilot, isContactsRollout: () => false },
      '@/lib/customer-scope-server': { resolveContactsContext: async () => ({userId:'user-a',workspaceId:'wa',locationId:'site-a',scopeId:'scope-a'}) },
      '@/lib/contacts-private-state-server': {
        readContactsAnchor: async () => `crm:${ids.contact}:${ids.point}`,
        makeContactsAnchors: async () => ['fiche-opaque'],
      },
      '@/lib/supabase': { getSupabaseAdmin: () => ({ rpc: async (name, params) => {
        assert.equal(name, pilot ? 'contacts_pilot_1098' : 'contacts_manual_save_b2');
        if (pilot) assert.equal(params.p_operation, 'save');
        const args = pilot ? params.p_args : params;
        assert.equal(args.p_confirm_split, false);
        assert.equal(args.p_contact, ids.contact);
        assert.equal(args.p_point, ids.point);
        assert.equal(args.p_first_name, 'Jeanne');
        const data = args.p_email === address ? { code:'saved',contact:ids.contact,point:ids.point } : { code:'split' };
        return { data, error:null };
      } }) },
    }, env);
    async function update(email, extras) {
      const body = new URLSearchParams({email,firstName:'Jeanne',requestId:ids.request,target:'fiche-opaque',revision:'1',...extras}).toString();
      const request = new Request('https://app.example.test/contacts/create', {
        method:'POST', body, headers:{origin:'https://app.example.test',accept:'application/json','content-type':'application/x-www-form-urlencoded','content-length':String(body.length)},
      });
      return route.POST(request);
    }
    const blocked = await update('another@example.test', {confirmSplit:'yes'});
    assert.equal(blocked.status, 409);
    assert.deepEqual(await blocked.json(), {code:'split'});
    const saved = await update(address);
    assert.equal(saved.status, 200);
  }
});

test('premier ajout standard : confirmation préremplie, identité liée et écriture bornée au site', async () => {
  const requestId = '00000000-0000-4000-8000-000000000101';
  const viewer = {session:{user:{id:'user-a'},workspace:{id:'wa'},activeLocationId:'site-a',merchant:{companyName:'Maison Démo'}}};
  let allowed = true;
  let existing = false;
  const calls = [];
  const deps = {
    'next/server': { after: () => assert.fail('La lecture directe ne réveille pas de projection') },
    '@/lib/auth': { getAuthenticatedMerchantRequest: async () => viewer },
    '@/lib/customer-scope-server': {
      canStartStandardContact: async () => allowed,
      getContactsAccess: async () => existing ? {contacts_manage:{}} : null,
    },
    '@/lib/contacts-pilot-server': { isContactsPilot: () => false, isContactsRollout: () => true },
    '@/components/ui/button': {Button: 'button'},
    '@/components/ui/workspace': {PageHeader: 'header', SectionCard: 'section'},
    '@/lib/contacts-private-state-server': { makeContactsAnchors: async () => ['fiche-opaque'] },
    '@/lib/supabase': { getSupabaseAdmin: () => ({rpc: async (name,args) => {
      calls.push({name,args});
      return {data:args.p_controller ? {code:'saved',contact:'contact',point:'point'} : {code:'controller_required'}};
    }}) },
  };
  const page = load('../app/(merchant)/contacts/new/page.tsx',deps,{}).default;
  const html = renderToStaticMarkup(await page({searchParams:Promise.resolve({})}));
  assert.match(html,/value="Maison Démo"/);
  assert.match(html,/name="confirmed" value="yes"/);
  existing = true;
  assert.doesNotMatch(renderToStaticMarkup(await page({searchParams:Promise.resolve({})})),/name="controller"/);
  const route=load('../app/(merchant)/contacts/create/route.ts',deps,{});
  function submit(fields, origin='https://app.example.test') {
    const body = new URLSearchParams({email:'contact@example.test',requestId,controller:'Société Démo',firstName:'Ada',lastName:'Démo',...fields});
    return route.POST(new Request('https://app.example.test/contacts/create',{
      method:'POST',body,headers:{origin,'content-length':String(body.toString().length)},
    }));
  }
  assert.equal((await submit({confirmed:'yes'},'https://other.example.test')).status,403);
  allowed = false;
  assert.equal((await submit({confirmed:'yes'})).status,404);
  assert.equal(calls.length,0);
  allowed = true;
  assert.match((await submit({})).headers.get('location'),/error=confirmation$/);
  assert.equal(calls[0].args.p_controller,null);
  assert.match((await submit({confirmed:'yes'})).headers.get('location'),/contacts\/fiche-opaque\?saved=1$/);
  assert.deepEqual({...calls[1].args},{p_user:'user-a',p_workspace:'wa',p_location:'site-a',p_request:requestId,
    p_email:'contact@example.test',p_controller:'Société Démo',p_first_name:'Ada',p_last_name:'Démo'});
});

test('export CRM : origine Fidélité non révélée avant preuve de droits',async()=>{
  const repo={listContacts:async()=>({total:1,rows:[{email:'fiction@example.test',source:'loyalty',marketing:'unknown',createdAt:'2026-01-01'}]})};
  const route=load('../app/(merchant)/contacts/export/route.ts',{'@/lib/contacts-query.mjs':{parseContactsQuery},'@/lib/contacts-export.mjs':{CONTACTS_EXPORT_MAX_ROWS,serializeContactsCsv},'@/lib/contacts-repository':repo},{});
  const response=await route.GET(new Request('https://app.example.test/contacts/export'));
  assert.equal(response.status,503);assert.ok(!(await response.text()).includes('loyalty'));
  assert.equal((await route.GET(new Request('https://app.example.test/contacts/export?source=loyalty'))).status,404);
  assert.equal((await route.GET(new Request('https://app.example.test/contacts/export?q=fictif%40example.test'))).status,400);
});

test('real Contacts handlers and SQL with simulated verified Auth, scope changes and roles', async () => {
  const db = new PGlite({extensions:{btree_gist}});
  try {
    await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
      create table merchant_workspaces(id text primary key);
      create table merchants(id text primary key,workspace_id text not null references merchant_workspaces(id),location_status text default 'active');
      create table merchant_workspace_memberships(id text primary key,workspace_id text,merchant_user_id text,role text,status text);
      create table merchant_membership_locations(membership_id text,merchant_id text);
      insert into merchant_workspaces values ('wa'),('wb'); insert into merchants values ('site-a','wa','active'),('site-b','wb','active');
      insert into merchant_workspace_memberships values ('member-a','wa','user-a','owner','active');
      insert into merchant_membership_locations values ('member-a','site-a');`);
    for (const f of ['20261219170000_customer_scope_foundation_1022.sql','20261220170000_crm_contacts_1033.sql','20261220180000_crm_consent_1033.sql','20261221000000_contacts_list_1044.sql']) await db.exec(migration(f));
    const [{id:scope}] = (await db.query("insert into customer_scopes(workspace_id,display_name,legal_controller_label,status,verified_config_at) values ('wa','A','A','active',now()) returning id")).rows;
    await db.query("insert into customer_scope_locations(workspace_id,scope_id,location_id,valid_from) values ('wa',$1,'site-a',now()-interval '1 day')", [scope]);
    const state = {role:'owner',status:'active',verified:true,teamLinked:false,workspace:'wa',location:'site-a'};
    const env = {OKADO_CRM_UI_ENABLED:'true'};
    let dbCalls = 0;
    function from(table) {
      dbCalls++;
      const filters = {}; let columns = '';
      const result = () => {
        let selected = [];
        if (table === 'merchant_workspace_memberships') {
          assert.match(columns,/member_count:merchant_membership_locations\(count\)/);
          if (filters.workspace_id === 'wa' && filters.merchant_user_id === 'user-a') {
            selected = [{workspace_id:'wa',merchant_user_id:'user-a',role:state.role,status:state.status,
              members:[{merchant_id:'site-a'}],member_count:[{count:state.memberCount ?? 1}]}];
          }
        } else if (table === 'merchants') {
          if (filters.id === 'site-a' && filters.workspace_id === 'wa') {
            selected = [{id:'site-a',workspace_id:'wa',location_status:'active'}];
          }
        } else {
          assert.equal(table,'customer_scope_locations');
          assert.match(columns,/site_count:customer_scope_locations!customer_scope_locations_scope_fk_1022\(count\)/);
          if (filters.workspace_id === 'wa' && filters.location_id === 'site-a') {
            const sites = [{location_id:'site-a'}, ...(state.historicalSite ? [{location_id:'former-site'}] : [])];
            selected = [{scope_id:scope,scope:{id:scope,workspace_id:'wa',status:'active',
              sites,site_count:[{count:state.scopeCount ?? sites.length}]}}];
          }
        }
        return {data:selected,error:null};
      };
      const builder = {select(value){columns=value;return this;},eq(key,value){filters[key]=value;return this;},lte(){return this;},or(){return this;},limit(){return this;},overrideTypes(){return this;},maybeSingle(){const r=result();return Promise.resolve({...r,data:r.data[0] ?? null});},then(ok,fail){return Promise.resolve(result()).then(ok,fail);}};
      return builder;
    }
    const admin = {from,async rpc(name,p){
      dbCalls++;
      const args = name === 'create_crm_contact_1044' ? [p.p_user,p.p_workspace,p.p_location,p.p_scope,p.p_email] : [p.p_user,p.p_workspace,p.p_location,p.p_scope,p.p_query,p.p_source,p.p_marketing,p.p_page,p.p_limit,p.p_manage,p.p_contact];
      const result = await db.query(`select ${name}(${args.map((_,i)=>`$${i+1}`).join(',')}) result`,args);
      return {data:result.rows[0].result,error:null};
    }};
    const policy = load('./customer-scope-policy.ts',{},env);
    const scopePolicy = load('./customer-scope-context.ts',{'@/lib/customer-scope-policy':policy},env);
    const auth = {getAuthenticatedSession:async()=>({workspace:{id:state.workspace},activeLocationId:state.location,user:{id:'user-a'}}),
      getAuthenticatedMerchantRequest:async()=>({session:await auth.getAuthenticatedSession(),user:{app_metadata:{merchant_user_id:state.verified?'user-a':'other'}}})};
    const scopeEvidence = load('./customer-scope-evidence-server.ts',{'@/lib/auth':auth,'@/lib/customer-scope-context':scopePolicy,'@/lib/supabase':{getSupabaseAdmin:()=>admin},'@/lib/team-identity-server':{getVerifiedTeamMerchantUserId:async()=>state.teamLinked?'user-a':null},'@/lib/supabase-server':{createAppRouterSupabaseServerClient:async()=>({auth:{getUser:async()=>({error:null,data:{user:{app_metadata:state.verified?{merchant_user_id:'user-a'}:state.teamLinked?{}:{merchant_user_id:'other'}}}})}})}},env);
    const scopeServer = load('./customer-scope-server.ts',{'@/lib/auth':auth,'@/lib/customer-scope-context':scopePolicy,'@/lib/customer-scope-evidence-server':scopeEvidence},env);
    const loyalty = load('./loyalty-scope-server.ts',{'@/lib/customer-scope-policy':policy,'@/lib/customer-scope-evidence-server':scopeEvidence,'@/lib/supabase':{getSupabaseAdmin:()=>({rpc:async name=>{dbCalls++;assert.equal(name,'loyalty_pilot_site_allowed_1066');return {data:true,error:null};}})}},env);
    env.OKADO_LOYALTY_ENABLED='true';
    const verified=await auth.getAuthenticatedMerchantRequest();
    const beforeSharedProof=dbCalls;
    const proof=scopeEvidence.readCustomerScopeEvidence(verified);
    const [crmAccess, loyaltyAccess]=await Promise.all([scopeServer.getContactsAccess(verified,proof),loyalty.resolveLoyaltyContext('loyalty_card_read',verified,proof)]);
    assert.equal(crmAccess.contacts_read.scopeId,loyaltyAccess.scopeId);
    assert.equal(dbCalls-beforeSharedProof,4,'three shared reads plus one Loyalty pilot check');
    const otherSite={...verified,session:{...verified.session,activeLocationId:'site-b'}};
    assert.equal(await scopeServer.getContactsAccess(otherSite,proof),null);
    assert.equal(await loyalty.resolveLoyaltyContext('loyalty_card_read',otherSite,proof),null);
    for (const [key,value] of [['scopeCount',2],['memberCount',2],['historicalSite',true]]) {
      state[key]=value;
      const incomplete=scopeEvidence.readCustomerScopeEvidence(verified);
      assert.equal((await scopeServer.getContactsAccess(verified,incomplete)).contacts_read,null);
      assert.equal(await loyalty.resolveLoyaltyContext('loyalty_card_read',verified,incomplete),null);
      delete state[key];
    }
    state.status='suspended';
    const revoked=scopeEvidence.readCustomerScopeEvidence(verified);
    assert.equal((await scopeServer.getContactsAccess(verified,revoked)).contacts_read,null);
    assert.equal(await loyalty.resolveLoyaltyContext('loyalty_card_read',verified,revoked),null);
    state.status='active';
    delete env.OKADO_LOYALTY_ENABLED;
    const repo = load('./contacts-repository.ts',{'@/lib/customer-scope-server':scopeServer,'@/lib/supabase':{getSupabaseAdmin:()=>admin}},env);
    const wakeCallbacks=[],woken=[];
    const create = load('../app/(merchant)/contacts/create/route.ts',{
      '@/lib/customer-scope-server':scopeServer,'@/lib/supabase':{getSupabaseAdmin:()=>admin},
      'next/server':{after:callback=>wakeCallbacks.push(callback)},
      '@/lib/contacts-manual-b2':load('./contacts-manual-b2.ts',{},env),
      '@/lib/contacts-projection-wake-server':{wakeContactsProjection:async id=>woken.push(id)},
    },env);
    const exportRoute = load('../app/(merchant)/contacts/export/route.ts',{'@/lib/contacts-query.mjs':{parseContactsQuery},'@/lib/contacts-export.mjs':{CONTACTS_EXPORT_MAX_ROWS,serializeContactsCsv},'@/lib/contacts-repository':repo},env);
    const q={q:'',source:'all',marketing:'all',page:1,perPage:25};
    const post = (origin='https://app.example.test') => new Request('https://app.example.test/contacts/create',{method:'POST',headers:{origin,'content-type':'application/x-www-form-urlencoded','content-length':'26'},body:'email=alice%40example.test'});
    assert.equal((await create.POST(post('https://other.example.test'))).status,403);
    env.OKADO_CONTACTS_PROJECTION_WAKE_ENABLED='true';
    const added = await create.POST(post());
    assert.equal(added.status,303);
    assert.deepEqual(woken,[]);
    assert.equal(wakeCallbacks.length,1);
    await wakeCallbacks[0]();
    assert.deepEqual(woken,['site-a']);
    delete env.OKADO_CONTACTS_PROJECTION_WAKE_ENABLED;
    const id = new URL(added.headers.get('location')).pathname.split('/').at(-1);
    assert.equal((await repo.listContacts({...q,q:'alice'})).total,1);
    assert.equal((await repo.listContacts(q,{contactId:id})).rows[0].marketing,'unknown');
    const csv = await exportRoute.GET(new Request('https://app.example.test/contacts/export'));
    assert.equal(csv.status,200); assert.match(await csv.text(),/alice@example\.test/);
    assert.equal((await exportRoute.GET(new Request('https://app.example.test/contacts/export?source=loyalty'))).status,404);
    state.role='manager'; await db.exec("update merchant_workspace_memberships set role='manager'");
    assert.equal((await repo.listContacts(q)).total,1);
    assert.equal((await create.POST(post())).status,404);
    assert.equal((await exportRoute.GET(new Request('https://app.example.test/contacts/export'))).status,404);
    state.location='site-b'; assert.equal(await repo.listContacts(q),null); state.location='site-a';
    state.verified=false; assert.equal(await repo.listContacts(q),null); state.verified=true;
    state.verified=false; state.teamLinked=true; env.OKADO_TEAMS_ENABLED='true';
    assert.equal((await repo.listContacts(q)).total,1);
    delete env.OKADO_TEAMS_ENABLED; assert.equal(await repo.listContacts(q),null);
    state.verified=true; state.teamLinked=false;
    state.role='analyst'; assert.equal(await repo.listContacts(q),null);
    state.role='owner'; state.status='suspended'; assert.equal(await repo.listContacts(q),null);
    state.status='active';

    env.OKADO_CRM_UI_ENABLED='pilot';
    env.OKADO_CONTACTS_PROJECTED_READ_ENABLED='true';
    assert.equal(await repo.listContacts(q),null);
    env.OKADO_CONTACTS_PILOT_LOCATION_ID='site-a';
    assert.ok(await scopeServer.resolveContactsContext('contacts_read'));
    assert.equal((await create.POST(post())).status,404,'the older create form is not a pilot path');
    assert.equal((await exportRoute.GET(new Request('https://app.example.test/contacts/export'))).status,404);
    for (const [location,workspace] of [['site-b','wb'],['site-b','wa'],['site-a','wb']]) {
      Object.assign(state,{location,workspace});
      const before = dbCalls;
      assert.equal((await create.POST(post())).status,404);
      assert.equal((await exportRoute.GET(new Request('https://app.example.test/contacts/export'))).status,404);
      assert.equal(await repo.listContacts(q),null);
      if (location==='site-b') assert.equal(dbCalls,before,'other sites never reach the CRM database');
    }
    Object.assign(state,{location:'site-a',workspace:'wa'});

    // Exercise the real page/handler entry points with an otherwise valid,
    // authenticated fixture. A disabled CRM must not even consult the DB.
    const navigation = {notFound:()=>{throw new Error('NOT_FOUND');}};
    const historyServer = load('./contacts-history-server.ts',{'@/lib/auth':auth,
      '@/lib/contacts-recovery-rpc':{createContactsRecoveryRpc:async()=>admin.rpc.bind(admin)}},env);
    const pageDeps = {'next/navigation':navigation,'@/lib/auth':auth,'@/lib/contacts-query.mjs':{parseContactsQuery},'@/lib/contacts-repository':repo,'@/lib/customer-scope-server':scopeServer,'@/lib/contacts-history-server':historyServer,'@/lib/contacts-private-state-server':{readContactsSearch:async()=>'',makeContactsAnchors:async values=>values,readContactsAnchor:async()=>null},
      '@/lib/server-performance':{measureServerStage:(_stage,work)=>work()}};
    const listPage = load('../app/(merchant)/contacts/page.tsx',pageDeps,env);
    const detailPage = load('../app/(merchant)/contacts/[id]/page.tsx',pageDeps,env);
    const newPage = load('../app/(merchant)/contacts/new/page.tsx',pageDeps,env);
    const layout = load('../app/(merchant)/layout.tsx',{
      'next/navigation':navigation,
      '@/lib/auth':{...auth,requireAuthenticatedSession:async()=>({user:{id:'user-a',email:'merchant@example.test'},merchant:{id:'site-a',onboardingCompleted:true},workspace:{id:state.workspace},activeLocationId:state.location,switchableLocations:[]})},
      '@/lib/customer-scope-server':scopeServer,
      '@/lib/loyalty-scope-server':{resolveLoyaltyContext:async()=>null},
      '@/lib/merchant-alerts-repository':{getMerchantOperationalAlerts:async()=>null},
      '@/lib/admin':{isSaasAdminEmail:()=>false},
      '@/components/merchant/merchant-shell':{MerchantShell:()=>null},
      '@/components/merchant/beta-replay-boundary':{BetaReplayBoundary:()=>null},
    },env);
    assert.equal((await layout.default({children:null})).props.contactsVisible,true);
    state.location='site-b';
    assert.equal((await layout.default({children:null})).props.contactsVisible,false);
    await assert.rejects(()=>listPage.default({searchParams:Promise.resolve({})}),/NOT_FOUND/);
    await assert.rejects(()=>detailPage.default({params:Promise.resolve({id:'p1_previous'}),searchParams:Promise.resolve({})}),/NOT_FOUND/);
    await assert.rejects(()=>newPage.default({searchParams:Promise.resolve({})}),/NOT_FOUND/);
    state.location='site-a';
    for (const disabled of [undefined,'false','TRUE','1']) {
      if (disabled === undefined) delete env.OKADO_CRM_UI_ENABLED; else env.OKADO_CRM_UI_ENABLED=disabled;
      env.OKADO_CRM_IMPORT_ENABLED='true';
      const before = dbCalls;
      assert.equal(await scopeServer.resolveContactsContext('contacts_read'),null);
      assert.equal(await scopeServer.resolveContactsContext('contacts_manage'),null);
      assert.equal(await repo.listContacts(q),null);
      await assert.rejects(()=>listPage.default({searchParams:Promise.resolve({})}),/NOT_FOUND/);
      await assert.rejects(()=>detailPage.default({params:Promise.resolve({id})}),/NOT_FOUND/);
      await assert.rejects(()=>newPage.default({searchParams:Promise.resolve({})}),/NOT_FOUND/);
      assert.equal((await create.POST(post())).status,404);
      assert.equal((await exportRoute.GET(new Request('https://app.example.test/contacts/export'))).status,404);
      const shell = await layout.default({children:null});
      assert.equal(shell.props.contactsVisible,false);
      assert.equal(dbCalls,before,'disabled CRM must not read or write the database');
    }
  } finally { await db.close(); }
});
