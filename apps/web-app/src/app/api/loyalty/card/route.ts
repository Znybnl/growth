import { NextResponse, type NextRequest } from "next/server";
import { loyaltyEnabled } from "@/lib/loyalty-identity-server";
import { isLoyaltyScope } from "@/lib/loyalty-identity-service";
import { readLoyaltyCard } from "@/lib/loyalty-card-server";

const cookieName = process.env.NODE_ENV === "production" ? "__Host-okado-loyalty" : "okado-loyalty";
const json = (body: object, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
export async function GET(request: NextRequest) {
  if (!loyaltyEnabled()) return json({ error: "Indisponible" }, 404);
  const scope = request.nextUrl.searchParams.get("scope") || "";
  if (!isLoyaltyScope(scope)) return json({ error: "Session expirée" }, 401);
  try {
    const card = await readLoyaltyCard(scope, request.cookies.get(cookieName)?.value || "");
    return card ? json(card) : json({ error: "Session expirée" }, 401);
  } catch { return json({ error: "Carte momentanément indisponible." }, 503); }
}
