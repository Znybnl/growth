import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import vm from "node:vm";
import ts from "typescript";
const require = createRequire(import.meta.url);
function load(relative, dependencies = {}, environment = process.env) {
  const testModule = {exports:{}};
  vm.runInNewContext(ts.transpileModule(readFileSync(new URL(relative,import.meta.url),"utf8"),{
    compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022},
  }).outputText,{module:testModule,exports:testModule.exports,process:{env:environment},Buffer,Date,Map,Set,Error,performance,
    require:name=>name in dependencies ? dependencies[name] : require(name)});
  return testModule.exports;
}
const tokens=load("./participation-token.ts");
const publicApi=load("./public-api.ts");
function handler({recorded=true,error=null}={}) {
  const state={calls:[],limits:[]};
  const route=load("../app/api/public/draw/played/route.ts",{
    "next/server":{NextResponse:{json:Response.json.bind(Response)},after:callback=>{void callback();}},
    "@/lib/brevo":{emitBrevoCampaignMilestone:async()=>{}},
    "@/lib/public-api":publicApi,"@/lib/participation-token":tokens,
    "@/lib/support-log":{logSupportEvent:()=>{}},
    "@/lib/public-security-store":{assertPersistentPublicRateLimit:async(r,o)=>state.limits.push(o)},
    "@/lib/store":{recordDrawSessionParticipation:async(c,s)=>{
      state.calls.push([c,s]); if(error)throw error; return recorded;
    }},
  });
  return {state,POST:route.POST};
}
const token=tokens.issueParticipationToken("campaign-test","session-test",new Date(Date.now()+60000).toISOString());
const body={campaignId:"campaign-test",sessionId:"session-test",token};
const request=b=>new Request("https://example.test/api/public/draw/played",{
  method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(b),
});
test("vrai handler : partie anonyme enregistrée, contrat client, absence de coordonnées et cache privé",async()=>{
  const {state,POST}=handler();
  const result=await POST(request(body));
  assert.equal(result.status,200);assert.deepEqual(await result.json(),{recorded:true});
  assert.equal(result.headers.get("Cache-Control"),"no-store");
  assert.deepEqual(state.calls,[["campaign-test","session-test"]]);
  assert.equal(state.limits.length,1);
});
test("faux token, contexte étranger, prévisualisation, body invalide refusés avant accès base",async()=>{
  const {state,POST}=handler();
  for(const b of [null,{}, {...body,token:"fake"}, {...body,campaignId:"other-campaign"},
    {...body,sessionId:"other-session"}, {...body,token:"preview-token"}, {...body,token:123}]) {
    const result=await POST(request(b));assert.ok([400,403].includes(result.status));
  }
  assert.deepEqual(state.calls,[]);assert.deepEqual(state.limits,[]);
});
test("session expirée/brouillon absente et échec base ne deviennent pas un faux succès",async()=>{
  assert.equal((await handler({recorded:false}).POST(request(body))).status,409);
  const response=await handler({error:new Error("Private database detail")}).POST(request(body));
  assert.equal(response.status,503);
  assert.doesNotMatch(await response.text(),/Private database detail/);
});
test("le endpoint d'événements publics ne permet toujours pas d'inventer une partie",()=>{
  assert.equal(publicApi.isAllowedPublicEventType("game_played"),false);
  assert.equal(publicApi.isAllowedPublicEventType("game_lost"),true);
});

