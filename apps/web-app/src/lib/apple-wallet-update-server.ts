import "server-only";
import { getSupabaseAdmin } from "@/lib/supabase";
import { applePassConfiguration, createAppleWalletPass } from "@/lib/apple-wallet-pass-server";
import { appleServiceKeys, appleServiceToken, verifyAppleServiceToken } from "@/lib/apple-wallet-service-auth";
import { appleReferenceKeyring, recoverAppleReference } from "@/lib/apple-wallet-reference";
import { appleDeviceDigest, encryptApplePushToken } from "@/lib/apple-wallet-device";
import { getMerchantPosterLogoDataUrl, isOwnedMerchantImageUrl } from "@/lib/merchant-image-storage";
import type { WalletPassProjection } from "@/lib/wallet-pass-projection";

type Card={cardId:string; workspaceId:string; scopeId:string; programId:string; referenceDigest:string; referenceKeyVersion:string; referenceCiphertext:string; serviceKeyVersion:string; revision:string; updatedAt:string; projection:WalletPassProjection; merchantId:string; name:string; logoUrl:string};
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function appleUpdateConfiguration() {
  if (process.env.OKADO_LOYALTY_APPLE_WALLET_UPDATES_ENABLED!=="true") throw new Error("Apple Wallet service unavailable");
  const config=applePassConfiguration(process.env), keys=appleServiceKeys(process.env);
  appleReferenceKeyring(process.env);
  const url=new URL(process.env.APPLE_WALLET_WEB_SERVICE_URL || "");
  if (url.protocol!=="https:" || url.username || url.password || url.search || url.hash) throw new Error("Apple Wallet service unavailable");
  // Fail closed on missing device or push-token keys before distributing a pass.
  const digest=appleDeviceDigest("synthetic-configuration-check",process.env);
  encryptApplePushToken("00000000-0000-4000-8000-000000000001",digest,"synthetic-token-123456",process.env);
  return {config,keys,webServiceURL:url.toString().replace(/\/$/,"")};
}

export async function appleUpdateForCard(cardId:string) {
  const {keys,webServiceURL}=appleUpdateConfiguration();
  if (!uuid.test(cardId)) throw new Error("Apple Wallet service unavailable");
  const {data,error}=await getSupabaseAdmin().rpc("apple_wallet_service_ensure_1076",{p_card:cardId,p_key_version:keys.activeVersion});
  if (error || typeof data!=="string") throw new Error("Apple Wallet service unavailable");
  return {webServiceURL,authenticationToken:appleServiceToken(cardId,data,keys)};
}

async function cardBySerial(serial:string):Promise<Card|null> {
  if (!uuid.test(serial)) return null;
  const {data,error}=await getSupabaseAdmin().rpc("apple_wallet_service_read_1076",{p_card:serial});
  if (error) throw new Error("Apple Wallet service unavailable");
  return data as Card | null;
}

async function authorizedCard(passType:string,serial:string,authorization:string|null):Promise<Card|null> {
  const {config,keys}=appleUpdateConfiguration();
  if (passType!==config.passTypeIdentifier || !uuid.test(serial)) return null;
  // Verify the self-describing key version before hitting the database; the
  // persisted version is checked again after loading the association.
  const version=/^ApplePass ([A-Za-z0-9_-]{1,32})\./.exec(authorization || "")?.[1] || "";
  if (!verifyAppleServiceToken(serial,authorization,version,keys)) return null;
  const card=await cardBySerial(serial);
  return card && verifyAppleServiceToken(serial,authorization,card.serviceKeyVersion,keys) ? card : null;
}

