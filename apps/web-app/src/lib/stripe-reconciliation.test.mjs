import assert from "node:assert/strict";
import { test, beforeEach } from "node:test";
import { registerHooks } from "node:module";

const nextUrl = import.meta.resolve("next/server.js");
registerHooks({ resolve(name, ctx, next) {
  const mocks = {
    "next/server": "export {NextResponse} from " + JSON.stringify(nextUrl),
    "@/lib/supabase": "export const getSupabaseAdmin=()=>globalThis.__reconcile.db;",
    "@/lib/stripe-billing": "export class StripeAssociationError extends Error {}; export const syncStripeMerchant=(...args)=>globalThis.__reconcile.sync(StripeAssociationError,...args);",
    "@/lib/stripe-events": "export const retryStripeEvents=async(limit)=>{globalThis.__reconcile.limit=limit;return {processed:2,failed:0};};",
  };
  if (name in mocks) return {url:"data:text/javascript," + encodeURIComponent(mocks[name]),shortCircuit:true};
  return next(name,ctx);
} });
const { GET } = await import("../app/api/internal/stripe-billing/route.ts");
const row = id => ({ id, stripe_subscription_id:"subscription-"+id, stripe_sync_version:0,
  stripe_synced_at:null, stripe_reconcile_attempted_at:null });
const request = (authorized=true) => new Request("https://example.test/api/internal/stripe-billing",
  {headers:authorized?{authorization:"Bearer fixture"}:{}});
let s;

beforeEach(() => {
  process.env.CRON_SECRET = "fixture";
  process.env.STRIPE_SECRET_KEY = "sk_test_fixture";
  process.env.NEXT_PUBLIC_SUPABASE_URL = "http://127.0.0.1:54321";
  s = globalThis.__reconcile = {
    rows: [row("a"), row("b")], calls:[], marked:[], readback:[], limit:0, scenarios:{}, order:[],
    async sync(AssociationError, id, guard) {
      this.calls.push(id);
      const saved = this.rows.find(item=>item.id===id);
      assert.deepEqual(guard,{subscriptionId:saved.stripe_subscription_id,version:saved.stripe_sync_version});
      const scenario = this.scenarios[id]?.shift();
      const transit = (statusCode=503, after="0") => Object.assign(new Error("private-subscription-and-customer"), {
        statusCode,headers:{"retry-after":after},
      });
      if (scenario==="permanent") throw new AssociationError("private-email");
      if (scenario==="transient") throw transit(429);
      if (scenario==="delay") throw transit(429,"90");
      if (scenario==="budget") {
        this.advanceTime = true;
        throw transit();
      }
      if (scenario==="lost_marker") assert.fail("This run must not sync after an ambiguous marker write");
      saved.stripe_sync_version++;
      saved.stripe_synced_at = new Date().toISOString();
      if (scenario==="lost_response") throw new Error("storage_unavailable",{cause:{code:"PGRST003",message:"private-postgres"}});
    },
  };
  s.db = { from(table) {
    assert.equal(table,"merchants");
    const filters = [];
    let update;
    let cutoff;
    const q = {
      select(){return q},
      not(k,op,value){assert.deepEqual([k,op,value],["stripe_subscription_id","is",null]);return q},
      or(expression){cutoff=expression.split(".lt.")[1];return q},
      order(k){s.order.push(k);return q},
      limit(n) {
        assert.equal(n,20);
        return Promise.resolve({data:s.rows.filter(item=>item.stripe_reconcile_attempted_at===null||
          Date.parse(item.stripe_reconcile_attempted_at)<Date.parse(cutoff)).slice(0,n).map(item=>({...item})),error:null});
      },
      update(fields){update=fields;return q},
      eq(k,v){filters.push([k,v]);return q},
      is(k,v){filters.push([k,v]);return q},
      async maybeSingle() {
        const match=s.rows.find(item=>filters.every(([k,v])=>item[k]===v));
        if(!update){
          s.readback.push(filters.find(([k])=>k==="id")[1]);
          return {data:match?{...match}:null,error:null};
        }
        if(!match)return {data:null,error:null};
        assert.deepEqual(Object.keys(update),["stripe_reconcile_attempted_at"]);
        s.marked.push(match.id);
        Object.assign(match,update);
        return s.scenarios[match.id]?.[0]==="lost_marker"
          ? {data:null,error:{code:"PGRST003",message:"private-marker"}}
          : {data:{id:match.id},error:null};
      },
    };
    return q;
  }};
});

