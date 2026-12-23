import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";
import { generate, verify } from "otplib";
import type { RotatingBarcode } from "./google-wallet-adapter";

// P1-16B is inactive until a caller implements the atomic P1-15 contract.
const REFERENCE = /^[A-Za-z0-9_-]{43}$/;
const SECRET = /^[0-9a-f]{64}$/;
const FORMAT = /^okg1\.([A-Za-z0-9_-]{43})\.([0-9]{1,12})\.([0-9]{8})$/;
export type WalletClockPolicy = { periodSeconds: number; maxAgeSeconds: number; futureSkewSeconds: number };
function checkPolicy(p: WalletClockPolicy) {
  if (!Number.isSafeInteger(p.periodSeconds) || p.periodSeconds < 15 || p.periodSeconds > 120 ||
      !Number.isSafeInteger(p.maxAgeSeconds) || p.maxAgeSeconds < 0 || p.maxAgeSeconds > p.periodSeconds ||
      !Number.isSafeInteger(p.futureSkewSeconds) || p.futureSkewSeconds < 0 || p.futureSkewSeconds > p.periodSeconds) throw new Error("Invalid Wallet clock policy");
}
export function newWalletMaterial() { return { reference: randomBytes(32).toString("base64url"), secretHex: randomBytes(32).toString("hex") }; }
export function walletReferenceDigest(reference: string) {
  if (!REFERENCE.test(reference)) throw new Error("Invalid Wallet reference");
  return createHash("sha256").update(`wallet-google-reference-v1\0${reference}`).digest("hex");
}

// Key management is provided by the caller; never store the wrapping key with ciphertext.
export function protectWalletSecret(secretHex: string, key: Uint8Array, context: string): string {
  if (!SECRET.test(secretHex) || key.length !== 32 || !context) throw new Error("Invalid Wallet secret configuration");
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(Buffer.from(context, "utf8"));
  const data = Buffer.concat([cipher.update(Buffer.from(secretHex, "hex")), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), data]).toString("base64url");
}
export function unprotectWalletSecret(sealed: string, key: Uint8Array, context: string): string {
  if (key.length !== 32 || !context || !/^[A-Za-z0-9_-]+$/.test(sealed)) throw new Error("Invalid Wallet secret configuration");
  const bytes = Buffer.from(sealed, "base64url");
  if (bytes.length !== 60) throw new Error("Invalid Wallet secret configuration");
  const decipher = createDecipheriv("aes-256-gcm", key, bytes.subarray(0, 12));
  decipher.setAAD(Buffer.from(context, "utf8"));
  decipher.setAuthTag(bytes.subarray(12, 28));
  const hex = Buffer.concat([decipher.update(bytes.subarray(28)), decipher.final()]).toString("hex");
  if (!SECRET.test(hex)) throw new Error("Invalid Wallet secret configuration");
  return hex;
}
export function googleRotatingBarcode(reference: string, secretHex: string, policy: WalletClockPolicy): RotatingBarcode {
  checkPolicy(policy);
  if (!REFERENCE.test(reference) || !SECRET.test(secretHex)) throw new Error("Invalid Wallet material");
  return { type: "QR_CODE", valuePattern: `okg1.${reference}.{totp_timestamp_seconds}.{totp_value_0}`,
    totpDetails: { algorithm: "TOTP_SHA1", periodMillis: String(policy.periodSeconds * 1000), parameters: [{ key: secretHex, valueLength: 8 }] } };
}

// Used by synthetic tests only; in production Google generates the QR on-device.
export async function syntheticGoogleCode(reference: string, secretHex: string, epochSeconds: number, policy: WalletClockPolicy) {
  googleRotatingBarcode(reference, secretHex, policy);
  if (!Number.isSafeInteger(epochSeconds) || epochSeconds < 0) throw new Error("Invalid time");
  const token = await generate({ secret: Buffer.from(secretHex, "hex"), algorithm: "sha1", digits: 8, period: policy.periodSeconds, epoch: epochSeconds });
  return `okg1.${reference}.${epochSeconds}.${token}`;
}

export type WalletResolvedCard = { cardId: string; version: string; sealedSecret: string };
export interface GooglePresentationStore {
  // Must enforce the already authenticated operator's workspace, scope and site.
  resolve(scope: string, digest: string): Promise<WalletResolvedCard | null>;
  // Atomically recheck card version/status/scope/site/permissions and claim the
  // time step. The common policy decides whether a distinct authorized passage
  // can reuse a step; identical retries must remain idempotent. No unconditional
  // wait for rotation is imposed by this interface.
  claim(input: { scope: string; cardId: string; version: string; step: number; validFrom: number; validUntil: number; actorId: string; siteId: string; passageId: string }): Promise<boolean>;
}
export async function validateGooglePresentation(input: { code: string; scope: string; actorId: string; siteId: string; passageId: string; nowSeconds: number; policy: WalletClockPolicy }, store: GooglePresentationStore, unwrap: (sealed: string, scope: string, digest: string) => Promise<string>): Promise<{ cardId: string } | null> {
  try {
    checkPolicy(input.policy);
    if (!input.scope || !input.actorId || !input.siteId || !input.passageId || !Number.isSafeInteger(input.nowSeconds)) return null;
    const parsed = FORMAT.exec(input.code);
    if (!parsed) return null;
    const timestamp = Number(parsed[2]);
    if (!Number.isSafeInteger(timestamp) || timestamp < 0 || timestamp > input.nowSeconds + input.policy.futureSkewSeconds || timestamp < input.nowSeconds - input.policy.maxAgeSeconds) return null;
    const digest = walletReferenceDigest(parsed[1]);
    const card = await store.resolve(input.scope, digest);
    if (!card) return null;
    const secret = await unwrap(card.sealedSecret, input.scope, digest);
    if (!SECRET.test(secret)) return null;
    const result = await verify({ secret: Buffer.from(secret, "hex"), token: parsed[3], algorithm: "sha1", digits: 8, period: input.policy.periodSeconds, epoch: timestamp, epochTolerance: 0 });
    if (!result.valid) return null;
    const step = Math.floor(timestamp / input.policy.periodSeconds);
    if (!await store.claim({ scope: input.scope, cardId: card.cardId, version: card.version, step, validFrom: timestamp - input.policy.futureSkewSeconds, validUntil: timestamp + input.policy.maxAgeSeconds, actorId: input.actorId, siteId: input.siteId, passageId: input.passageId })) return null;
    return { cardId: card.cardId };
  } catch { return null; }
}
