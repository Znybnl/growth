import { createHmac, timingSafeEqual } from "node:crypto";

/** Versions must be persisted with each pass and retained while a device may
 * still possess that pass. Never silently replace a pass's version on update. */
export type AppleServiceKeys = { activeVersion: string; getKey(version: string): Uint8Array | undefined };
const versionPattern = /^[A-Za-z0-9_-]{1,32}$/;
const cardPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const tokenPattern = /^([A-Za-z0-9_-]{1,32})\.([A-Za-z0-9_-]{43})$/;

export function appleServiceKeys(env: Readonly<Record<string, string | undefined>>): AppleServiceKeys {
  try {
    const activeVersion = env.APPLE_WALLET_SERVICE_ACTIVE_KEY_VERSION || "";
    const values: unknown = JSON.parse(env.APPLE_WALLET_SERVICE_KEYS_JSON || "");
    if (!versionPattern.test(activeVersion) || !values || typeof values !== "object" || Array.isArray(values)) throw new Error();
    const entries = values as Record<string, unknown>;
    const getKey = (version: string): Uint8Array | undefined => {
      const value = entries[version];
      if (!versionPattern.test(version) || typeof value !== "string" || !/^[A-Za-z0-9_-]{43}$/.test(value)) return;
      const key = Buffer.from(value, "base64url");
      return key.length === 32 && key.toString("base64url") === value ? key : undefined;
    };
    if (!getKey(activeVersion)) throw new Error();
    return { activeVersion, getKey };
  } catch { throw new Error("Apple Wallet service unavailable"); }
}

export function appleServiceToken(cardId: string, version: string, keys: AppleServiceKeys): string {
  const key = versionPattern.test(version) ? keys.getKey(version) : undefined;
  if (!cardPattern.test(cardId) || !key || key.length !== 32) throw new Error("Apple Wallet service unavailable");
  const mac = createHmac("sha256", key).update(JSON.stringify(["okado-apple-wallet-service-v1", cardId.toLowerCase(), version])).digest("base64url");
  return `${version}.${mac}`;
}

export function verifyAppleServiceToken(cardId: string, authorization: string | null, expectedVersion: string, keys: AppleServiceKeys): boolean {
  if (!authorization?.startsWith("ApplePass ")) return false;
  const received = authorization.slice(10), match = tokenPattern.exec(received);
  if (!match || match[1] !== expectedVersion) return false;
  try {
    const expected = Buffer.from(appleServiceToken(cardId, expectedVersion, keys));
    const candidate = Buffer.from(received);
    return expected.length === candidate.length && timingSafeEqual(expected, candidate);
  } catch { return false; }
}
