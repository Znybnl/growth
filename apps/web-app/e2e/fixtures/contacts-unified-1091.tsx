import { MerchantShell } from "@/components/merchant/merchant-shell";
import { ContactsUnifiedView } from "@/components/merchant/contacts-unified-view";
import { ContactsUnifiedDetail } from "@/components/merchant/contacts-unified-detail";
import type { HistoryQuery, HistoryResult } from "@/lib/contacts-history-server";
import type { Merchant } from "@/lib/types";

const merchant:Merchant={id:"site-demo",workspaceId:"demo",companyName:"Maison Démo",logoText:"Maison Démo",industry:"Commerce",createdAt:"2026-01-01T00:00:00Z",onboardingCompleted:true};
const user={id:"owner-demo",merchantId:"site-demo",role:"owner" as const,firstName:"Camille",lastName:"Démo",email:"fixture@example.test",password:"",createdAt:merchant.createdAt};
const rows:HistoryResult["rows"]=[
 {id:"legacy:fixture-a",email:"client@example.test",firstName:"Jean",sources:4,sourceTypes:["game","manual"],marketing:"opposed",prizeSources:2,participations:4,firstParticipationAt:"2026-01-01T10:00:00Z",lastParticipationAt:"2026-04-01T10:00:00Z",firstSourceAt:"2026-01-01T10:00:00Z",lastSourceAt:"2026-04-01T10:00:00Z"},
 {id:"legacy:fixture-b",email:"autre@example.test",firstName:"Alice",sources:1,sourceTypes:["game"],marketing:"unknown",prizeSources:0,participations:1,firstParticipationAt:"2026-02-01T10:00:00Z",lastParticipationAt:"2026-02-01T10:00:00Z",firstSourceAt:"2026-02-01T10:00:00Z",lastSourceAt:"2026-02-01T10:00:00Z"},
];
export function ContactsUnifiedFixture({query,partial=false,detail=false,row="a",long=false,loyalty=false,consents=false}:{query:HistoryQuery;partial?:boolean;detail?:boolean;row?:"a"|"b";long?:boolean;loyalty?:boolean;consents?:boolean}) {
 const fixtureRows=long?[...rows,{...rows[0],id:"legacy:fixture-long",firstName:"NomFictifSansEspaces".repeat(8),email:`${"adresse".repeat(18)}@example.test`}]:rows;
 const consentRows: HistoryResult["rows"] = consents ? [...fixtureRows, {
   ...rows[1],id:"legacy:fixture-c",firstName:"Sophie",email:"sophie@example.test",
   sources:1,sourceTypes:["loyalty"],participations:0,firstParticipationAt:null,lastParticipationAt:null,
   marketing:"allowed",marketingAt:"2026-04-04T10:00:00Z",marketingSource:"loyalty",
 }] : fixtureRows;
 const matched=consentRows.filter(row=>!query.q || `${row.email} ${row.firstName} ${row.firstName==="Jean"?"Jean-Pierre":""}`.toLowerCase().includes(query.q.toLowerCase()));
 const data:HistoryResult={authorized:true,crmIncomplete:false,historicalIncomplete:false,total:matched.length,uniqueAddresses:matched.length,sources:matched.reduce((n,r)=>n+r.sources,0),participations:matched.reduce((n,r)=>n+r.participations,0),rows:matched,history:[],historyTotal:0,partial,crmAvailable:!partial};
 if (detail) {
   const common={email:"client@example.test",campaignTitle:"Jeu de printemps",contactPending:false,status:"redeemed",prizeLabel:"Cadeau fictif",redeemedAt:"2026-04-02T10:00:00Z",historicalMarketingChoice:false,historicalChoiceAt:"2026-04-01T10:00:00Z",purpose:null,consentAction:null,noticeVersion:null,consentSource:null,recordedAt:null};
   data.rows=[rows[0]];
   data.history=[{...common,id:"legacy:fixture-a",kind:"legacy",source:"game",firstName:"Jean",createdAt:"2026-04-01T10:00:00Z"},{...common,id:"reward-email:fixture",kind:"email",source:"email",firstName:null,email:null,prizeLabel:null,redeemedAt:null,status:"sent",createdAt:"2026-03-01T10:00:00Z"},{...common,id:"legacy:fixture-old",kind:"legacy",source:"game",firstName:"Jean-Pierre",createdAt:"2026-02-01T10:00:00Z"}];
   if (consents) {
     data.rows=[{...rows[0],marketing:"not_allowed",marketingAt:"2026-04-05T10:00:00Z",marketingSource:"loyalty"}];
     data.history=[
       {...common,id:"consent:fixture-withdrawal",kind:"consent",source:"loyalty",firstName:null,email:null,campaignTitle:null,
         prizeLabel:null,redeemedAt:null,consentAction:"withdrawn",consentSource:"loyalty_card_preferences",createdAt:"2026-04-05T10:00:00Z"},
       {...common,id:"legacy:fixture-opt-in",kind:"legacy",source:"game",firstName:null,prizeLabel:null,redeemedAt:null,
         historicalMarketingChoice:true,consentSource:"game",createdAt:"2026-04-01T10:00:00Z"},
       ...data.history];
   }
   data.historyTotal=data.history.length;
   if (row === "b") {
     data.rows=[rows[1]];
     data.history=[{...common,id:"legacy:fixture-b",kind:"legacy",source:"game",firstName:"Alice",email:"autre@example.test",prizeLabel:null,redeemedAt:null,status:"lost",createdAt:"2026-02-01T10:00:00Z"}];
     data.historyTotal=1;
   }
   if (loyalty) {
     data.history=[{...common,id:"loyalty-redemption:fixture",kind:"loyalty_redemption",source:"loyalty",firstName:null,email:null,campaignTitle:null,prizeLabel:"Récompense fictive",redeemedAt:null,status:null,createdAt:"2026-04-03T10:00:00Z"},
       {...common,id:"loyalty-reward:fixture",kind:"loyalty_reward",source:"loyalty",firstName:null,email:null,campaignTitle:null,prizeLabel:"Récompense fictive",redeemedAt:null,status:null,createdAt:"2026-04-02T10:00:00Z"},
       {...common,id:"loyalty-stamp:fixture",kind:"loyalty_stamp",source:"loyalty",firstName:null,email:null,campaignTitle:null,prizeLabel:null,redeemedAt:null,status:null,createdAt:"2026-04-01T11:00:00Z"},...data.history];
     data.historyTotal=data.history.length;
   }
 }
 return <MerchantShell merchant={merchant} user={user} locations={[{merchant,role:"owner"}]} activeLocationId={merchant.id} isSaasAdmin={false} contactsVisible><div className="mb-4 rounded border border-amber-300 bg-amber-50 p-3 text-sm">{consents ? "Données fictives" : "Démonstration locale : données fictives. La recherche et les fiches sont simulées ; les actions d’ajout et d’export ne sont pas reliées."}</div>{detail?<ContactsUnifiedDetail data={data} id={`legacy:fixture-${row}`} page={1} basePath="/dev/contacts-unified-1091" loyalty={loyalty?{programs:[{active:true,threshold:3,stamps:2,reward:"Récompense fictive",availableRewards:1}],timelineIncomplete:false,events:[]}:null} />:<ContactsUnifiedView data={data} query={query} canManage canExport canLegacyExport={!consents} canCrmExport={!consents} exportPath={consents ? "/dev/contacts-unified-1091" : undefined} basePath="/dev/contacts-unified-1091" detailHref={contact=>`/dev/contacts-unified-1091?view=detail&row=${contact.id.endsWith('-b')?'b':'a'}`} />}</MerchantShell>;
}
