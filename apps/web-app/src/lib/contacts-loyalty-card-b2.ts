import type { HistoryEvent,HistoryResult } from "@/lib/contacts-history-server";
import type { ContactsLoyaltyProgram } from "@/lib/contacts-loyalty-summary-server";

type CardEventKind = "loyalty_card" | "loyalty_stamp" | "loyalty_reward" | "loyalty_redemption" | "consent";
const kinds = new Set<CardEventKind>(["loyalty_card","loyalty_stamp","loyalty_reward","loyalty_redemption","consent"]);
const actions = new Set(["granted","refused","withdrawn","opposed"]);
const cardPattern = /^loyalty:([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i;

export function readCardAnchor(anchor: string) {
  return cardPattern.exec(anchor)?.[1] ?? null;
}

function isProgram(value: unknown): value is ContactsLoyaltyProgram {
  if (!value || typeof value !== "object") return false;
  const p=value as ContactsLoyaltyProgram;
  return typeof p.active==="boolean" && Number.isSafeInteger(p.threshold) && p.threshold>=3 && p.threshold<=20 &&
    Number.isSafeInteger(p.stamps) && p.stamps>=0 && Number.isSafeInteger(p.availableRewards) && p.availableRewards>=0 &&
    typeof p.reward==="string" && p.reward.length<=1000;
}

export function parseProgramGroups(value: unknown): ContactsLoyaltyProgram[][] | null {
  if (!Array.isArray(value) || !value.every(group=>Array.isArray(group) && group.every(isProgram))) return null;
  return value;
}

export function parseLoyaltyDetail(value: unknown, anchor: string) {
  if (!value || typeof value!=="object") return null;
  const card=value as {email:string;createdAt:string;lastAt:string;cardOnly:boolean;historyTotal:number;programs:unknown;events:unknown[];marketing:unknown;marketingAt:unknown;marketingSource:unknown};
  if (typeof card.email!=="string" || card.email.length>320 || !Number.isFinite(Date.parse(card.createdAt)) ||
      !Number.isFinite(Date.parse(card.lastAt)) || typeof card.cardOnly!=="boolean" ||
      !Number.isSafeInteger(card.historyTotal) || card.historyTotal<0 || !Array.isArray(card.events)) return null;
  const programs=parseProgramGroups([card.programs])?.[0];
  if (!programs) return null;
  const history: HistoryEvent[]=[];
  for (const raw of card.events) {
    if (!raw || typeof raw!=="object") return null;
    const event=raw as {id:string;kind:CardEventKind;at:string;reward:string|null;consentAction?:string;consentSource?:string};
    if (typeof event.id!=="string" || !kinds.has(event.kind) || !Number.isFinite(Date.parse(event.at)) ||
        (event.reward!==null && (typeof event.reward!=="string" || event.reward.length>1000))) return null;
    if (event.kind === "consent" && !actions.has(event.consentAction ?? "")) return null;
    history.push({id:event.id,kind:event.kind,source:"loyalty",firstName:null,email:null,createdAt:event.at,
      campaignTitle:null,contactPending:null,status:null,prizeLabel:event.reward,redeemedAt:null,historicalMarketingChoice:null,
      historicalChoiceAt:null,purpose:event.kind === "consent" ? "marketing_email" : null,consentAction:event.consentAction ?? null,noticeVersion:null,
      consentSource:event.consentSource === "loyalty_card_signup" ? event.consentSource : null,recordedAt:null});
  }
  const marketing = card.marketing === "allowed" || card.marketing === "not_allowed" || card.marketing === "opposed"
    ? card.marketing : "unknown";
  const marketingAt = typeof card.marketingAt === "string" && Number.isFinite(Date.parse(card.marketingAt)) ? card.marketingAt : null;
  const marketingSource = card.marketingSource === "loyalty" || card.marketingSource === "crm" ? card.marketingSource : null;
  const data: HistoryResult = {
    authorized:true,crmIncomplete:false,historicalIncomplete:false,loyaltyAvailable:true,total:1,uniqueAddresses:1,
    sources:1,participations:0,history,historyTotal:card.historyTotal,rows:[{id:anchor,email:card.email,firstName:null,
      sources:1,sourceTypes:["loyalty"],marketing,marketingAt,marketingSource,prizeSources:0,participations:0,firstParticipationAt:null,
      lastParticipationAt:null,firstSourceAt:card.createdAt,lastSourceAt:card.lastAt,crmCreatedAt:card.createdAt,
      loyaltyPrograms:[programs]}],
  };
  return {data,programs,cardOnly:card.cardOnly};
}
