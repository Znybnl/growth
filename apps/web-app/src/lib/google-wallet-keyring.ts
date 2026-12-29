import { newWalletMaterial, protectWalletSecret, unprotectWalletSecret, walletReferenceDigest } from "@/lib/google-wallet-rotating";

// The caller loads keys exclusively on the server. No key is persisted here.
export type GoogleWalletKeyring = { activeVersion: string; getKey(version: string): Uint8Array | undefined };
export type GoogleWalletEnvelope = { version: string; referenceDigest: string; encryptedReference: string; encryptedSecret: string };
export type GoogleWalletScope = { workspace: string; scope: string; program: string };
const versionPattern = /^[A-Za-z0-9_-]{1,32}$/;
function context(scope: GoogleWalletScope, version: string, digest: string, kind: "reference" | "secret") {
  if (!scope.workspace || !scope.scope || !scope.program || !versionPattern.test(version) || !/^[0-9a-f]{64}$/.test(digest)) throw new Error("Wallet key configuration unavailable");
  return JSON.stringify(["google-wallet-material-v1", scope.workspace, scope.scope, scope.program, version, digest, kind]);
}
function keyFor(keyring: GoogleWalletKeyring, version: string): Uint8Array {
  if (!versionPattern.test(version)) throw new Error("Wallet key configuration unavailable");
  const key = keyring.getKey(version);
  if (!key || key.length !== 32) throw new Error("Wallet key configuration unavailable");
  return key;
}

/** Generate once per attempt; retries must reuse the same envelope. */
export function prepareGoogleWalletMaterial(scope: GoogleWalletScope, keyring: GoogleWalletKeyring): GoogleWalletEnvelope {
  const version = keyring.activeVersion;
  const key = keyFor(keyring, version);
  const material = newWalletMaterial();
  const referenceDigest = walletReferenceDigest(material.reference);
  const encryptedReference = protectWalletSecret(Buffer.from(material.reference, "base64url").toString("hex"), key, context(scope, version, referenceDigest, "reference"));
  const encryptedSecret = protectWalletSecret(material.secretHex, key, context(scope, version, referenceDigest, "secret"));
  return {version, referenceDigest, encryptedReference, encryptedSecret};
}

/** Restore only after the common authorized association has been checked. */
export function recoverGoogleWalletMaterial(scope: GoogleWalletScope, envelope: GoogleWalletEnvelope, keyring: GoogleWalletKeyring): { reference: string; secretHex: string } {
  const key = keyFor(keyring, envelope.version);
  const referenceHex = unprotectWalletSecret(envelope.encryptedReference, key, context(scope, envelope.version, envelope.referenceDigest, "reference"));
  const reference = Buffer.from(referenceHex, "hex").toString("base64url");
  if (walletReferenceDigest(reference) !== envelope.referenceDigest) throw new Error("Wallet material unavailable");
  const secretHex = unprotectWalletSecret(envelope.encryptedSecret, key, context(scope, envelope.version, envelope.referenceDigest, "secret"));
  return {reference, secretHex};
}
