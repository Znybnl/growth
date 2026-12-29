import "server-only";
import { createHash } from "node:crypto";
import { getSupabaseAdmin } from "@/lib/supabase";
import { loyaltyEnabled, readLoyaltySession } from "@/lib/loyalty-identity-server";
import { digestLoyaltySessionToken } from "@/lib/loyalty-identity-crypto";
import { isOwnedMerchantImageUrl } from "@/lib/merchant-image-storage";
import { walletBadge } from "@/lib/apple-wallet-service";
import { googleWalletCheckoutConfiguration } from "@/lib/google-wallet-checkout-server";
import { prepareGoogleWalletMaterial, recoverGoogleWalletMaterial, type GoogleWalletEnvelope } from "@/lib/google-wallet-keyring";
import { googleWalletAuth, googleWalletCredentialsAvailable } from "@/lib/google-wallet-auth-server";
import { createGoogleWalletClient, createGoogleWalletSaveUrl, loyaltyClass, loyaltyObject } from "@/lib/google-wallet-adapter";
import { googleRotatingBarcode } from "@/lib/google-wallet-rotating";
import { googleProjectionFromShared } from "@/lib/google-wallet-common-bridge";
import type { WalletPassProjection } from "@/lib/wallet-pass-projection";
import { savedGoogleWalletObject } from "@/lib/google-wallet-view-status";

