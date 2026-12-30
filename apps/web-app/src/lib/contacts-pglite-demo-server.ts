import "server-only";
import { existsSync,statSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { cookies } from "next/headers";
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
  // Expire only idle sessions; never evict a live browser to admit another.
  // Removing the entry synchronously makes cleanup idempotent across requests.
  for(const [key,entry] of sessions) if(Date.now()-entry.touched>8*60*60*1000){
    sessions.delete(key);void entry.demo.then((d:SyntheticDemo)=>d.close()).catch(()=>{});
  }
  if(!sessions.has(id)){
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
  if(entry){sessions?.delete(id);await (await entry.demo).close();}
}
