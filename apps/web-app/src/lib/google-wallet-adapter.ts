// Provider-only primitives. Callers must authorize and scope every operation.
export type WalletTransport = (input: string, init: RequestInit) => Promise<Response>;
export type WalletResult = { ok: true } | { ok: false; retryable: boolean; status: number; retryAfterSeconds?: number; ambiguous?: boolean };
export type WalletAuth = { accessToken(): Promise<string>; sign(input: string): Promise<string> };
const base = "https://walletobjects.googleapis.com/walletobjects/v1";
const validId = (id: string) => /^[A-Za-z0-9_-]+\.[A-Za-z0-9_.-]+$/.test(id);
const idCheck = (id: string) => { if (!validId(id)) throw new Error("Invalid Wallet ID"); };

export type LoyaltyClassInput = { id: string; issuerName: string; programName: string; logoUrl: string; color?: string };
export function loyaltyClass(input: LoyaltyClassInput) {
  idCheck(input.id);
  const logo = new URL(input.logoUrl);
  if (logo.protocol !== "https:" || !input.issuerName.trim() || !input.programName.trim() ||
      (input.color && !/^#[0-9a-fA-F]{6}$/.test(input.color))) throw new Error("Invalid Wallet class");
  return { id: input.id, issuerName: input.issuerName, programName: input.programName,
    programLogo: { sourceUri: { uri: logo.toString() } }, reviewStatus: "UNDER_REVIEW",
    ...(input.color ? { hexBackgroundColor: input.color } : {}) };
}

export type RotatingBarcode = { type: "QR_CODE"; valuePattern: string; totpDetails: { algorithm: "TOTP_SHA1"; periodMillis: string; parameters: Array<{ key: string; valueLength: number }> } };
export function loyaltyObject(input: { id: string; classId: string; rotatingBarcode: RotatingBarcode; projection: { loyaltyPoints: unknown; textModulesData: unknown } }) {
  idCheck(input.id); idCheck(input.classId);
  if (input.id.split(".")[0] !== input.classId.split(".")[0]) throw new Error("Issuer mismatch");
  const code = input.rotatingBarcode;
  if (code.type !== "QR_CODE" || !code.valuePattern.includes("{totp_value_0}") || code.totpDetails.algorithm !== "TOTP_SHA1" || !/^\d+$/.test(code.totpDetails.periodMillis) || Number(code.totpDetails.periodMillis) <= 0 || code.totpDetails.parameters.length !== 1 || !/^(?:[0-9a-fA-F]{2}){20,}$/.test(code.totpDetails.parameters[0].key) || ![6, 7, 8].includes(code.totpDetails.parameters[0].valueLength)) throw new Error("Invalid rotating barcode");
  return { id: input.id, classId: input.classId, state: "ACTIVE", rotatingBarcode: code, loyaltyPoints: input.projection.loyaltyPoints, textModulesData: input.projection.textModulesData };
}

function retryAfter(response: Response): number | undefined {
  const value = response.headers.get("retry-after");
  if (!value) return undefined;
  const seconds = /^\d+$/.test(value) ? Number(value) : Math.ceil((Date.parse(value) - Date.now()) / 1000);
  return Number.isFinite(seconds) ? Math.min(3600, Math.max(0, seconds)) : undefined;
}

async function request(method: "GET" | "POST" | "PATCH", resource: "loyaltyClass" | "loyaltyObject", id: string | null, body: unknown, auth: WalletAuth, transport: WalletTransport, timeoutMs: number): Promise<WalletResult> {
  if (id) idCheck(id);
  let token: string;
  try { token = await auth.accessToken(); } catch { return { ok: false, status: 0, retryable: true }; }
  if (!token) return { ok: false, status: 0, retryable: false };
  try {
    const response = await transport(`${base}/${resource}${id ? `/${encodeURIComponent(id)}` : ""}`, {
      method, headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      ...(method === "GET" ? {} : { body: JSON.stringify(body) }), cache: "no-store", signal: AbortSignal.timeout(timeoutMs),
    });
    if (response.ok) return { ok: true };
    const retryable = response.status === 429 || (response.status >= 500 && response.status <= 599);
    const delay = retryAfter(response);
    return { ok: false, status: response.status, retryable, ...(delay === undefined ? {} : { retryAfterSeconds: delay }),
      ...(method === "POST" && response.status >= 500 ? { ambiguous: true } : {}) };
  } catch { return { ok: false, status: 0, retryable: true, ...(method === "POST" ? { ambiguous: true } : {}) }; }
}

export function createGoogleWalletClient(auth: WalletAuth, transport: WalletTransport = fetch, timeoutMs = 10000) {
  if (!Number.isInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 30000) throw new Error("Invalid timeout");
  return {
    classExists: (id: string) => request("GET", "loyaltyClass", id, null, auth, transport, timeoutMs),
    objectExists: (id: string) => request("GET", "loyaltyObject", id, null, auth, transport, timeoutMs),
    insertClass: (body: ReturnType<typeof loyaltyClass>) => request("POST", "loyaltyClass", null, body, auth, transport, timeoutMs),
    insertObject: (body: ReturnType<typeof loyaltyObject>) => request("POST", "loyaltyObject", null, body, auth, transport, timeoutMs),
    updateClass: (id: string, body: Pick<ReturnType<typeof loyaltyClass>, "programName" | "issuerName" | "programLogo">) => request("PATCH", "loyaltyClass", id, { issuerName: body.issuerName, programName: body.programName, programLogo: body.programLogo, reviewStatus: "UNDER_REVIEW" }, auth, transport, timeoutMs),
    updateObject: (id: string, projection: { loyaltyPoints: unknown; textModulesData: unknown }) => request("PATCH", "loyaltyObject", id, { loyaltyPoints: projection.loyaltyPoints, textModulesData: projection.textModulesData }, auth, transport, timeoutMs),
    expireObject: (id: string) => request("PATCH", "loyaltyObject", id, { state: "EXPIRED" }, auth, transport, timeoutMs),
  };
}

const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");
export async function createGoogleWalletSaveUrl(input: { objectId: string; issuerEmail: string; origins: string[]; issuedAt: number }, auth: WalletAuth): Promise<string> {
  idCheck(input.objectId);
  if (!input.issuerEmail || !Number.isSafeInteger(input.issuedAt) || input.issuedAt <= 0 || input.origins.some(origin => { try { const u = new URL(origin); return u.protocol !== "https:" || u.origin !== origin; } catch { return true; } })) throw new Error("Invalid Wallet save configuration");
  // Object is inserted via API beforehand: never put the rotating secret in the JWT.
  const header = encode({ alg: "RS256", typ: "JWT" });
  const payload = encode({ iss: input.issuerEmail, aud: "google", typ: "savetowallet", iat: input.issuedAt, origins: input.origins, payload: { loyaltyObjects: [{ id: input.objectId }] } });
  const unsigned = `${header}.${payload}`;
  const signature = await auth.sign(unsigned);
  if (!/^[A-Za-z0-9_-]+$/.test(signature)) throw new Error("Invalid Wallet signature");
  return `https://pay.google.com/gp/v/save/${unsigned}.${signature}`;
}

// Compatibility with the initial projection prototype.
export async function updateGoogleWalletObject(objectId: string, projection: Record<string, unknown>, accessToken: string, transport: WalletTransport = fetch): Promise<WalletResult> {
  if (!accessToken) throw new Error("Invalid Wallet configuration");
  return createGoogleWalletClient({ accessToken: async () => accessToken, sign: async () => { throw new Error("Unavailable"); } }, transport).updateObject(objectId, { loyaltyPoints: projection.loyaltyPoints, textModulesData: projection.textModulesData });
}
