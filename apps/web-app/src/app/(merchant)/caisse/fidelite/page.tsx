import { notFound } from "next/navigation";
import { LoyaltyCheckout } from "@/components/merchant/loyalty-checkout";
import { getAuthenticatedMerchantRequest } from "@/lib/auth";
import { loyaltyEnabled } from "@/lib/loyalty-identity-server";
import { resolveLoyaltyContext } from "@/lib/loyalty-scope-server";

export const dynamic = "force-dynamic";
export default async function LoyaltyCheckoutPage() {
  if (process.env.OKADO_LOYALTY_CHECKOUT_ENABLED !== "true" || !loyaltyEnabled()) notFound();
  const request = await getAuthenticatedMerchantRequest();
  if (!request || !await resolveLoyaltyContext("loyalty_card_read", request)) notFound();
  return <LoyaltyCheckout />;
}
