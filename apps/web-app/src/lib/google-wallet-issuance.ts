import { recoverGoogleWalletMaterial, type GoogleWalletEnvelope, type GoogleWalletKeyring, type GoogleWalletScope } from "@/lib/google-wallet-keyring";
import { googleRotatingBarcode, type WalletClockPolicy } from "@/lib/google-wallet-rotating";
import { loyaltyObject, type WalletAuth, createGoogleWalletSaveUrl } from "@/lib/google-wallet-adapter";

type IssueResult = { ok: true; url: string } | { ok: false; stage: "local" | "provider" | "reconcile"; retryable: boolean };
/** Caller must enforce flags, authenticate the session and retain the same
 * envelope for retries. No queue or provider credentials are stored here. */
export async function issueGoogleWallet(input: { scope: GoogleWalletScope; envelope: GoogleWalletEnvelope; issuerId: string; classId: string; issuerEmail: string; origins: string[]; issuedAt: number; policy: WalletClockPolicy; projection: {loyaltyPoints: unknown; textModulesData: unknown} }, deps: {
  keyring: GoogleWalletKeyring;
  issueLocal: (envelope: GoogleWalletEnvelope) => Promise<boolean>;
  readLocal: (digest: string) => Promise<GoogleWalletEnvelope | null>;
  insertObject: (body: ReturnType<typeof loyaltyObject>) => Promise<{ok: true} | {ok: false; status: number; retryable: boolean; ambiguous?: boolean}>;
  auth: WalletAuth;
}): Promise<IssueResult> {
  let material;
  try {
    // Fail before creating any association if the wrapping key is unavailable.
    recoverGoogleWalletMaterial(input.scope, input.envelope, deps.keyring);
    if (!await deps.issueLocal(input.envelope)) return {ok:false,stage:"local",retryable:false};
    const stored = await deps.readLocal(input.envelope.referenceDigest);
    if (!stored || stored.referenceDigest !== input.envelope.referenceDigest) return {ok:false,stage:"local",retryable:true};
    material = recoverGoogleWalletMaterial(input.scope, stored, deps.keyring);
  } catch { return {ok:false,stage:"local",retryable:true}; }
  try {
    const objectId = `${input.issuerId}.${input.envelope.referenceDigest}`;
    const object = loyaltyObject({id:objectId, classId:input.classId, rotatingBarcode:googleRotatingBarcode(material.reference, material.secretHex, input.policy), projection:input.projection});
    const result = await deps.insertObject(object);
    // A timeout or conflict needs an authoritative provider reconciliation.
    if (!result.ok) return {ok:false, stage:result.ambiguous || result.status === 409 ? "reconcile" : "provider", retryable:result.retryable};
    const url = await createGoogleWalletSaveUrl({objectId, issuerEmail:input.issuerEmail, origins:input.origins, issuedAt:input.issuedAt},deps.auth);
    return {ok:true,url};
  } catch { return {ok:false,stage:"reconcile",retryable:true}; }
}

/** Revoke locally before touching the provider. A provider failure never
 * restores the old association; retries reuse the same replacement envelope. */
export async function reissueGoogleWallet(
  input: Parameters<typeof issueGoogleWallet>[0] & {oldDigest: string},
  deps: Parameters<typeof issueGoogleWallet>[1] & {
    replaceLocal: (oldDigest: string, next: GoogleWalletEnvelope) => Promise<boolean>;
    expireObject: (id: string) => Promise<{ok: true} | {ok: false; status: number; retryable: boolean}>;
  },
): Promise<IssueResult> {
  if (!/^[0-9a-f]{64}$/.test(input.oldDigest) || input.oldDigest === input.envelope.referenceDigest) return {ok:false,stage:"local",retryable:false};
  try {
    recoverGoogleWalletMaterial(input.scope, input.envelope, deps.keyring);
    if (!await deps.replaceLocal(input.oldDigest, input.envelope)) return {ok:false,stage:"local",retryable:false};
  } catch { return {ok:false,stage:"local",retryable:true}; }
  try {
    const expired = await deps.expireObject(`${input.issuerId}.${input.oldDigest}`);
    // Missing old provider object is already in the desired state.
    if (!expired.ok && expired.status !== 404) return {ok:false,stage:"provider",retryable:expired.retryable};
  } catch { return {ok:false,stage:"provider",retryable:true}; }
  return issueGoogleWallet(input, {...deps, issueLocal:async () => true});
}
