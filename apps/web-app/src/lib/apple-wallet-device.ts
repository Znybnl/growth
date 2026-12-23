import { createCipheriv, createDecipheriv, createHmac, randomBytes } from "node:crypto";

/** Device identifiers authenticate Apple's list endpoint and must never be logged. */
export function appleDeviceDigest(device: string, env: Readonly<Record<string, string | undefined>>): string {
  const raw = env.APPLE_WALLET_DEVICE_KEY || "";
  if (!/^[A-Za-z0-9_-]{43}$/.test(raw) || !/^[\x21-\x7e]{1,256}$/.test(device)) throw new Error("Apple Wallet service unavailable");
  const key=Buffer.from(raw,"base64url");
  if (key.length!==32 || key.toString("base64url")!==raw) throw new Error("Apple Wallet service unavailable");
  return createHmac("sha256",key).update("okado-apple-device-v1\0").update(device).digest("hex");
}

/** The push token is recoverable only by the server, with a separate key from
 * both the service authentication key and the presentation reference key. */
export function encryptApplePushToken(cardId: string, deviceDigest: string, token: string, env: Readonly<Record<string, string | undefined>>) {
  try {
    const version=env.APPLE_WALLET_PUSH_ACTIVE_KEY_VERSION || "";
    const entries: unknown=JSON.parse(env.APPLE_WALLET_PUSH_KEYS_JSON || "");
    if (!/^[A-Za-z0-9_-]{1,32}$/.test(version) || !entries || typeof entries!=="object" || Array.isArray(entries)) throw new Error();
    const raw=(entries as Record<string,unknown>)[version];
    if (typeof raw!=="string" || !/^[A-Za-z0-9_-]{43}$/.test(raw) || !/^[0-9a-f]{64}$/.test(deviceDigest) || !/^[0-9a-f-]{36}$/i.test(cardId) || !/^[A-Za-z0-9_-]{16,512}$/.test(token)) throw new Error();
    const key=Buffer.from(raw,"base64url");
    if (key.length!==32 || key.toString("base64url")!==raw) throw new Error();
    const iv=randomBytes(12), cipher=createCipheriv("aes-256-gcm",key,iv);
    cipher.setAAD(Buffer.from(JSON.stringify(["okado-apple-push-v1",cardId.toLowerCase(),deviceDigest,version])));
    const payload=Buffer.concat([cipher.update(token,"utf8"),cipher.final()]);
    return {keyVersion:version,ciphertext:Buffer.concat([iv,cipher.getAuthTag(),payload]).toString("base64url")};
  } catch { throw new Error("Apple Wallet service unavailable"); }
}

export function decryptApplePushToken(cardId:string, deviceDigest:string, material:{keyVersion:string;ciphertext:string}, env:Readonly<Record<string,string|undefined>>):string {
  try {
    const entries:unknown=JSON.parse(env.APPLE_WALLET_PUSH_KEYS_JSON || ""), version=material.keyVersion;
    if (!entries || typeof entries!=="object" || Array.isArray(entries) || !/^[A-Za-z0-9_-]{1,32}$/.test(version) || !/^[0-9a-f]{64}$/.test(deviceDigest) || !/^[0-9a-f-]{36}$/i.test(cardId) || !/^[A-Za-z0-9_-]{40,2048}$/.test(material.ciphertext)) throw new Error();
    const raw=(entries as Record<string,unknown>)[version];
    if (typeof raw!=="string" || !/^[A-Za-z0-9_-]{43}$/.test(raw)) throw new Error();
    const key=Buffer.from(raw,"base64url"), bytes=Buffer.from(material.ciphertext,"base64url");
    if (key.length!==32 || key.toString("base64url")!==raw || bytes.length<44 || bytes.toString("base64url")!==material.ciphertext) throw new Error();
    const decipher=createDecipheriv("aes-256-gcm",key,bytes.subarray(0,12));
    decipher.setAAD(Buffer.from(JSON.stringify(["okado-apple-push-v1",cardId.toLowerCase(),deviceDigest,version]))); decipher.setAuthTag(bytes.subarray(12,28));
    const token=Buffer.concat([decipher.update(bytes.subarray(28)),decipher.final()]).toString("utf8");
    if (!/^[A-Za-z0-9_-]{16,512}$/.test(token)) throw new Error();
    return token;
  } catch { throw new Error("Apple Wallet service unavailable"); }
}
