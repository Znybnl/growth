import { notFound } from "next/navigation";
import { ContactsUnifiedDetail } from "@/components/merchant/contacts-unified-detail";
import { ContactEditor } from "@/components/merchant/contact-editor";
import { parseManualAnchor,parseManualEditor } from "@/lib/contacts-manual-b2";
import { parseLoyaltyDetail,readCardAnchor } from "@/lib/contacts-loyalty-card-b2";
import { readHistoryFilter } from "@/lib/contacts-history-filters";
import { parseContactsQuery } from "@/lib/contacts-query.mjs";
import { syntheticDemo1091 } from "@/lib/contacts-pglite-demo-server";
import { SyntheticShell } from "../synthetic-shell";

export const dynamic="force-dynamic";
export default async function Page({params,searchParams}:{params:Promise<{id:string}>;searchParams:Promise<{page?:string;source?:string;marketing?:string;sort?:string;back_page?:string;per_page?:string;saved?:string;event?:string;back_row?:string;live?:string}>}) {
  if(process.env.NODE_ENV!=="development") notFound();
  const {id}=await params,raw=await searchParams,demo=await syntheticDemo1091(),anchor=demo.anchor(id);
  if(!anchor) notFound();
  if(Object.keys(raw).some(key=>!["page","source","marketing","sort","back_page","per_page","saved","event","back_row","live"].includes(key)) ||
     (raw.saved!==undefined && raw.saved!=="1") || (raw.live!==undefined && raw.live!=="1")) notFound();
  const page=raw.page??"1",event=readHistoryFilter(raw.event),returnRow=raw.back_row;
  if(!/^[1-9]\d{0,4}$/.test(page)||!event||(returnRow!==undefined && (typeof returnRow!=="string" || !/^[1-9]\d{0,2}$/.test(returnRow)))) notFound();
  const back=new URLSearchParams();for(const key of ["source","marketing","sort","per_page"] as const) if(raw[key]) back.set(key,raw[key]);if(raw.back_page)back.set("page",raw.back_page);
  try{parseContactsQuery(back);}catch{notFound();}
  if(raw.live==="1") back.set("live","1");
  const basePath="/dev/contacts-sql-1091";
  const cardAnchor=readCardAnchor(anchor);
  if (cardAnchor) {
    const card=parseLoyaltyDetail(await demo.readCard(cardAnchor,Number(page),25),anchor);
    if (!card?.cardOnly) notFound();
    const matching=event==="all" || event==="loyalty";
    const cardData={...card.data,detailFilters:true,...(!matching && {history:[],historyTotal:0})};
    return <SyntheticShell><ContactsUnifiedDetail data={cardData} id={id} page={Number(page)} basePath={basePath}
      returnParams={back.toString()} returnRow={returnRow} event={event} historyVersion={raw.live === "1" ? '"synthetic-fixture"' : undefined} /></SyntheticShell>;
  }
  const data=await demo.read({q:"",page:Number(page),perPage:25,anchor,event});if(!data.rows[0]) notFound();
  const manualSources=data.manualAnchors??[];
  const manualAnchor=anchor.startsWith("crm:") ? anchor : manualSources.length===1 ? manualSources[0] : null;
  const target=parseManualAnchor(manualAnchor);
  const editor=target && parseManualEditor(await demo.readEditor(target.contact,target.point));
  const returnToList=new URLSearchParams(back);
  if(returnToList.has("page")) {returnToList.set("back_page",returnToList.get("page")!);returnToList.delete("page");}
  if(returnRow) returnToList.set("back_row",returnRow);
  const action=editor && manualAnchor ? <ContactEditor action={`${basePath}/create`} basePath={basePath}
    synthetic returnParams={returnToList.toString()} target={{...editor,token:demo.opaque(manualAnchor),
      mixed:data.rows[0].sources>1 || data.rows[0].sourceTypes.includes("loyalty")}} />
    : manualSources.length===0 && data.rows[0].sourceTypes.includes("game") ? <>
      <span className="text-sm text-ash">Lecture seule</span><ContactEditor action={`${basePath}/create`} basePath={basePath} synthetic
        prefillEmail={data.rows[0].email??undefined} returnParams={returnToList.toString()} />
    </> : undefined;
  return <SyntheticShell><ContactsUnifiedDetail data={data} id={id} page={Number(page)} basePath={basePath}
    returnParams={back.toString()} returnRow={returnRow} event={event} saved={raw.saved==="1"} editor={action} historyVersion={raw.live === "1" ? '"synthetic-fixture"' : undefined} />
  </SyntheticShell>;
}
