import { NextResponse, type NextRequest } from "next/server";
import { loyaltyEnabled } from "@/lib/loyalty-identity-server";
import { isLoyaltyScope } from "@/lib/loyalty-identity-service";
import { readLoyaltyCard } from "@/lib/loyalty-card-server";
import { appleWalletBadge, appleWalletOptions } from "@/lib/apple-wallet-service";
import { googleWalletBadge, googleWalletOptions } from "@/lib/google-wallet-customer-service";

const cookieName = process.env.NODE_ENV === "production" ? "__Host-okado-loyalty" : "okado-loyalty";
const json = (body: object, status = 200) => NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
export async function GET(request: NextRequest) {
  if (!loyaltyEnabled()) return json({ error: "Indisponible" }, 404);
  const scope = request.nextUrl.searchParams.get("scope") || "";
  if (!isLoyaltyScope(scope)) return json({ error: "Session expirée" }, 401);
  try {
    const token=request.cookies.get(cookieName)?.value || "";
    const card = await readLoyaltyCard(scope, token);
    if (!card) return json({ error: "Session expirée" }, 401);
    let appleWalletPrograms: Array<{id:string;name:string}>=[];
    try { appleWalletPrograms=(await appleWalletOptions(scope,token) || []).map(option=>({id:option.programId,name:option.name})); } catch { /* The web card remains available. */ }
    let googleWalletPrograms: Array<{id:string;name:string}>=[];
    try { googleWalletPrograms=(await googleWalletOptions(scope,token) || []).map(option=>({id:option.programId,name:option.name})); } catch { /* The web card remains available. */ }
    return json({...card,appleWalletPrograms,googleWalletPrograms,...(appleWalletPrograms.length ? {appleWalletBadge:appleWalletBadge()} : {}),...(googleWalletPrograms.length ? {googleWalletBadge:googleWalletBadge()} : {})});
  } catch { return json({ error: "Carte momentanément indisponible." }, 503); }
}
