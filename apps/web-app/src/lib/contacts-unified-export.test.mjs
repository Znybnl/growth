import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";
import { parseContactsQuery } from "./contacts-query.mjs";
import { streamUnifiedContactsCsv } from "./contacts-export.mjs";

test("CSV utilise la sélection du rendu, refuse les sources partielles et exporte toutes les lignes", async () => {
  const state = { data: null, fail: false, search: "fixture", calls: [] };
  const modules = {
    "@/lib/contacts-query.mjs": { parseContactsQuery },
    "@/lib/contacts-export.mjs": { streamUnifiedContactsCsv },
    "@/lib/contacts-private-state-server": {
      readContactsExportSelection: async token => token === "current-selection" && state.search !== null
        ? new URLSearchParams({ q: state.search, source: "game", marketing: "allowed" }) : null,
    },
    "@/lib/contacts-history-server": { readHistoricalContacts: async (query, options) => {
      state.calls.push({ query, options });
      if (state.fail) throw new Error("sensitive");
      return state.data;
    } },
  };
  const mod = { exports: {} };
  const src = ts.transpileModule(readFileSync(new URL("../app/(merchant)/contacts/export-unified/route.ts", import.meta.url), "utf8"),
    { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
  const env = {};
  vm.runInNewContext(src, { module: mod, exports: mod.exports, Request, Response, URL, process: { env },
    require: name => modules[name] });
  const call = (selection="current-selection", origin="https://fixture.test") => {
    const body = new URLSearchParams({ selection });
    return mod.exports.POST(new Request("https://fixture.test/contacts/export-unified", {
      method: "POST", body, headers: { origin, "content-length": String(body.toString().length) },
    }));
  };
  assert.equal(mod.exports.GET().status,404);
  assert.equal((await call()).status,404);
  env.OKADO_CONTACTS_CSV_EXPORT_ENABLED="true";
  assert.equal((await call("current-selection","https://other.test")).status,403);
  assert.equal((await call("foreign-selection")).status,400);
  assert.equal((await call()).status,404);
  state.data={partial:true,total:1,rows:[]}; assert.equal((await call()).status,503);
  state.data={partial:false,total:1001,rows:[]}; assert.equal((await call()).status,503);
  state.data={partial:false,total:1,rows:[{firstName:"=FORMULA()",email:"fixture@example.test",sourceTypes:["game"],marketing:"allowed"}]};
  const response=await call();
  assert.equal(response.status,200);
  assert.match(await response.text(),/'=FORMULA\(\)/);
  assert.equal(response.headers.get("cache-control"),"private, no-store");
  assert.deepEqual(JSON.parse(JSON.stringify(state.calls.at(-1))),{
    query:{q:"fixture",source:"game",marketing:"allowed",sort:"recent",page:1,perPage:0},
    options:{forExport:true},
  });
  state.data={partial:false,total:1101,rows:Array.from({length:1101},(_,i)=>({email:"client-"+i+"@example.test",marketing:"allowed"}))};
  const full=await call();
  assert.equal(full.status,200);
  assert.match(await full.text(),/client-1100@example\.test/);
  state.search=null; assert.equal((await call()).status,400);
  state.search="";
  state.fail=true;
  const failure=await call(); assert.equal(failure.status,503); assert.ok(!(await failure.text()).includes("sensitive"));
});