test("validation du formulaire : cookie signé, prospection facultative et échec réessayable", async () => {
  const visit = load("./public-visit.ts", { "./participation-token": tokens });
  const visitId = "00000000-0000-4000-8000-000000000001";
  const cookie = visit.publicVisitCookieName("campaign-test") + "=" + visit.publicVisitCookieValue("campaign-test", visitId);
  let enabled = true, failed = false, cooldown = false;
  const inputs = [], deferred = [], woken = [], environment = {};
  const { POST } = load("../app/api/public/contact/route.ts", {
    "next/server": { after: work => deferred.push(work), NextResponse: Object.assign(function (body, options) { return new Response(body, options); }, {
      json: Response.json.bind(Response),
    }) },
    "@/lib/public-api": publicApi,
    "@/lib/public-visit": visit,
    "@/lib/public-security-store": { assertPersistentPublicRateLimit: async () => {} },
    "@/lib/contacts-projection-wake-server": { contactsProjectionWakeEnabled:()=>environment.OKADO_CONTACTS_PROJECTION_WAKE_ENABLED==="true",wakeContactsProjectionForCampaign: async id => woken.push(id) },
    "@/lib/store": {
      getPublicCampaign: async () => ({ emailCaptureEnabled: enabled }),
      capturePreGameContact: async input => {
        if (failed) throw Error("Internal exception player@example.test");
        if (cooldown) throw Error("Vous avez déjà participé à cette animation. Revenez plus tard pour rejouer.");
        inputs.push(input);
      },
    },
  }, environment);
  const data = { campaignId: "campaign-test", firstName: " Fictif ", email: "Player@Example.Test", marketingConsent: true, marketingNoticeVersion: "okado-game-email-2027-01" };
  const submit = (body, value = cookie) => POST(new Request("https://example.test", {
    method: "POST", headers: { cookie: value, "Content-Type": "application/json" }, body: JSON.stringify(body),
  }));
  assert.equal((await submit(data, "")).status, 409);
  assert.equal((await submit(data, cookie + "x")).status, 409);
  assert.equal((await submit({ ...data, email: "invalide" })).status, 400);
  environment.OKADO_CONTACTS_PROJECTION_WAKE_ENABLED = "true";
  enabled = false;
  assert.equal((await submit(data)).status, 403);
  enabled = true;
  failed = true;
  const failure = await submit(data);
  assert.equal(failure.status, 503);
  assert.doesNotMatch(await failure.text(), /player@example.test/);
  failed = false;
  cooldown = true;
  const blocked = await submit(data);
  assert.equal(blocked.status, 409);
  assert.equal((await blocked.json()).code, "participation_cooldown");
  assert.equal(deferred.length, 0);
  cooldown = false;
  for (const marketingConsent of [false, undefined, "true", true]) {
    assert.equal((await submit({ ...data, marketingConsent })).status, 204);
  }
  assert.deepEqual(inputs.map(input => input.marketingConsent), [false, false, false, true]);
  assert.equal(inputs[3].marketingNoticeVersion, "okado-game-email-2027-01");
  assert.equal(inputs[0].visitId, visitId);
  assert.equal(inputs[0].email, "player@example.test");
  assert.equal(inputs[0].firstName, "Fictif");
  assert.deepEqual(woken, []);
  assert.equal(deferred.length, 4);
  await Promise.all(deferred.map(work => work()));
  assert.deepEqual(woken, Array(4).fill("campaign-test"));
  delete environment.OKADO_CONTACTS_PROJECTION_WAKE_ENABLED;
  assert.equal((await submit(data)).status, 204);
  assert.equal(deferred.length, 4);
  assert.equal(publicApi.isAllowedPublicEventType("form_validated"), false);
});

test("ouverture et clic réel partagent la visite émise par le serveur", async () => {
  const visit = load("./public-visit.ts", { "./participation-token": tokens });
  const calls = [];
  const dependencies = {
    "next/server": { NextResponse: { json: (body, options) => {
      const response = Response.json(body, options);
      response.cookies = { set(name, value) { response.headers.set("set-cookie", name + "=" + value); } };
      return response;
    } } },
    "@/lib/public-visit": visit,
    "@/lib/public-api": publicApi,
    "@/lib/preview-token": { verifyPreviewAccessToken: () => true },
    "@/lib/participation-token": tokens,
    "@/lib/public-security-store": { assertPersistentPublicRateLimit: async () => {} },
    "@/lib/store": {
      getPublicCampaign: async () => ({ actions: [{ id: "action-test", kind: "google" }] }),
      getPublicVisitState: async () => ({ contact: { firstName: "Fictif", email: "player@example.test", marketingConsent: true }, clickId: "click-test" }),
      recordEvent: async (...args) => { calls.push(args); return { id: "event-test" }; },
    },
  };
  const { GET } = load("../app/api/public/campaign/[id]/route.ts", dependencies);
  const event = load("../app/api/public/event/route.ts", dependencies);
  const campaignId = "campaign-test";
  const open = (query = "", cookie = "") => {
    const url = new URL("https://example.test/api/public/campaign/" + campaignId + query);
    const request = Object.assign(new Request(url, { headers: { cookie } }), {
      nextUrl: url, cookies: { get: name => { const part = cookie.split("; ").find(item => item.startsWith(name + "=")); return part ? { value: part.slice(name.length + 1) } : undefined; } },
    });
    return GET(request, { params: Promise.resolve({ id: campaignId }) });
  };
  const opening = await open();
  const cookie = opening.headers.get("set-cookie");
  const visitId = calls[0][3].visitId;
  assert.ok(cookie);
  const resumed = await open("", cookie);
  assert.equal(resumed.status, 200);
  assert.equal(resumed.headers.get("set-cookie"), null);
  const state = await resumed.json();
  assert.equal(state.contact.firstName, "Fictif");
  assert.equal(tokens.verifyMarketingClickToken(state.clickToken, campaignId).eventId, "click-test");
  assert.equal(resumed.headers.get("cache-control"), "no-store");
  assert.equal((await open("?preview=1")).headers.get("set-cookie"), null);
  const lockCookie = publicApi.getDailyParticipationCookieName(campaignId) + "=" + publicApi.getDailyParticipationCookieValue(campaignId);
  const blocked = await open("", cookie + "; " + lockCookie);
  const blockedBody = await blocked.json();
  assert.match(blockedBody.blockedMessage, /déjà participé/);
  assert.equal(blockedBody.contact, undefined);
  assert.equal(blockedBody.clickToken, undefined);
  const click = await event.POST(new Request("https://example.test/api/public/event", {
    method: "POST", headers: { cookie },
    body: JSON.stringify({ campaignId, eventType: "review_clicked",
      metadata: { actionId: "action-test", eventId: "click-test", visitId: "forged" } }),
  }));
  assert.equal(click.status, 201);
  assert.deepEqual(calls.map(call => call[1]), ["scan", "review_clicked"]);
  assert.equal(calls[1][3].visitId, visitId);
});