export async function appleRegistration(passType:string,serial:string,device:string,authorization:string|null,pushToken:string|null) {
  if (pushToken===null) {
    const {config,keys}=appleUpdateConfiguration(), version=/^ApplePass ([A-Za-z0-9_-]{1,32})\./.exec(authorization || "")?.[1] || "";
    if (passType!==config.passTypeIdentifier || !verifyAppleServiceToken(serial,authorization,version,keys)) return 401;
    const digest=appleDeviceDigest(device,process.env);
    const {data,error}=await getSupabaseAdmin().rpc("apple_wallet_registration_1076",{p_card:serial,p_device:digest,p_version:version,p_ciphertext:null,p_delete:true});
    if (error) throw new Error("Apple Wallet service unavailable");
    return data===1 ? 200 : 401;
  }
  const card=await authorizedCard(passType,serial,authorization);
  if (!card) return 401;
  const digest=appleDeviceDigest(device,process.env);
  const material=encryptApplePushToken(card.cardId,digest,pushToken,process.env);
  const {data,error}=await getSupabaseAdmin().rpc("apple_wallet_registration_1076",{p_card:card.cardId,p_device:digest,p_version:material.keyVersion,p_ciphertext:material.ciphertext,p_delete:false});
  if (error) throw new Error("Apple Wallet service unavailable");
  return data===2 ? 201 : data===1 ? 200 : 401;
}

export async function appleChanged(passType:string,device:string,since:string|null) {
  const {config}=appleUpdateConfiguration();
  if (passType!==config.passTypeIdentifier || (since!==null && !/^(0|[1-9][0-9]{0,18})$/.test(since)) || (since!==null && since.length===19 && since>"9223372036854775807")) return null;
  const digest=appleDeviceDigest(device,process.env);
  const {data,error}=await getSupabaseAdmin().rpc("apple_wallet_changed_1076",{p_device:digest,p_since:since || "0"});
  if (error) throw new Error("Apple Wallet service unavailable");
  return data as {serialNumbers:string[];lastUpdated:string}|null;
}

export async function appleUpdatedPass(passType:string,serial:string,authorization:string|null,ifModifiedSince:string|null) {
  const card=await authorizedCard(passType,serial,authorization);
  if (!card) return {status:401 as const};
  const {config,keys,webServiceURL}=appleUpdateConfiguration();
  if (!isOwnedMerchantImageUrl(card.logoUrl,card.merchantId)) return {status:401 as const};
  const reference=recoverAppleReference({workspaceId:card.workspaceId,scopeId:card.scopeId,programId:card.programId},
    {keyVersion:card.referenceKeyVersion,referenceDigest:card.referenceDigest,ciphertext:card.referenceCiphertext},appleReferenceKeyring(process.env));
  const logo=await getMerchantPosterLogoDataUrl(card.logoUrl,card.merchantId);
  if (!logo.startsWith("data:image/png;base64,")) throw new Error("Apple Wallet service unavailable");
  const pass=await createAppleWalletPass({association:{id:card.cardId,workspaceId:card.workspaceId,scopeId:card.scopeId,provider:"apple",referenceDigest:card.referenceDigest,active:true},
    brand:{workspaceId:card.workspaceId,scopeId:card.scopeId,name:card.name,logoImage:Buffer.from(logo.slice("data:image/png;base64,".length),"base64"),backgroundColor:"#611f69",foregroundColor:"#ffffff"},
    projection:{workspaceId:card.workspaceId,scopeId:card.scopeId,card:card.projection},reference,
    update:{webServiceURL,authenticationToken:appleServiceToken(card.cardId,card.serviceKeyVersion,keys)}},config);
  const current=await authorizedCard(passType,serial,authorization);
  if (!current) return {status:401 as const};
  if (current.revision!==card.revision) throw new Error("Apple Wallet service unavailable");
  const modified=new Date(card.updatedAt);
  if (!Number.isFinite(modified.valueOf())) throw new Error("Apple Wallet service unavailable");
  const since=ifModifiedSince ? Date.parse(ifModifiedSince) : NaN;
  if (Number.isFinite(since) && modified.valueOf()<=since) return {status:304 as const,modified};
  return {status:200 as const,pass,modified};
}
