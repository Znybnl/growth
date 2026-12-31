import { CashierScreen } from "@/components/merchant/cashier-screen";
import { getAuthenticatedMerchantRequest, requireAuthenticatedSession } from "@/lib/auth";
import { loyaltyEnabled } from "@/lib/loyalty-identity-server";
import { resolveLoyaltyContext } from "@/lib/loyalty-scope-server";

export default async function CashierPage() {
  await requireAuthenticatedSession();
  const loyaltyCheckoutVisible = process.env.OKADO_LOYALTY_CHECKOUT_ENABLED === "true" && loyaltyEnabled()
    && Boolean(await resolveLoyaltyContext("loyalty_card_read", (await getAuthenticatedMerchantRequest()) ?? undefined));
  return <CashierScreen showLoyalty={loyaltyCheckoutVisible} />;
}
