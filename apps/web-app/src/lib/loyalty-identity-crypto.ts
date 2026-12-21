import { createHash, createHmac, randomBytes, randomInt } from "node:crypto";

// Codes are low entropy: a keyed digest prevents offline guessing from a database dump.
export function createLoyaltyCode() {
  return randomInt(0, 1_000_000).toString().padStart(6, "0");
}

export function digestLoyaltyCode(secret: string, challengeId: string, code: string) {
  if (Buffer.byteLength(secret, "utf8") < 32) throw new Error("Clé Fidélité insuffisante");
  if (!/^[0-9]{6}$/.test(code)) throw new Error("Code invalide");
  return createHmac("sha256", secret).update(`loyalty-code\0${challengeId}\0${code}`).digest("hex");
}

export function createLoyaltySessionToken() {
  return randomBytes(32).toString("base64url");
}

export function digestLoyaltySessionToken(token: string) {
  if (!/^[A-Za-z0-9_-]{43}$/.test(token)) throw new Error("Session invalide");
  return createHash("sha256").update(`loyalty-session\0${token}`).digest("hex");
}
