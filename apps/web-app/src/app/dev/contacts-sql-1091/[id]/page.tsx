import { notFound } from "next/navigation";
import { ContactsUnifiedDetail } from "@/components/merchant/contacts-unified-detail";
import { ContactEditor } from "@/components/merchant/contact-editor";
import { parseManualAnchor,parseManualEditor } from "@/lib/contacts-manual-b2";
import { parseContactsQuery } from "@/lib/contacts-query.mjs";
import { syntheticDemo1091 } from "@/lib/contacts-pglite-demo-server";
import { SyntheticShell } from "../synthetic-shell";

export const dynamic="force-dynamic";
export default async function Page({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{page?:string;source?:string;marketing?:string;sort?:string;back_page?:string;per_page?:string;saved?:string}>}) {
  if(process.env.NODE_ENV!=="development") notFound();
  const {id}=await params,raw=await searchParams,demo=await syntheticDemo1091(),anchor=demo.anchor(id);
  if(!anchor) notFound();
  if(Object.keys(raw).some(key=>!["page","source","marketing","sort","back_page","per_page","saved"].includes(key)) ||
     (raw.saved!==undefined && raw.saved!=="1")) notFound();
  const page=raw.page??"1";if(!/^[1-9]\d{0,4}$/.test(page)) notFound();
  const back=new URLSearchParams();for(const key of ["source","marketing","sort","per_page"] as const) if(raw[key]) back.set(key,raw[key]);if(raw.back_page)back.set("page",raw.back_page);
  try{parseContactsQuery(back);}catch{notFound();}
  const data=await demo.read({q:"",page:Number(page),perPage:25,anchor});if(!data.rows[0]) notFound();
  const manualSources=data.history.filter(event=>event.kind==="crm"&&event.source==="manual");
  const manualAnchor=anchor.startsWith("crm:") ? anchor : manualSources.length===1 ? manualSources[0].id : null;
  const target=parseManualAnchor(manualAnchor);
  const editor=target && parseManualEditor(await demo.readEditor(target.contact,target.point));
  const basePath="/dev/contacts-sql-1091";
  return <SyntheticShell><ContactsUnifiedDetail data={data} id={id} page={Number(page)} basePath={basePath}
    returnParams={back.toString()} saved={raw.saved==="1"} editor={editor && manualAnchor && <ContactEditor
      action={`${basePath}/create`} basePath={basePath} synthetic target={{...editor,token:demo.opaque(manualAnchor),mixed:data.rows[0].sources>1}} />} />
  </SyntheticShell>;
}
