import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';
const require=createRequire(import.meta.url);
function loadContactsMode(env) {
  const mod={exports:{}};
  const source=ts.transpileModule(readFileSync(new URL('./contacts-pilot-server.ts',import.meta.url),'utf8'),
    {compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  vm.runInNewContext(source,{module:mod,exports:mod.exports,process:{env},require:()=>({})});
  return mod.exports;
}
test('projection wake is bounded, disabled by default and safely retryable',async()=>{
  const env={},calls=[];let failure=false,recoverCalls=0;const advances=[];
  const deps={'server-only':{},'@/lib/contacts-pilot-server':loadContactsMode(env),'@/lib/supabase':{getSupabaseAdmin:()=>({rpc:async(name,args)=>{calls.push({name,args});if(failure)throw new Error('private');if(name==='advance_contacts_home_for_pilot_r10')return {data:advances.shift()??'unavailable',error:null};if(name==='contacts_projection_recover_1091')return {data:++recoverCalls<=2?{status:'progress',seeded:2,processed:1}:{status:'idle'},error:null};return {data:{status:'progress'},error:null};}})}};
  const mod={exports:{}},src=ts.transpileModule(readFileSync(new URL('./contacts-projection-wake-server.ts',import.meta.url),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  deps['@/lib/contacts-recovery-rpc']={
    createContactsRecoveryRpc:async()=>deps['@/lib/supabase'].getSupabaseAdmin().rpc,
    runContactsPilotWork:async (site, maintenance)=>{
      calls.push({site,maintenance});
      return failure ? {data:null,error:{}} : {data:{status:'progress'},error:null};
    },
  };
  vm.runInNewContext(src,{module:mod,exports:mod.exports,process:{env},require:name=>deps[name]??require(name)});
  const wake=mod.exports.wakeContactsProjection,recover=mod.exports.recoverContactsProjection;
  await wake('site-a');await recover();assert.equal(calls.length,0);
  env.OKADO_CONTACTS_PROJECTION_WAKE_ENABLED='true';
  await wake('');await wake('site\ninvalid');assert.equal(calls.length,0);
  await wake('site-a');assert.equal(calls.length,1);assert.equal(calls[0].name,'contacts_projection_tick_1091');
  assert.equal(calls[0].args.p_location,'site-a');assert.equal(calls[0].args.p_seed_limit,100);assert.equal(calls[0].args.p_work_limit,20);
  await recover();assert.equal(recoverCalls,3);assert.equal(calls.at(-1).name,'contacts_projection_recover_1091');
  assert.equal(calls.at(-1).args.p_seed_limit,100);assert.equal(calls.at(-1).args.p_work_limit,50);
  failure=true;await assert.doesNotReject(()=>wake('site-a'));await assert.doesNotReject(()=>recover());
  env.OKADO_CRM_UI_ENABLED='pilot';
  env.OKADO_CONTACTS_PILOT_LOCATION_ID='site-a';
  const beforePilot=calls.length;
  await wake('site-a'); await recover();
  assert.equal(calls.length,beforePilot);
  env.OKADO_CONTACTS_PILOT_HISTORY_ENABLED='true';
  await wake('site-b'); await wake('site-a'); await recover();
  assert.deepEqual(calls.slice(beforePilot),[{site:'site-a',maintenance:false},{site:'site-a',maintenance:true}]);
  env.OKADO_CRM_UI_ENABLED='rollout';
  env.OKADO_CONTACTS_PROJECTED_READ_ENABLED='true';
  const afterPilot=calls.length;
  await wake('site-b'); await wake('site-a'); await recover();
  assert.deepEqual(calls.slice(afterPilot),[{site:'site-a',maintenance:false},{site:'site-a',maintenance:true}]);
  env.OKADO_CRM_UI_ENABLED='pilot';
  failure=false;
  env.OKADO_CONTACTS_HOME_R10_CHECKPOINT_ENABLED='true';
  const beforeCertification=calls.length;
  await wake('site-a'); await recover();
  assert.deepEqual(calls.slice(beforeCertification).map(call=>call.args?{...call,args:{...call.args}}:call),[
    {name:'advance_contacts_home_for_pilot_r10',args:{p_location:'site-a'}},
    {site:'site-a',maintenance:false},
    {name:'advance_contacts_home_for_pilot_r10',args:{p_location:'site-a'}},
    {site:'site-a',maintenance:true},
    {name:'refresh_contacts_home_for_pilot_r10',args:{p_location:'site-a'}},
  ]);
  const beforeDelta=calls.length;
  advances.push('pending','current');
  await wake('site-a');
  assert.deepEqual(calls.slice(beforeDelta).map(call => call.name), [
    'advance_contacts_home_for_pilot_r10','advance_contacts_home_for_pilot_r10',
  ]);
  assert.equal(advances.length,0);
  env.OKADO_CRM_RECOVERY_READER='configured';
  await wake('site-a');
  assert.deepEqual(calls.at(-1),{site:'site-a',maintenance:false});
  delete env.OKADO_CRM_RECOVERY_READER;
  failure=true;
  const beforeFailedCertification=calls.length;
  await recover();
  assert.deepEqual(calls.slice(beforeFailedCertification).map(call => call.name), ['advance_contacts_home_for_pilot_r10']);
  failure=false;
  env.OKADO_CRM_UI_ENABLED='rollout';
  const beforeRolloutCertification=calls.length;
  await wake('site-b');
  assert.equal(calls.length,beforeRolloutCertification);
  await wake('site-a');
  assert.equal(calls[beforeRolloutCertification].name,'advance_contacts_home_for_pilot_r10');
  assert.equal(calls[beforeRolloutCertification].args.p_location,'site-a');
  await recover();
  assert.equal(calls.at(-1).name,'refresh_contacts_home_for_pilot_r10');
  const draw=readFileSync(new URL('../app/api/public/draw/finalize/route.ts',import.meta.url),'utf8');
  assert.match(draw,/OKADO_CONTACTS_PROJECTION_WAKE_ENABLED === "true"/);assert.match(draw,/after\(\(\)=>wakeContactsProjection\(locationId\)\)/);
  assert.ok(draw.indexOf('const response = NextResponse.json(toPublicDrawResult(result)')>draw.indexOf('if (body.previewSessionToken)'));
  assert.ok(draw.indexOf('after(()=>wakeContactsProjection(locationId))')>draw.indexOf('const response = NextResponse.json(toPublicDrawResult(result)'));
  assert.doesNotMatch(draw.slice(draw.indexOf('if (body.previewSessionToken)'),draw.indexOf('const result = (await finalizeDrawSession(')),/wakeContactsProjection\(/);
  const legacy=readFileSync(new URL('../app/api/public/draw/route.ts',import.meta.url),'utf8');
  assert.ok(legacy.indexOf('after(()=>wakeContactsProjection(locationId))')>legacy.indexOf('const response = NextResponse.json(toPublicDrawResult(result)'));
  const maintenance=readFileSync(new URL('../app/api/internal/maintenance/route.ts',import.meta.url),'utf8');
  assert.ok(maintenance.indexOf('await recoverContactsProjection()')>maintenance.indexOf('authorization !== `Bearer ${secret}`'));
});

test('pre-game wake uses the persisted campaign establishment', async () => {
  const env = {};
  const calls = [];
  let campaign = { data: { merchant_id: 'site-a' }, error: null };
  const deps = {
    'server-only': {},
    '@/lib/contacts-pilot-server':loadContactsMode(env),
    '@/lib/supabase': {
      isSupabaseConfigured: () => true,
      getSupabaseAdmin: () => ({
        from(table) {
          assert.equal(table, 'campaigns');
          return { select(column) {
            assert.equal(column, 'merchant_id');
            return { eq(key, id) {
              assert.equal(key, 'id');
              calls.push(id);
              return { maybeSingle: async () => campaign };
            } };
          } };
        },
      }),
    },
    '@/lib/contacts-recovery-rpc': {
      createContactsRecoveryRpc: async () => async (_name, args) => calls.push(args.p_location),
    },
  };
  const mod = { exports: {} };
  const src = ts.transpileModule(readFileSync(new URL('./contacts-projection-wake-server.ts', import.meta.url), 'utf8'),
    { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  vm.runInNewContext(src, { module: mod, exports: mod.exports, process: { env }, require: name => deps[name] });
  const wake = mod.exports.wakeContactsProjectionForCampaign;
  await wake('game-a');
  assert.deepEqual(calls, []);
  env.OKADO_CONTACTS_PROJECTION_WAKE_ENABLED = 'true';
  await wake('game-a');
  assert.deepEqual(calls, ['game-a', 'site-a']);
  campaign = { data: null, error: { code: 'lookup_failed' } };
  await wake('game-a');
  assert.deepEqual(calls, ['game-a', 'site-a', 'game-a']);
});
