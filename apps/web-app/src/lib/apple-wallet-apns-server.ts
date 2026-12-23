import "server-only";
import { applePassConfiguration } from "@/lib/apple-wallet-pass-server";
import { appleApnsTransport } from "@/lib/apple-wallet-apns";

/** Merely constructing this adapter cannot contact Apple. The explicit flag is
 * off by default and the caller must also run the common worker. */
export function configuredAppleApnsTransport() {
  if (process.env.OKADO_LOYALTY_APPLE_APNS_ENABLED!=="true") throw new Error("Apple Wallet notifications unavailable");
  const environment=process.env.APPLE_WALLET_APNS_ENVIRONMENT;
  if (environment!=="sandbox" && environment!=="production") throw new Error("Apple Wallet notifications unavailable");
  return appleApnsTransport({environment,pass:applePassConfiguration(process.env)});
}
