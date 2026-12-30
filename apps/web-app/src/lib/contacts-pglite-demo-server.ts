import "server-only";
import { existsSync,statSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { cookies } from "next/headers";
import { after } from "next/server";
import type { HistoryQuery,HistoryResult } from "@/lib/contacts-history-server";
import type { parseManualAnchor, readManualSubmission } from "@/lib/contacts-manual-b2";

type ScheduleSyntheticWake = (callback:()=>Promise<void>)=>void;
type SyntheticDemo = { setSearch(value:string):void;getSearch():string;opaque(id:string):string;anchor(id:string):string|null;read(query:HistoryQuery):Promise<HistoryResult & {reader:"projection"|"detail"|"historical"}>;add(email:string,schedule?:ScheduleSyntheticWake):Promise<void>;edit(anchor:string,email:string,schedule?:ScheduleSyntheticWake):Promise<void>;
  save(input:NonNullable<Awaited<ReturnType<typeof readManualSubmission>>>,target:ReturnType<typeof parseManualAnchor>,schedule?:ScheduleSyntheticWake):Promise<unknown>;
  readEditor(contact:string,point:string):Promise<unknown>;readCard(contact:string,page:number,limit:number):Promise<unknown>;
  recordGame(schedule?:ScheduleSyntheticWake):Promise<void>;recordStamp():Promise<void>;
  restrictDemoCard():Promise<void>;pauseHistory():Promise<void>;close():Promise<void> };
const shared=globalThis as typeof globalThis & {__contactsSyntheticSessions1091?:Map<string,{touched:number;demo:Promise<SyntheticDemo>}>};
const cookieName="okado_demo_contacts_1091";

export async function hasSyntheticDemoSession1091():Promise<boolean> {
  const id=(await cookies()).get(cookieName)?.value ?? "";
  return /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
}
export async function syntheticDemo1091():Promise<SyntheticDemo> {
  if(process.env.NODE_ENV!=="development") throw new Error("Synthetic development database only");
  const id=(await cookies()).get(cookieName)?.value ?? "";
  if(!await hasSyntheticDemoSession1091()) throw new Error("Synthetic session required");
  const sessions=shared.__contactsSyntheticSessions1091 ??= new Map();
  const now=Date.now();
  const close=(key:string,entry:{demo:Promise<SyntheticDemo>})=>{
    sessions.delete(key);void entry.demo.then(d=>d.close()).catch(()=>{});
  };
  for(const [key,entry] of sessions) if(now-entry.touched>8*60*60*1000) close(key,entry);
  if(!sessions.has(id)){
    if(sessions.size>=6) {
      // Reclaim a single abandoned session when the local limit is reached.
      const idle=[...sessions].filter(([,entry])=>now-entry.touched>20*60*1000)
        .sort(([,a],[,b])=>a.touched-b.touched)[0];
      if(idle) close(...idle);
    }
    if(sessions.size>=6) throw new Error("Synthetic session capacity reached");
    const cwd=process.cwd();
    const app=existsSync(resolve(cwd,"scripts/contacts-pglite-demo-1091.mjs"))?cwd:resolve(cwd,"apps/web-app");
    const script=resolve(app,"scripts/contacts-pglite-demo-1091.mjs");
    const url=`${pathToFileURL(script).href}?v=${statSync(script).mtimeMs}`;
    const entry={touched:Date.now(),demo:import(/* webpackIgnore: true */ url).then(module=>module.createSyntheticDemo1091() as Promise<SyntheticDemo>)};
    sessions.set(id,entry);
    // A failed initialization must not reserve a slot for eight hours.
    void entry.demo.catch(()=>{if(sessions.get(id)===entry) sessions.delete(id);});
  }
  const session=sessions.get(id)!;session.touched=Date.now();return session.demo;
}
export async function releaseSyntheticDemo1091():Promise<void> {
  if(process.env.NODE_ENV!=="development") throw new Error("Synthetic development database only");
  const id=(await cookies()).get(cookieName)?.value ?? "";
  const sessions=shared.__contactsSyntheticSessions1091,entry=sessions?.get(id);
  if(!entry) return;
  sessions?.delete(id);
  // The old cookie no longer reaches its database. File disposal can wait
  // until the browser has received its reset or end response.
  const dispose=()=>entry.demo.then(demo=>demo.close()).catch(()=>{});
  try { after(dispose); } catch { void dispose(); }
}
