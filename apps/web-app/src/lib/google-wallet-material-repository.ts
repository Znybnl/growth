import type { GoogleWalletEnvelope, GoogleWalletScope } from "@/lib/google-wallet-keyring";

type Rpc = (name: "google_wallet_issue_1077" | "google_wallet_replace_1077" | "google_wallet_material_read_1077", args: Record<string, string | null>) => Promise<{data: unknown; error: unknown}>;
type Context = GoogleWalletScope & {sessionDigest: string};
const digest = /^[0-9a-f]{64}$/;
function base(c: Context) {
 if (!c.workspace || !c.scope || !c.program || !digest.test(c.sessionDigest)) throw new Error("Wallet unavailable");
 return {p_workspace:c.workspace,p_scope:c.scope,p_session_digest:c.sessionDigest,p_program:c.program};
}
function params(e: GoogleWalletEnvelope) {return {p_key_version:e.version,p_reference:e.encryptedReference,p_secret:e.encryptedSecret};}
/** Call only on a trusted server after enforcing the disabled-by-default flag. */
export function googleWalletMaterialRepository(rpc: Rpc, context: Context) {
 return {
  async issue(e: GoogleWalletEnvelope): Promise<string | null> {
   if (!digest.test(e.referenceDigest)) return null;
   try {const r=await rpc("google_wallet_issue_1077",{...base(context),p_digest:e.referenceDigest,...params(e)}); return !r.error && typeof r.data === "string" ? r.data : null;} catch {return null;}
  },
  async replace(oldDigest: string, next: GoogleWalletEnvelope | null): Promise<string | null> {
   if (!digest.test(oldDigest) || (next && !digest.test(next.referenceDigest))) return null;
   try {const r=await rpc("google_wallet_replace_1077",{...base(context),p_old_digest:oldDigest,p_new_digest:next?.referenceDigest ?? null,p_key_version:next?.version ?? null,p_reference:next?.encryptedReference ?? null,p_secret:next?.encryptedSecret ?? null}); return !r.error && typeof r.data === "string" ? r.data : null;} catch {return null;}
  },
  async read(referenceDigest: string): Promise<GoogleWalletEnvelope | null> {
   if (!digest.test(referenceDigest)) return null;
   try {const r=await rpc("google_wallet_material_read_1077",{...base(context),p_digest:referenceDigest}); if(r.error || !r.data || typeof r.data!=="object" || Array.isArray(r.data)) return null; const e=r.data as Record<string,unknown>;
    if(e.referenceDigest!==referenceDigest || typeof e.version!=="string" || typeof e.encryptedReference!=="string" || typeof e.encryptedSecret!=="string") return null;
    return {referenceDigest,version:e.version,encryptedReference:e.encryptedReference,encryptedSecret:e.encryptedSecret};
   } catch {return null;}
  },
 };
}