test("cron rejects unauthenticated calls before accessing storage",async()=>{
  assert.equal((await GET(request(false))).status,401);
  assert.equal(s.limit,0);
  assert.deepEqual(s.calls,[]);
});

test("first pass keeps its order and retries an eligible 429 only once",async t=>{
  const log=t.mock.method(console,"warn",()=>{});
  s.scenarios={a:["transient"],b:["permanent"]};
  const response=await GET(request());
  assert.equal(response.status,503);
  assert.equal(s.limit,20);
  assert.deepEqual(s.order,["stripe_reconcile_attempted_at","id"]);
  assert.deepEqual(s.marked,["a","b"]);
  assert.deepEqual(s.calls,["a","b","a"]);
  assert.deepEqual(s.readback,["a"]);
  assert.deepEqual(await response.json(),{ok:false,retries:{processed:2,failed:0},synchronized:1,failed:1});
  assert.deepEqual(log.mock.calls.map(x=>JSON.parse(x.arguments[0])).map(x=>[x.phase,x.code,x.attempt,x.retryScheduled]),
    [["sync","provider_transient",1,true],["sync","association_mismatch",1,false]]);
  assert.doesNotMatch(JSON.stringify(log.mock.calls.map(x=>x.arguments)),/private|subscription-a|email/);
});

test("lost SQL acknowledgement is recognized by the committed success date and revision",async t=>{
  t.mock.method(console,"warn",()=>{});
  s.scenarios={a:["lost_response"]};
  const response=await GET(request());
  assert.equal(response.status,200);
  assert.equal((await response.json()).synchronized,2);
  assert.deepEqual(s.calls,["a","b"]);
  assert.deepEqual(s.readback,["a"]);
  assert.equal(s.rows[0].stripe_sync_version,1);
});

test("an ambiguous marker acknowledgement is never used to replay a claim",async t=>{
  t.mock.method(console,"warn",()=>{});
  s.scenarios={a:["lost_marker"]};
  const response=await GET(request());
  assert.equal(response.status,503);
  assert.deepEqual(s.marked,["a","b"]);
  assert.deepEqual(s.calls,["b"]);
  assert.deepEqual(s.readback,["a"]);
});

test("two overlapping requests and a repeated request cannot sync the same daily roster twice",async()=>{
  const results=await Promise.all([GET(request()),GET(request())]);
  assert.ok(results.every(response=>response.status===200));
  assert.equal((await GET(request())).status,200);
  assert.deepEqual(s.marked,["a","b"]);
  assert.deepEqual(s.calls,["a","b"]);
});

test("four retries use the same twenty-place budget and leave deferred rows oldest",async t=>{
  t.mock.method(console,"warn",()=>{});
  const ids=Array.from({length:20},(_,i)=>"site-"+String(i).padStart(2,"0"));
  s.rows=ids.map(row);
  s.scenarios=Object.fromEntries(ids.slice(0,16).map(id=>[id,["transient","transient"]]));
  const response=await GET(request());
  assert.equal(response.status,503);
  assert.deepEqual(s.calls,[...ids.slice(0,16),...ids.slice(0,4)]);
  assert.deepEqual(s.marked,ids.slice(0,16));
  assert.equal((await response.json()).failed,16);
  assert.ok(s.rows.slice(16).every(item=>item.stripe_reconcile_attempted_at===null));
  assert.equal((await GET(request())).status,200);
  assert.deepEqual(s.calls.slice(20),ids.slice(16));
});

test("unused retry places all go to first attempts",async()=>{
  s.rows=Array.from({length:20},(_,i)=>row("site-"+i));
  const response=await GET(request());
  assert.equal(response.status,200);
  assert.equal((await response.json()).synchronized,20);
  assert.equal(s.calls.length,20);
});

test("a long Retry-After or an exhausted cron budget prevents a retry",async t=>{
  const log=t.mock.method(console,"warn",()=>{});
  const start=Date.now();
  t.mock.method(Date,"now",()=>s.advanceTime?start+250_000:start);
  s.scenarios={a:["delay"],b:["budget"]};
  const response=await GET(request());
  assert.equal(response.status,503);
  assert.deepEqual(s.calls,["a","b"]);
  assert.equal((await response.json()).failed,2);
  assert.deepEqual(log.mock.calls.map(x=>JSON.parse(x.arguments[0]).retryScheduled),[false,false]);
});
