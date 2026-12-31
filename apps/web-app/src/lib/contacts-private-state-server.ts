import "server-only";
import { cookies } from "next/headers";
import { getAuthenticatedSession, type AuthenticatedMerchantRequest } from "@/lib/auth";
import { openContactsPrivateState, sealContactsPrivateState } from "@/lib/contacts-private-state-1091.mjs";

const cookieName = "okado_contacts_search_v1";

// Domain-separated HKDF derives an independent key from an existing server
// secret. Rotation invalidates these short-lived presentation tokens.
async function privateContext(sessionFromRequest?: AuthenticatedMerchantRequest["session"]) {
  const session=sessionFromRequest ?? await getAuthenticatedSession();
  const userId=session?.user.id, workspaceId=session?.workspace?.id, locationId=session?.activeLocationId;
  const root=process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!userId || !workspaceId || !locationId || !root || Buffer.byteLength(root,'utf8') < 32) return null;
  return {secret:Buffer.from(root,'utf8'),context:{userId,workspaceId,locationId}};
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
export async function readContactsSearch(session?: AuthenticatedMerchantRequest["session"]) {
  const token=(await cookies()).get(cookieName)?.value;
  if (!token) return '';
  const state=await privateContext(session);
  if (!state) return null;
  return openContactsPrivateState({...state,purpose:'search',token});
}
export async function writeContactsSearch(value:string, session?: AuthenticatedMerchantRequest["session"]) {
  const state=await privateContext(session);
  if (!state) throw new Error('Contacts indisponibles');
  const store=await cookies();
  store.set(cookieName,sealContactsPrivateState({...state,purpose:'search',value}),{
    httpOnly:true,secure:process.env.NODE_ENV==='production',sameSite:'lax',path:'/contacts',maxAge:value ? 1800 : 0,
  });
}
