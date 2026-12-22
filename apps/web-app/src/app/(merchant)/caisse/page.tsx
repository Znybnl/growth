import Link from "next/link";
import { CashierScreen } from "@/components/merchant/cashier-screen";
import { requireAuthenticatedSession } from "@/lib/auth";
import { loyaltyEnabled } from "@/lib/loyalty-identity-server";
import { resolveLoyaltyContext } from "@/lib/loyalty-scope-server";

export default async function CashierPage() {
  await requireAuthenticatedSession();
  const loyaltyCheckoutVisible = process.env.OKADO_LOYALTY_CHECKOUT_ENABLED === "true" && loyaltyEnabled()
    && Boolean(await resolveLoyaltyContext("loyalty_card_read"));
  return <>
    {loyaltyCheckoutVisible && <div className="mb-4 flex justify-end"><Link href="/caisse/fidelite" className="inline-flex items-center gap-2 rounded-[4px] border border-aubergine bg-white px-4 py-3 text-sm font-semibold text-aubergine hover:bg-purple-haze">Ouvrir la caisse fidélité <span aria-hidden="true">→</span></Link></div>}
    <CashierScreen />
  </>;
}
