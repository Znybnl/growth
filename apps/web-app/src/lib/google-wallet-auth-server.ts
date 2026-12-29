import "server-only";
import { accessSync, constants } from "node:fs";
import { createPrivateKey } from "node:crypto";
import { GoogleAuth } from "google-auth-library";
import type { WalletAuth } from "./google-wallet-adapter";

type WalletCredentials={client_email:string;private_key:string};
function serviceAccount():WalletCredentials|null {
  const raw=process.env.GOOGLE_WALLET_SERVICE_ACCOUNT_JSON;
  if (!raw) return null;
  try {
    const value:unknown=JSON.parse(raw);
    if (!value || typeof value!=="object" || Array.isArray(value)) throw new Error();
    const record=value as Record<string,unknown>;
    if(record.type!=="service_account" || typeof record.client_email!=="string" || !/^[^\s@]+@[^\s@]+$/.test(record.client_email) || typeof record.private_key!=="string") throw new Error();
    const key=createPrivateKey(record.private_key);
    if(key.asymmetricKeyType!=="rsa") throw new Error();
    return {client_email:record.client_email,private_key:record.private_key};
  } catch {throw new Error("Wallet credentials unavailable");}
}
/** Check local configuration only. This never tests or logs provider access. */
export function googleWalletCredentialsAvailable(issuerEmail:string):boolean {
  try {
    const credentials=serviceAccount();
    if(credentials) return credentials.client_email===issuerEmail;
    const path=process.env.GOOGLE_APPLICATION_CREDENTIALS;
    if(!path) return false;
    accessSync(path,constants.R_OK);return true;
  } catch {return false;}
}

// A server-only environment variable supports Vercel; local ADC remains usable.
// The service account must be authorised by the Wallet issuer.
export function googleWalletAuth(): WalletAuth {
  const credentials=serviceAccount();
  const auth = new GoogleAuth({ scopes: ["https://www.googleapis.com/auth/wallet_object.issuer"], ...(credentials ? {credentials} : {}) });
  return {
    async accessToken() {
      const token = await auth.getAccessToken();
      if (!token) throw new Error("Wallet credentials unavailable");
      return token;
    },
    async sign(input) {
      const signature = await auth.sign(input);
      return Buffer.from(signature, "base64").toString("base64url");
    },
  };
}