type Option={programId:string;merchantId:string;name:string;logoUrl:string};
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function googleWalletBadge() { return walletBadge(process.env.GOOGLE_WALLET_BADGE_SVG_BASE64 || ""); }
function configuration() {
 if (!loyaltyEnabled() || process.env.OKADO_LOYALTY_CHECKOUT_ENABLED!=="true" || process.env.OKADO_LOYALTY_GOOGLE_WALLET_ENABLED!=="true" || !process.env.OKADO_GOOGLE_WALLET_VALIDATOR_DATABASE_URL || !googleWalletBadge()) throw new Error("Wallet unavailable");
 const checkout=googleWalletCheckoutConfiguration();
 const issuer=process.env.GOOGLE_WALLET_ISSUER_ID || "", email=process.env.GOOGLE_WALLET_ISSUER_EMAIL || "";
 const origins:unknown=JSON.parse(process.env.GOOGLE_WALLET_ORIGINS || "null");
 if (!/^\d+$/.test(issuer) || !/^[^\s@]+@[^\s@]+$/.test(email) || !googleWalletCredentialsAvailable(email) || !Array.isArray(origins) || !origins.length || origins.some(value=>{try {const u=new URL(value);return typeof value!=="string"||u.protocol!=="https:"||u.origin!==value;}catch{return true;}})) throw new Error("Wallet unavailable");
 return {...checkout,issuer,email,origins:origins as string[]};
}
export function googleWalletConfigured() { try {configuration(); return true;} catch {return false;} }
export async function googleWalletOptions(scope:string,token:string):Promise<Option[]|null> {
 if(!googleWalletConfigured()) return [];
 let digest:string; try {digest=digestLoyaltySessionToken(token);} catch {return null;}
 const {data,error}=await getSupabaseAdmin().rpc("apple_wallet_programs_1076",{p_scope:scope,p_session:digest});
 if(error) throw new Error("Wallet unavailable");
 if(data===null) return null;
 if(!Array.isArray(data)) throw new Error("Wallet unavailable");
 return data.filter((v):v is Option=>!!v && typeof v.programId==="string" && uuid.test(v.programId) && typeof v.merchantId==="string" && typeof v.name==="string" && !!v.name.trim() && v.name.length<=100 && typeof v.logoUrl==="string" && isOwnedMerchantImageUrl(v.logoUrl,v.merchantId));
}
/** Read an already issued association only; never issue or update a Wallet object. */
export async function googleWalletViewStatus(scope:string,token:string,programId:string):Promise<{url:string}|null> {
 try {
  const config=configuration(); if(!uuid.test(programId)) return null;
  const session=await readLoyaltySession(scope,token); if(!session) return null;
  const options=await googleWalletOptions(scope,token); if(!options?.some(v=>v.programId===programId)) return null;
  const digest=digestLoyaltySessionToken(token), db=getSupabaseAdmin();
  const result=await db.rpc("google_wallet_view_lookup",{p_workspace:session.workspace_id,p_scope:scope,p_session:digest,p_program:programId});
  if(result.error || typeof result.data!=="string" || !/^[0-9a-f]{64}$/.test(result.data)) return null;
  const objectId=`${config.issuer}.${result.data}`;
  if(await savedGoogleWalletObject(objectId,googleWalletAuth())!==true) return null;
  // Recheck the session and association after the external request.
  const again=await db.rpc("google_wallet_view_lookup",{p_workspace:session.workspace_id,p_scope:scope,p_session:digest,p_program:programId});
  if(again.error || again.data!==result.data) return null;
  return {url:`https://pay.google.com/gp/v/object/${objectId}`};
 } catch {return null;}
}
export async function issueGoogleWalletLink(scope:string,token:string,programId:string):Promise<string|null> {
 const config=configuration();
 if(!uuid.test(programId)) return null;
 const session=await readLoyaltySession(scope,token); if(!session) return null;
 const brand=(await googleWalletOptions(scope,token))?.find(v=>v.programId===programId); if(!brand) return null;
 const digest=digestLoyaltySessionToken(token), scoped={workspace:session.workspace_id,scope,program:programId};
 const candidate=prepareGoogleWalletMaterial(scoped,config.keyring), db=getSupabaseAdmin();
 const result=await db.rpc("google_wallet_customer_material_1077",{p_workspace:scoped.workspace,p_scope:scope,p_session:digest,p_program:programId,p_digest:candidate.referenceDigest,p_version:candidate.version,p_reference:candidate.encryptedReference,p_secret:candidate.encryptedSecret});
 if(result.error) throw new Error("Wallet unavailable");
 if(!result.data) return null;
 const stored=result.data as GoogleWalletEnvelope & {projection:WalletPassProjection};
 const material=recoverGoogleWalletMaterial(scoped,stored,config.keyring);
 const projection=googleProjectionFromShared({version:"1",card:stored.projection});
 const classId=`${config.issuer}.${createHash("sha256").update(JSON.stringify([scoped.workspace,scope,programId])).digest("hex")}`;
 const objectId=`${config.issuer}.${stored.referenceDigest}`;
 const auth=googleWalletAuth(), client=createGoogleWalletClient(auth);
 const classBody=loyaltyClass({id:classId,issuerName:brand.name,programName:brand.name,logoUrl:brand.logoUrl});
 const ensureClass=await client.classExists(classId);
 if(!ensureClass.ok) {
  if(ensureClass.status!==404) throw new Error("Wallet unavailable");
  const created=await client.insertClass(classBody);
  if(!created.ok && !(created.status===409 || created.ambiguous) ) throw new Error("Wallet unavailable");
  if(!created.ok && !(await client.classExists(classId)).ok) throw new Error("Wallet unavailable");
 }
 const present=await client.objectExists(objectId);
 if(!present.ok) {
  if(present.status!==404) throw new Error("Wallet unavailable");
  const created=await client.insertObject(loyaltyObject({id:objectId,classId,rotatingBarcode:googleRotatingBarcode(material.reference,material.secretHex,config.policy),projection}));
  if(!created.ok && !(created.status===409 || created.ambiguous)) throw new Error("Wallet unavailable");
  if(!created.ok) {
   if(!(await client.objectExists(objectId)).ok || !(await client.updateObject(objectId,projection)).ok) throw new Error("Wallet unavailable");
  }
 } else if(!(await client.updateObject(objectId,projection)).ok) throw new Error("Wallet unavailable");
 const read=await db.rpc("wallet_read_1076",{p_workspace:scoped.workspace,p_scope:scope,p_program:programId,p_provider:"google",p_digest:stored.referenceDigest,p_session_digest:digest});
 if(read.error) throw new Error("Wallet unavailable"); if(!read.data) return null;
 return createGoogleWalletSaveUrl({objectId,issuerEmail:config.email,origins:config.origins,issuedAt:Math.floor(Date.now()/1000)},auth);
}
