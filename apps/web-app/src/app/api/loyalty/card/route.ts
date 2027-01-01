import { NextResponse, type NextRequest } from "next/server";
import { loyaltyEnabled } from "@/lib/loyalty-identity-server";
import { isLoyaltyScope } from "@/lib/loyalty-identity-service";
import { readLoyaltyCard } from "@/lib/loyalty-card-server";
import { appleWalletBadge, appleWalletOptions } from "@/lib/apple-wallet-service";
import { googleWalletBadge, googleWalletCardOffer } from "@/lib/google-wallet-customer-service";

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
    // Both provider lookups are independent and optional; a failure in either
    // must not prevent the web card or the other provider from being returned.
    const [appleOptions, googleOptions] = await Promise.all([
      appleWalletOptions(scope,token).catch(() => null),
      card.reconnect ? null : googleWalletCardOffer(scope,token,request.nextUrl.origin),
    ]);
    const appleWalletPrograms=(appleOptions || []).map(option=>({id:option.programId,name:option.name}));
    const googleWalletPrograms=googleOptions?.status === "available" ? googleOptions.programs.map(option=>({id:option.programId,name:option.name})) : [];
    return json({...card,appleWalletPrograms,googleWalletPrograms,...(appleWalletPrograms.length ? {appleWalletBadge:appleWalletBadge()} : {}),...(googleWalletPrograms.length ? {googleWalletBadge:googleWalletBadge()} : {}),...(googleOptions?.status === "unavailable" ? {googleWalletUnavailable:true} : {})});
  } catch { return json({ error: "Carte momentanément indisponible." }, 503); }
}
