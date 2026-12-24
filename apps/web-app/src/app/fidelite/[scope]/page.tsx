import { notFound } from "next/navigation";
import { cookies } from "next/headers";
import { loyaltyEnabled, loyaltyPublicScopeAllowed, readLoyaltySession } from "@/lib/loyalty-identity-server";
import { isLoyaltyScope } from "@/lib/loyalty-identity-service";
import { LoyaltyLogin } from "./loyalty-login";

export default async function LoyaltyPage({ params }: { params: Promise<{ scope: string }> }) {
  const { scope } = await params;
  if (!loyaltyEnabled() || !isLoyaltyScope(scope)) notFound();
  if (!await loyaltyPublicScopeAllowed(scope)) {
    const name = process.env.NODE_ENV === "production" ? "__Host-okado-loyalty" : "okado-loyalty";
    const token = (await cookies()).get(name)?.value || "";
    if (!await readLoyaltySession(scope, token)) notFound();
  }
  return <LoyaltyLogin key={scope} scope={scope} checkoutEnabled={process.env.OKADO_LOYALTY_CHECKOUT_ENABLED === "true"} />;
}
