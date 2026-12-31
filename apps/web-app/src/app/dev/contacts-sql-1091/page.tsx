import { notFound,redirect } from "next/navigation";
import { ContactsUnifiedView } from "@/components/merchant/contacts-unified-view";
import { ContactsLiveList } from "@/components/merchant/contacts-live-list";
import { parseContactsQuery } from "@/lib/contacts-query.mjs";
import { hasSyntheticDemoSession1091,syntheticDemo1091 } from "@/lib/contacts-pglite-demo-server";
import { SyntheticShell } from "./synthetic-shell";

export const dynamic="force-dynamic";
export default async function Page({searchParams}:{searchParams:Promise<Record<string,string|string[]|undefined>>}) {
  if(process.env.NODE_ENV!=="development") notFound();
  const raw=await searchParams,params=new URLSearchParams();
  if(!await hasSyntheticDemoSession1091()) redirect(raw.live==="1" ? "/dev/contacts-sql-1091/start?live=1" : "/dev/contacts-sql-1091/start");
  for(const [key,value] of Object.entries(raw)) for(const item of Array.isArray(value)?value:value===undefined?[]:[value]) params.append(key,item);
  const live=params.get("live")==="1";
  if(live) params.delete("live");
  if(params.has("q")) notFound();
  let query;try{query=parseContactsQuery(params);}catch{notFound();}
  const demo=await syntheticDemo1091().catch(error=>{
    if (error instanceof Error && error.message==="Synthetic session capacity reached") return null;
    throw error;
  });
  if (!demo) return <SyntheticShell><p role="status" className="text-sm text-ash">
    La recette locale a atteint sa capacité. Reprenez un onglet déjà ouvert ou réessayez un peu plus tard.
  </p></SyntheticShell>;
  query.q=demo.getSearch();
  const data=await demo.read(query);
  data.rows=data.rows.map(row=>({...row,id:demo.opaque(row.id)}));
  if (live) return <SyntheticShell><ContactsLiveList initial={{data,canManage:true,canExport:true,canLegacyExport:false}} query={query}
    basePath="/dev/contacts-sql-1091" editorAction="/dev/contacts-sql-1091/create" synthetic /></SyntheticShell>;
  return <SyntheticShell><div data-contacts-reader={data.reader}><ContactsUnifiedView data={data} query={query} canManage canExport canLegacyExport={false} canCrmExport={false} basePath="/dev/contacts-sql-1091" filterAction="/dev/contacts-sql-1091/filter" addPath="/dev/contacts-sql-1091/new" exportPath="/dev/contacts-sql-1091/export" editorAction="/dev/contacts-sql-1091/create" privateSearch synthetic /></div></SyntheticShell>;
}
