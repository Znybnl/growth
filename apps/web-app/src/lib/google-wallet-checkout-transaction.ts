import { createHash, randomBytes } from "node:crypto";
import { validateGooglePresentation, type GooglePresentationStore, type WalletClockPolicy } from "@/lib/google-wallet-rotating";

/** Trusted transaction contract. claim must atomically recheck authorization,
 * card status, validity and reserve the proof while creating the common
 * checkout context in this same database transaction. */
export interface GoogleCheckoutTransaction extends GooglePresentationStore {
  commit(): Promise<void>;
  rollback(): Promise<void>;
}

/** Only server-authenticated actor/workspace/site and a trusted server clock
 * may enter here. No RPC, database adapter or route is enabled by this module. */
export async function beginGoogleCheckout(input: {code: string; workspace: string; scope: string; actorId: string; siteId: string; policy: WalletClockPolicy; nowSeconds: number}, deps: {
  begin: (context: {workspace: string; scope: string; actorId: string; siteId: string; contextDigest: string}) => Promise<GoogleCheckoutTransaction>;
  unwrap: (sealed: string, scope: string, digest: string) => Promise<string>;
}): Promise<{contextToken: string} | null> {
  if (!input.workspace || !input.scope || !input.actorId || !input.siteId) return null;
  const secret = randomBytes(32).toString("base64url");
  const contextDigest = createHash("sha256").update(`wallet-context\0${secret}`).digest("hex");
  let transaction: GoogleCheckoutTransaction | undefined;
  try {
    transaction = await deps.begin({workspace:input.workspace,scope:input.scope,actorId:input.actorId,siteId:input.siteId,contextDigest});
    const result = await validateGooglePresentation({code:input.code,scope:input.scope,actorId:input.actorId,siteId:input.siteId,passageId:contextDigest,nowSeconds:input.nowSeconds,policy:input.policy},transaction,deps.unwrap);
    if (!result) {await transaction.rollback(); return null;}
    await transaction.commit();
    return {contextToken:`okc1.${secret}`};
  } catch {
    if (transaction) {try {await transaction.rollback();} catch { /* fail closed */ }}
    return null;
  }
}
