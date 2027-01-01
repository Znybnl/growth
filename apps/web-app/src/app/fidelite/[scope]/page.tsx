import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { loyaltyEnabled, loyaltyPublicScopeAllowed, readLoyaltySession, loyaltyMarketingEnabled } from "@/lib/loyalty-identity-server";
import { isLoyaltyScope } from "@/lib/loyalty-identity-service";
import { LoyaltyLogin } from "./loyalty-login";
import { loyaltyCommerceName } from "@/lib/loyalty-commerce-name";
import { getSupabaseAdmin } from "@/lib/supabase";

async function marketingNotice(scope: string, commerceName: string | null) {
  if (!loyaltyMarketingEnabled()) return undefined;
  try {
    const { data } = await getSupabaseAdmin().from("customer_scopes").select("legal_controller_label,privacy_notice_url")
      .eq("id", scope).eq("status", "active").maybeSingle();
    if (!data?.legal_controller_label) return undefined;
    const url = new URL(data.privacy_notice_url || "https://www.okado.app/confidentialite");
    if (url.protocol !== "https:" || url.username || url.password) return undefined;
    return { name: commerceName || data.legal_controller_label as string, controller: data.legal_controller_label as string, privacyUrl: url.href };
  } catch { return undefined; }
}

export const dynamic = "force-dynamic";

export default async function LoyaltyPage({ params }: { params: Promise<{ scope: string }> }) {
  const { scope } = await params;
  if (!loyaltyEnabled() || !isLoyaltyScope(scope)) notFound();
  if (!await loyaltyPublicScopeAllowed(scope)) {
    const name = process.env.NODE_ENV === "production" ? "__Host-okado-loyalty" : "okado-loyalty";
    const token = (await cookies()).get(name)?.value || "";
    if (!await readLoyaltySession(scope, token)) notFound();
  }
  const commerceName = await loyaltyCommerceName(scope);
  const notice = await marketingNotice(scope, commerceName);
  return <LoyaltyLogin key={scope} scope={scope} commerceName={commerceName} marketingNotice={notice} checkoutEnabled={process.env.OKADO_LOYALTY_CHECKOUT_ENABLED === "true"} />;
}
