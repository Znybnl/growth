import { notFound } from "next/navigation";
import { loyaltyEnabled } from "@/lib/loyalty-identity-server";
import { isLoyaltyScope } from "@/lib/loyalty-identity-service";
import { LoyaltyLogin } from "./loyalty-login";

export default async function LoyaltyPage({ params }: { params: Promise<{ scope: string }> }) {
  const { scope } = await params;
  if (!loyaltyEnabled() || !isLoyaltyScope(scope)) notFound();
  return <LoyaltyLogin key={scope} scope={scope} checkoutEnabled={process.env.OKADO_LOYALTY_CHECKOUT_ENABLED === "true"} />;
}
