import "server-only";
import { createHmac } from "node:crypto";
import type { HistoryQuery, HistoryResult } from "@/lib/contacts-history-server";
import { cookies } from "next/headers";
import { getAuthenticatedSession, type AuthenticatedMerchantRequest } from "@/lib/auth";
import { openContactsPrivateState, sealContactsPrivateState } from "@/lib/contacts-private-state-1091.mjs";

import { CLEAR_CONTACTS_SEARCH_COOKIE, CONTACTS_SEARCH_COOKIE } from "@/lib/contacts-search-cookie";

// Domain-separated HKDF derives an independent key from an existing server
// secret. Rotation invalidates these short-lived presentation tokens.
async function privateContext(sessionFromRequest?: AuthenticatedMerchantRequest["session"]) {
  const session=sessionFromRequest ?? await getAuthenticatedSession();
  const userId=session?.user.id, workspaceId=session?.workspace?.id, locationId=session?.activeLocationId;
  const root=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!userId || !workspaceId || !locationId || !root || Buffer.byteLength(root,'utf8') < 32) return null;
  return {secret:Buffer.from(root,'utf8'),context:{userId,workspaceId,locationId}};
}
// This private response validator only detects changes to information already
// authorized and displayed. It carries no source identifier or access proof.
export async function makeContactsDetailVersion(
  data: Pick<HistoryResult, "rows" | "loyaltyAvailable" | "partial">,
  session: AuthenticatedMerchantRequest["session"],
) {
  const state = await privateContext(session);
  if (!state) throw new Error("Contacts indisponibles");
  return createHmac("sha256", state.secret).update(JSON.stringify([
    "okado-contacts-detail-v1", state.context, session.user.role ?? null, data.rows, Boolean(data.loyaltyAvailable), Boolean(data.partial),
  ])).digest("base64url");
}

export async function makeContactsAnchors(values:string[], session?: AuthenticatedMerchantRequest["session"]) {
  const state=await privateContext(session);
  if (!state) throw new Error('Contacts indisponibles');
  return values.map(value=>`p1_${sealContactsPrivateState({...state,purpose:'anchor',value})}`);
}
export async function readContactsAnchor(token:string, session?: AuthenticatedMerchantRequest["session"]) {
  const state=await privateContext(session);
  if (!state || !token.startsWith('p1_')) return null;
  return openContactsPrivateState({...state,purpose:'anchor',token:token.slice(3)});
}
async function searchContext(sessionFromRequest?: AuthenticatedMerchantRequest["session"]) {
  const session = sessionFromRequest ?? await getAuthenticatedSession();
  if (!session) return null;
  const state = await privateContext(session);
  return state && { ...state, context: { ...state.context, userId: JSON.stringify([state.context.userId, session?.user.role ?? null]) } };
}

export async function readContactsSearch(session?: AuthenticatedMerchantRequest["session"]) {
  const token=(await cookies()).get(CONTACTS_SEARCH_COOKIE)?.value;
  if (!token) return '';
  const state=await searchContext(session);
  if (!state) return null;
  return openContactsPrivateState({...state,purpose:'search',token});
}
export async function makeContactsExportSelection(query: HistoryQuery, session: AuthenticatedMerchantRequest["session"]) {
  const state = await searchContext(session);
  if (!state) return null;
  const value = [query.source ?? "all", query.marketing ?? "all", query.sort ?? "recent", query.q].join("\n");
  return sealContactsPrivateState({ ...state, purpose: "export", value });
}

export async function readContactsExportSelection(token: string) {
  const state = await searchContext();
  if (!state) return null;
  const value = openContactsPrivateState({ ...state, purpose: "export", token });
  if (value === null) return null;
  const [source, marketing, sort, q, extra] = value.split("\n");
  if (extra !== undefined || q === undefined) return null;
  return new URLSearchParams({ source, marketing, sort, q });
}

export async function writeContactsSearch(value:string, session?: AuthenticatedMerchantRequest["session"]) {
  const state=await searchContext(session);
  if (!state) throw new Error('Contacts indisponibles');
  const store=await cookies();
  store.set(CONTACTS_SEARCH_COOKIE,sealContactsPrivateState({...state,purpose:'search',value}),{
    ...CLEAR_CONTACTS_SEARCH_COOKIE,secure:process.env.NODE_ENV==='production',maxAge:value ? 1800 : 0,
  });
}
