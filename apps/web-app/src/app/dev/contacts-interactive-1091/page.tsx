import { notFound } from "next/navigation";
import { MerchantShell } from "@/components/merchant/merchant-shell";
import type { Merchant } from "@/lib/types";
import { ContactsDemo } from "./contacts-demo";

export default function Page() {
  if (process.env.NODE_ENV !== "development") notFound();
  const merchant: Merchant = { id: "site-demo", workspaceId: "demo", companyName: "Maison Démo", logoText: "Maison Démo", industry: "Commerce", createdAt: "2026-01-01T00:00:00Z", onboardingCompleted: true };
  const user = { id: "owner-demo", merchantId: merchant.id, role: "owner" as const, firstName: "Camille", lastName: "Démo", email: "fixture@example.test", password: "", createdAt: merchant.createdAt };
  return <MerchantShell merchant={merchant} user={user} locations={[{ merchant, role: "owner" }]} activeLocationId={merchant.id} isSaasAdmin={false} contactsVisible><ContactsDemo /></MerchantShell>;
}
