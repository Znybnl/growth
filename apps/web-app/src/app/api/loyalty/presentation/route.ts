import { readLoyaltyJson } from "@/lib/loyalty-request";
import { NextResponse, type NextRequest } from "next/server";
import QRCode from "qrcode";
import { loyaltyEnabled } from "@/lib/loyalty-identity-server";
import { isLoyaltyScope } from "@/lib/loyalty-identity-service";
import { createLoyaltySessionToken, digestLoyaltySessionToken } from "@/lib/loyalty-identity-crypto";
import { getSupabaseAdmin } from "@/lib/supabase";

const cookieName = process.env.NODE_ENV === "production" ? "__Host-okado-loyalty" : "okado-loyalty";
function response(body: object, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: NextRequest) {
  if (process.env.OKADO_LOYALTY_CHECKOUT_ENABLED !== "true" || !loyaltyEnabled()) {
    return response({ error: "Indisponible" }, 404);
  }
  if (request.headers.get("origin") !== request.nextUrl.origin) {
    return response({ error: "Origine refusée" }, 403);
  }
  const input: unknown = await readLoyaltyJson(request);
  const scope = input && typeof input === "object" && "scope" in input ? input.scope : null;
  const session = request.cookies.get(cookieName)?.value;
  if (typeof scope !== "string" || !isLoyaltyScope(scope) || !session || !/^[A-Za-z0-9_-]{43}$/.test(session)) {
    return response({ error: "Session expirée" }, 401);
  }

  try {
    const token = createLoyaltySessionToken();
    const { data, error } = await getSupabaseAdmin().rpc("loyalty_present_1062", {
      p_session: digestLoyaltySessionToken(session),
      p_scope: scope,
      p_digest: digestLoyaltySessionToken(token),
    });
    if (error) return response({ error: "Présentation indisponible" }, 503);
    if (typeof data !== "string") return response({ error: "Session expirée" }, 401);
    const validForSeconds = Math.min(120, Math.floor((Date.parse(data) - Date.now()) / 1000));
    if (!Number.isFinite(validForSeconds) || validForSeconds < 2) return response({ error: "Session expirée" }, 401);
    const qr = await QRCode.toDataURL(token, { width: 280, margin: 4 });
    return response({ qr, validForSeconds });
  } catch {
    return response({ error: "Présentation indisponible" }, 503);
  }
}
