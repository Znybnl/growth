import type { HistoryEvent,HistoryResult } from "@/lib/contacts-history-server";
import type { ContactsLoyaltySummary } from "@/lib/contacts-loyalty-summary-server";

/** Merge only complete bounded inputs; otherwise keep the existing partial view. */
export function mergeContactsLoyaltyHistory(base:HistoryResult,loyalty:ContactsLoyaltySummary,page:number,perPage:number):HistoryResult|null {
  if (loyalty.timelineIncomplete || base.historyTotal>100 || base.history.length!==base.historyTotal ||
      !Number.isInteger(page) || page<1 || !Number.isInteger(perPage) || perPage<1) return null;
  const extra:HistoryEvent[]=loyalty.events.map(event=>({id:event.id,kind:event.kind,source:"loyalty",
    firstName:null,email:null,createdAt:event.at,campaignTitle:null,contactPending:null,status:null,
    prizeLabel:event.reward,redeemedAt:null,historicalMarketingChoice:null,historicalChoiceAt:null,
    purpose:null,consentAction:null,noticeVersion:null,consentSource:null,recordedAt:null}));
  const items=[...base.history,...extra];
  if (new Set(items.map(item=>item.id)).size!==items.length || items.some(item=>!Number.isFinite(Date.parse(item.createdAt)))) return null;
  items.sort((a,b)=>Date.parse(b.createdAt)-Date.parse(a.createdAt) || b.id.localeCompare(a.id));
  return {...base,historyTotal:items.length,history:items.slice((page-1)*perPage,page*perPage)};
}
