import { getMerchantOperationalAlerts } from "@/lib/merchant-alerts-repository";
import { MerchantShell } from "@/components/merchant/merchant-shell";
import { requireAuthenticatedSession } from "@/lib/auth";
import { isSaasAdminEmail } from "@/lib/admin";
import { redirect } from "next/navigation";
import { BetaReplayBoundary } from "@/components/merchant/beta-replay-boundary";
import { resolveContactsContext } from "@/lib/customer-scope-server";
import { resolveLoyaltyContext } from "@/lib/loyalty-scope-server";

export default async function MerchantLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await requireAuthenticatedSession();

  if (!session.merchant.onboardingCompleted) {
    redirect("/onboarding");
  }

  const [contactsContext, loyaltyContext, statisticsContext] = await Promise.all([
    resolveContactsContext("contacts_read"),
    resolveLoyaltyContext(),
    resolveLoyaltyContext("statistics_aggregate_read"),
  ]);

  return (
    <MerchantShell
      initialAlerts={getMerchantOperationalAlerts(session.merchant.id).catch(() => null)}
      merchant={session.merchant}
      user={session.user}
      locations={session.switchableLocations}
      activeLocationId={session.activeLocationId}
      isSaasAdmin={isSaasAdminEmail(session.user.email)}
      contactsVisible={Boolean(contactsContext)}
      loyaltyVisible={Boolean(loyaltyContext)}
      loyaltyStatisticsVisible={Boolean(statisticsContext)}
      teamVisible={process.env.OKADO_TEAMS_ENABLED === "true" && ["owner", "admin"].includes(session.user.role ?? "")}
    >
      <BetaReplayBoundary subject={`${session.user.merchantId}:${session.user.id}`} />
      {children}
    </MerchantShell>
  );
}
