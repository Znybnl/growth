import { notFound } from "next/navigation";
import { ContactsUnifiedDetail } from "@/components/merchant/contacts-unified-detail";
import { parseContactsQuery } from "@/lib/contacts-query.mjs";
import { syntheticDemo1091 } from "@/lib/contacts-pglite-demo-server";
import { SyntheticShell } from "../synthetic-shell";

export const dynamic="force-dynamic";
export default async function Page({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{page?:string;source?:string;marketing?:string;sort?:string;back_page?:string;per_page?:string}>}) {
  if(process.env.NODE_ENV!=="development") notFound();
  const {id}=await params,raw=await searchParams,demo=await syntheticDemo1091(),anchor=demo.anchor(id);
  if(!anchor) notFound();
  const page=raw.page??"1";if(!/^[1-9]\d{0,4}$/.test(page)) notFound();
  const back=new URLSearchParams();for(const key of ["source","marketing","sort","per_page"] as const) if(raw[key]) back.set(key,raw[key]);if(raw.back_page)back.set("page",raw.back_page);
  try{parseContactsQuery(back);}catch{notFound();}
  const data=await demo.read({q:"",page:Number(page),perPage:25,anchor});if(!data.rows[0]) notFound();
  return <SyntheticShell><ContactsUnifiedDetail data={data} id={id} page={Number(page)} basePath="/dev/contacts-sql-1091" returnParams={back.toString()} /></SyntheticShell>;
}
