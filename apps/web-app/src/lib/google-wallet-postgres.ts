import { createHash, randomBytes } from "node:crypto";
import type { Pool } from "pg";
import { recoverGoogleWalletMaterial, type GoogleWalletEnvelope, type GoogleWalletKeyring } from "@/lib/google-wallet-keyring";
import { validateGooglePresentation, walletReferenceDigest, type WalletClockPolicy } from "@/lib/google-wallet-rotating";

type Locked = GoogleWalletEnvelope & {cardId:string; program:string};
const qrPattern=/^okg1\.([A-Za-z0-9_-]{43})\.[0-9]{1,12}\.[0-9]{8}$/;
const tokenPattern=/^okc1\.[A-Za-z0-9_-]{43}$/;
export function newGoogleCheckoutContext() {return `okc1.${randomBytes(32).toString("base64url")}`;}

/** Trusted server only: caller authenticates actor, workspace and site,
 * applies flags, and persists the generated context token across retries. */
export async function beginGoogleCheckoutPostgres(pool: Pool, keyring: GoogleWalletKeyring, input: {code:string; contextToken:string; auth:string; workspace:string; site:string; scope:string; policy:WalletClockPolicy}): Promise<boolean> {
 const qr=qrPattern.exec(input.code);
 if (!qr || !tokenPattern.test(input.contextToken) || !input.auth || !input.workspace || !input.site || !input.scope) return false;
 const digest=walletReferenceDigest(qr[1]);
 const contextDigest=createHash("sha256").update(`wallet-context\0${input.contextToken.slice(5)}`).digest("hex");
 let client; let committed=false; let discard=false;
 try {
  client=await pool.connect(); await client.query("begin");
  await client.query("set local role okado_google_validator_1077");
  // No token, key, QR, SQL parameters or provider response is logged.
  const resumed=await client.query("select public.google_checkout_resume_1077($1,$2,$3,$4,$5,$6) ok",[input.auth,input.workspace,input.site,input.scope,digest,contextDigest]);
  if (resumed.rows[0]?.ok === true) {await client.query("commit"); committed=true; return true;}
  const now=await client.query("select floor(extract(epoch from clock_timestamp()))::bigint as now");
  let locked: Locked | undefined;
  const store={
   resolve:async (scope:string,hash:string)=>{
    if(scope!==input.scope || hash!==digest) return null;
    const result=await client!.query("select public.google_checkout_lock_1077($1,$2,$3,$4,$5) data",[input.auth,input.workspace,input.site,input.scope,digest]);
    locked=result.rows[0]?.data as Locked | undefined;
    if(!locked || locked.referenceDigest!==digest || !locked.cardId || !locked.program || !locked.version || !locked.encryptedSecret || !locked.encryptedReference) return null;
    return {cardId:locked.cardId,version:locked.version,sealedSecret:locked.encryptedSecret};
   },
   claim:async (claim:{cardId:string;version:string;step:number;validFrom:number;validUntil:number;actorId:string;siteId:string;scope:string;passageId:string})=>{
    if(!locked || claim.cardId!==locked.cardId || claim.version!==locked.version || claim.actorId!==input.auth || claim.siteId!==input.site || claim.scope!==input.scope || claim.passageId!==contextDigest) return false;
    const r=await client!.query("select public.google_checkout_claim_1077($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) ok",[input.auth,input.workspace,input.site,input.scope,locked.program,locked.cardId,digest,locked.version,locked.encryptedSecret,claim.step,claim.validFrom,claim.validUntil,contextDigest]);
    return r.rows[0]?.ok===true;
   },
  };
  const proof=await validateGooglePresentation({code:input.code,scope:input.scope,actorId:input.auth,siteId:input.site,passageId:contextDigest,nowSeconds:Number(now.rows[0]?.now),policy:input.policy},store,async (sealed,scope,hash)=>{
   if(!locked || sealed!==locked.encryptedSecret || hash!==digest || scope!==input.scope) throw new Error("Unavailable");
   return recoverGoogleWalletMaterial({workspace:input.workspace,scope:input.scope,program:locked.program},locked,keyring).secretHex;
  });
  if(!proof) {await client.query("rollback"); return false;}
  await client.query("commit"); committed=true; return true;
 } catch {
  if(client && !committed) {try {await client.query("rollback");} catch { discard=true; }}
  return false;
 } finally {client?.release(discard);}
}

/** This counter commits separately from proof validation, including failures. */
export async function recordGoogleCheckoutAttempt(pool: Pool, auth: string): Promise<"allowed" | "limited" | "unavailable"> {
 if (!auth) return "unavailable";
 let client; let completed=false; let discard=false;
 try {
  client=await pool.connect(); await client.query("begin");
  await client.query("set local role okado_google_validator_1077");
  const result=await client.query("select public.google_checkout_attempt_1077($1) ok",[auth]);
  await client.query("commit"); completed=true;
  return result.rows[0]?.ok === true ? "allowed" : "limited";
 } catch {
  if(client && !completed) {try {await client.query("rollback");} catch {discard=true;}}
  return "unavailable";
 } finally {client?.release(discard);}
}
