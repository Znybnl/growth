import { NextResponse, type NextRequest } from "next/server";
import { loyaltyEnabled, loyaltyService, readLoyaltySession, revokeLoyaltySession, takeSimulatedMessage, simulatedLoyaltyEmail, loyaltyMarketingEnabled, loyaltyMarketingPreferences } from "@/lib/loyalty-identity-server";
import { isLoyaltyScope } from "@/lib/loyalty-identity-service";

const cookieName = process.env.NODE_ENV === "production" ? "__Host-okado-loyalty" : "okado-loyalty";
const options = { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict" as const, path: "/", maxAge: 60 * 60 * 24 * 30 };
const json = (body: object, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
function sameOrigin(request: NextRequest) {
  const origin = request.headers.get("origin");
  return !!origin && origin === request.nextUrl.origin && request.headers.get("content-type")?.split(";")[0] === "application/json";
}
export async function GET(request: NextRequest) {
  if (!loyaltyEnabled()) return json({ error: "Indisponible" }, 404);
  const scope = request.nextUrl.searchParams.get("scope") || "";
  if (!isLoyaltyScope(scope)) return json({ authenticated: false });
  try {
    const token = request.cookies.get(cookieName)?.value || "";
    if (request.nextUrl.searchParams.get("view") === "marketing" && loyaltyMarketingEnabled()) {
      const preference = await loyaltyMarketingPreferences(scope, token, false);
      return preference === null ? json({ error: "Connexion requise." }, 401) : json({ preference });
    }
    return json({ authenticated: !!await readLoyaltySession(scope, token) });
  }
  catch { return json({ error: "Indisponible" }, 503); }
}
export async function POST(request: NextRequest) {
  if (!loyaltyEnabled()) return json({ error: "Indisponible" }, 404);
  if (!sameOrigin(request)) return json({ error: "Requête refusée" }, 403);
  try {
    const raw = await request.text();
    if (raw.length > 4096) return json({ error: "Données invalides" }, 400);
    const body = JSON.parse(raw);
    if (typeof body.scope !== "string" || !isLoyaltyScope(body.scope)) return json({ error: "Données invalides" }, 400);
    if (body.action === "test-mailbox" && typeof body.challengeId === "string") {
      const message = takeSimulatedMessage(body.challengeId, request.headers.get("x-okado-test-key") || "");
      return message ? json({ message }) : json({ error: "Indisponible" }, 404);
    }
    if (body.action === "withdraw-marketing" && loyaltyMarketingEnabled()) {
      const preference = await loyaltyMarketingPreferences(body.scope, request.cookies.get(cookieName)?.value || "", true);
      return preference === null ? json({ error: "Connexion requise." }, 401) : json({ preference });
    }
    if (body.action === "request" && typeof body.email === "string" && body.email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/i.test(body.email.trim()) && (!simulatedLoyaltyEmail() || body.email.trim().toLowerCase().endsWith(".test"))) {
      const result = await loyaltyService().requestCode(body.scope, body.email, body.marketingOptIn === true,
        typeof body.challengeId === "string" ? body.challengeId : undefined);
      return json(result);
    }
    if (body.action === "verify" && typeof body.challengeId === "string" && typeof body.code === "string") {
      const token = await loyaltyService().verify(body.scope, body.challengeId, body.code);
      if (!token) return json({ error: "Code invalide ou expiré. Demandez un nouveau code." }, 400);
      const response = json({ authenticated: true });
      response.cookies.set(cookieName, token, options);
      return response;
    }
    if (body.action === "logout") {
      await revokeLoyaltySession(body.scope, request.cookies.get(cookieName)?.value || "");
      const response = json({ authenticated: false });
      response.cookies.set(cookieName, "", { ...options, maxAge: 0 });
      return response;
    }
    return json({ error: "Données invalides" }, 400);
  } catch { return json({ error: "Service momentanément indisponible." }, 503); }
}
