import "server-only";
import { getSupabaseAdmin } from "@/lib/supabase";
import { loyaltyEnabled, readLoyaltySession } from "@/lib/loyalty-identity-server";
import { digestLoyaltySessionToken } from "@/lib/loyalty-identity-crypto";
import { getMerchantPosterLogoDataUrl, isOwnedMerchantImageUrl } from "@/lib/merchant-image-storage";
import { applePassConfiguration, createAppleWalletPass } from "@/lib/apple-wallet-pass-server";
import { appleReferenceKeyring, prepareAppleReference, recoverAppleReference } from "@/lib/apple-wallet-reference";
import type { WalletPassProjection } from "@/lib/wallet-pass-projection";
import { appleUpdateConfiguration, appleUpdateForCard } from "@/lib/apple-wallet-update-server";

type Option = { programId: string; merchantId: string; name: string; logoUrl: string };
const uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** The asset is supplied by the account owner under Apple's artwork licence.
 * It is never recreated or modified by the application. */
export function walletBadge(encoded: string): string | null {
  if (!encoded || encoded.length>100_000 || !/^[A-Za-z0-9+/]+={0,2}$/.test(encoded)) return null;
  const bytes=Buffer.from(encoded,"base64");
  if (!bytes.length || bytes.toString("base64")!==encoded) return null;
  const svg=bytes.toString("utf8");
  if (!/<svg[\s>]/i.test(svg) || !/<\/svg\s*>/i.test(svg) || /<!DOCTYPE|<\s*(script|foreignObject|iframe|object|embed)\b|\bon\w+\s*=|(?:href|src)\s*=\s*["']\s*(?:https?:|\/\/|data:)|url\(\s*["']?\s*(?:https?:|\/\/|data:)/i.test(svg)) return null;
  return `data:image/svg+xml;base64,${encoded}`;
}

export function appleWalletBadge(): string | null { return walletBadge(process.env.APPLE_WALLET_BADGE_SVG_BASE64 || ""); }

export function appleWalletConfigured() {
  if (process.env.OKADO_LOYALTY_APPLE_WALLET_ENABLED!=="true" || process.env.OKADO_LOYALTY_CHECKOUT_ENABLED!=="true" || !loyaltyEnabled()) return false;
  try { applePassConfiguration(process.env); appleReferenceKeyring(process.env); if (process.env.OKADO_LOYALTY_APPLE_WALLET_UPDATES_ENABLED==="true") appleUpdateConfiguration(); return !!appleWalletBadge(); } catch { return false; }
}

export async function appleWalletOptions(scope: string, token: string): Promise<Option[] | null> {
  if (!appleWalletConfigured()) return [];
  let digest: string;
  try { digest=digestLoyaltySessionToken(token); } catch { return null; }
  const {data,error}=await getSupabaseAdmin().rpc("apple_wallet_programs_1076",{p_scope:scope,p_session:digest});
  if (error) throw new Error("Carte Wallet indisponible");
  if (data===null) return null;
  if (!Array.isArray(data)) throw new Error("Carte Wallet indisponible");
  return data.filter((item): item is Option => !!item && typeof item.programId==="string" && uuid.test(item.programId) &&
    typeof item.merchantId==="string" && typeof item.name==="string" && !!item.name.trim() && item.name.length<=100 && typeof item.logoUrl==="string" && isOwnedMerchantImageUrl(item.logoUrl,item.merchantId));
}

export async function issueAppleWalletPass(scope: string, token: string, programId: string): Promise<Buffer | null> {
  if (!appleWalletConfigured() || !uuid.test(programId)) return null;
  const session=await readLoyaltySession(scope,token);
  if (!session) return null;
  const options=await appleWalletOptions(scope,token);
  const brand=options?.find(option=>option.programId===programId);
  if (!brand) return null;
  const keys=appleReferenceKeyring(process.env), config=applePassConfiguration(process.env);
  const scoped={workspaceId:session.workspace_id,scopeId:scope,programId};
  const candidate=prepareAppleReference(scoped,keys), sessionDigest=digestLoyaltySessionToken(token);
  const db=getSupabaseAdmin();
  const {data,error}=await db.rpc("apple_wallet_material_1076",{p_workspace:session.workspace_id,p_scope:scope,p_session:sessionDigest,p_program:programId,p_digest:candidate.referenceDigest,p_version:candidate.keyVersion,p_ciphertext:candidate.ciphertext});
  if (error) throw new Error("Carte Wallet indisponible");
  if (!data || typeof data.cardId!=="string" || typeof data.referenceDigest!=="string" || typeof data.keyVersion!=="string" || typeof data.ciphertext!=="string") return null;
  const reference=recoverAppleReference(scoped,data,keys);
  const logo=await getMerchantPosterLogoDataUrl(brand.logoUrl,brand.merchantId);
  if (!logo.startsWith("data:image/png;base64,")) throw new Error("Carte Wallet indisponible");
  // Recheck the authorized live projection after external storage access.
  const current=await db.rpc("wallet_read_1076",{p_workspace:session.workspace_id,p_scope:scope,p_program:programId,p_provider:"apple",p_digest:data.referenceDigest,p_session_digest:sessionDigest});
  if (current.error) throw new Error("Carte Wallet indisponible");
  if (!current.data) return null;
  const update=process.env.OKADO_LOYALTY_APPLE_WALLET_UPDATES_ENABLED==="true" ? await appleUpdateForCard(data.cardId) : undefined;
  const pass=await createAppleWalletPass({ association:{id:data.cardId,workspaceId:session.workspace_id,scopeId:scope,provider:"apple",referenceDigest:data.referenceDigest,active:true},
    brand:{workspaceId:session.workspace_id,scopeId:scope,name:brand.name,logoImage:Buffer.from(logo.slice("data:image/png;base64,".length),"base64"),backgroundColor:"#611f69",foregroundColor:"#ffffff"},
    projection:{workspaceId:session.workspace_id,scopeId:scope,card:current.data as WalletPassProjection},reference,update },config);
  const recheck=await db.rpc("wallet_read_1076",{p_workspace:session.workspace_id,p_scope:scope,p_program:programId,p_provider:"apple",p_digest:data.referenceDigest,p_session_digest:sessionDigest});
  if (recheck.error) throw new Error("Carte Wallet indisponible");
  return recheck.data ? pass : null;
}
