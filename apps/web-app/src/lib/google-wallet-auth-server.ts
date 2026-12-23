import "server-only";
import { GoogleAuth } from "google-auth-library";
import type { WalletAuth } from "./google-wallet-adapter";

// Application Default Credentials are resolved only when used, on the server.
// The service account must be authorised by the Wallet issuer.
export function googleWalletAuth(): WalletAuth {
  const auth = new GoogleAuth({ scopes: ["https://www.googleapis.com/auth/wallet_object.issuer"] });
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
