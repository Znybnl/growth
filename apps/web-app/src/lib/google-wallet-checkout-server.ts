import "server-only";
import { createHmac } from "node:crypto";
import { googleWalletValidatorPool } from "@/lib/google-wallet-postgres-server";
import { beginGoogleCheckoutPostgres, recordGoogleCheckoutAttempt } from "@/lib/google-wallet-postgres";
import type { GoogleWalletKeyring } from "@/lib/google-wallet-keyring";

function secret(value: unknown): Buffer {
 if(typeof value!=="string" || !/^[A-Za-z0-9_-]{43}$/.test(value)) throw new Error("Wallet unavailable");
 const result=Buffer.from(value,"base64url");
 if(result.length!==32 || result.toString("base64url")!==value) throw new Error("Wallet unavailable");
 return result;
}
function numberSetting(value: string | undefined, min: number, max: number): number {
 if(!value || !/^[0-9]+$/.test(value)) throw new Error("Wallet unavailable");
 const result=Number(value); if(!Number.isSafeInteger(result)||result<min||result>max) throw new Error("Wallet unavailable"); return result;
}
export function googleWalletCheckoutConfiguration() {
 const parsed: unknown=JSON.parse(process.env.OKADO_GOOGLE_WALLET_MATERIAL_KEYS || "null");
 if(!parsed || typeof parsed!=="object" || Array.isArray(parsed)) throw new Error("Wallet unavailable");
 const keys=new Map<string,Buffer>();
 for(const [version,value] of Object.entries(parsed)) {if(!/^[A-Za-z0-9_-]{1,32}$/.test(version)) throw new Error("Wallet unavailable"); keys.set(version,secret(value));}
 const activeVersion=process.env.OKADO_GOOGLE_WALLET_ACTIVE_KEY_VERSION || "";
 if(!keys.has(activeVersion)) throw new Error("Wallet unavailable");
 const keyring: GoogleWalletKeyring={activeVersion,getKey:version=>keys.get(version)};
 const periodSeconds=numberSetting(process.env.OKADO_GOOGLE_WALLET_PERIOD_SECONDS,15,120);
 const maxAgeSeconds=numberSetting(process.env.OKADO_GOOGLE_WALLET_MAX_AGE_SECONDS,0,periodSeconds);
 const futureSkewSeconds=numberSetting(process.env.OKADO_GOOGLE_WALLET_FUTURE_SKEW_SECONDS,0,periodSeconds);
 return {keyring,policy:{periodSeconds,maxAgeSeconds,futureSkewSeconds},contextKey:secret(process.env.OKADO_GOOGLE_WALLET_CONTEXT_KEY)};
}

/** All inputs except code and retry ID are derived from the merchant session. */
export async function beginGoogleCheckoutForSession(input:{code:string;attemptId:string;auth:string;workspace:string;site:string;scope:string}):Promise<{status:"ok";contextToken:string}|{status:"denied"|"limited"|"unavailable"}> {
 try {
  const config=googleWalletCheckoutConfiguration(), pool=googleWalletValidatorPool();
  const counter=await recordGoogleCheckoutAttempt(pool,input.auth);
  if(counter!=="allowed") return {status:counter};
  const data=JSON.stringify(["google-wallet-checkout-v1",input.auth,input.workspace,input.site,input.scope,input.attemptId]);
  const contextToken=`okc1.${createHmac("sha256",config.contextKey).update(data).digest("base64url")}`;
  const accepted=await beginGoogleCheckoutPostgres(pool,config.keyring,{...input,contextToken,policy:config.policy});
  return accepted ? {status:"ok",contextToken} : {status:"denied"};
 } catch {return {status:"unavailable"};}
}
