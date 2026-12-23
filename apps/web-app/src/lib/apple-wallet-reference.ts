import { createCipheriv, createDecipheriv, createHash, randomBytes, timingSafeEqual } from "node:crypto";

export type AppleReferenceScope = { workspaceId: string; scopeId: string; programId: string };
export type AppleReferenceKeyring = { activeVersion: string; getKey(version: string): Uint8Array | undefined };
export type AppleReferenceEnvelope = { keyVersion: string; referenceDigest: string; ciphertext: string };
const versionPattern = /^[A-Za-z0-9_-]{1,32}$/;
const referencePattern = /^[A-Za-z0-9_-]{43}$/;
const digestPattern = /^[0-9a-f]{64}$/;

/** Server-only caller supplies dedicated versioned 256-bit keys. No service
 * role, development fallback or implicit key derivation is permitted. */
export function appleReferenceKeyring(env: Readonly<Record<string, string | undefined>>): AppleReferenceKeyring {
  try {
    const activeVersion=env.APPLE_WALLET_REFERENCE_ACTIVE_KEY_VERSION || "";
    const values: unknown=JSON.parse(env.APPLE_WALLET_REFERENCE_KEYS_JSON || "");
    if (!versionPattern.test(activeVersion) || !values || typeof values!=="object" || Array.isArray(values)) throw new Error();
    const entries=values as Record<string,unknown>;
    function getKey(version: string): Uint8Array | undefined {
      const value=entries[version];
      if (!versionPattern.test(version) || typeof value!=="string" || !/^[A-Za-z0-9_-]{43}$/.test(value)) return undefined;
      const key=Buffer.from(value,"base64url");
      return key.length===32 && key.toString("base64url")===value ? key : undefined;
    }
    if (!getKey(activeVersion)) throw new Error();
    return {activeVersion,getKey};
  } catch { throw new Error("Wallet material unavailable"); }
}

function aad(scope: AppleReferenceScope, version: string, digest: string) {
  if (!scope.workspaceId || !scope.scopeId || !scope.programId || !versionPattern.test(version) || !digestPattern.test(digest)) throw new Error("Wallet material unavailable");
  return Buffer.from(JSON.stringify(["apple-wallet-reference-v1", scope.workspaceId, scope.scopeId, scope.programId, version, digest]), "utf8");
}
function keyFor(keys: AppleReferenceKeyring, version: string) {
  const key = versionPattern.test(version) ? keys.getKey(version) : undefined;
  if (!key || key.length !== 32) throw new Error("Wallet material unavailable");
  return key;
}
export function prepareAppleReference(scope: AppleReferenceScope, keys: AppleReferenceKeyring): AppleReferenceEnvelope {
  const keyVersion = keys.activeVersion, key = keyFor(keys, keyVersion);
  const reference = randomBytes(32).toString("base64url");
  const referenceDigest = createHash("sha256").update(reference).digest("hex");
  const iv = randomBytes(12), cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(aad(scope,keyVersion,referenceDigest));
  const ciphertext = Buffer.concat([cipher.update(reference,"utf8"),cipher.final()]);
  return { keyVersion, referenceDigest, ciphertext:Buffer.concat([iv,cipher.getAuthTag(),ciphertext]).toString("base64url") };
}
export function recoverAppleReference(scope: AppleReferenceScope, envelope: AppleReferenceEnvelope, keys: AppleReferenceKeyring): string {
  try {
    if (!/^[A-Za-z0-9_-]+$/.test(envelope.ciphertext)) throw new Error();
    const data=Buffer.from(envelope.ciphertext,"base64url");
    if (data.length !== 71) throw new Error();
    const decipher=createDecipheriv("aes-256-gcm",keyFor(keys,envelope.keyVersion),data.subarray(0,12));
    decipher.setAAD(aad(scope,envelope.keyVersion,envelope.referenceDigest)); decipher.setAuthTag(data.subarray(12,28));
    const reference=Buffer.concat([decipher.update(data.subarray(28)),decipher.final()]).toString("utf8");
    if (!referencePattern.test(reference)) throw new Error();
    const actual=createHash("sha256").update(reference).digest();
    if (!timingSafeEqual(actual,Buffer.from(envelope.referenceDigest,"hex"))) throw new Error();
    return reference;
  } catch { throw new Error("Wallet material unavailable"); }
}
