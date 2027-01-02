import { getMerchantOperationalAlerts } from "@/lib/merchant-alerts-repository";
import { MerchantShell } from "@/components/merchant/merchant-shell";
import { getAuthenticatedMerchantRequest, requireAuthenticatedSession } from "@/lib/auth";
import { contactsSiteEnabled, isContactsPilot, isContactsRollout } from "@/lib/contacts-pilot-server";
import { getContactsAccess } from "@/lib/customer-scope-server";
import { isSaasAdminEmail } from "@/lib/admin";
import { redirect } from "next/navigation";
import { BetaReplayBoundary } from "@/components/merchant/beta-replay-boundary";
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

  const initialAlerts = getMerchantOperationalAlerts(session.merchant.id).catch(() => null);
  const request = await getAuthenticatedMerchantRequest();
  const contactsAvailable = Boolean(session.workspace?.id && contactsSiteEnabled(session.activeLocationId));
  const [loyalty, loyaltyStatistics, contactsAccess] = await Promise.all([
    resolveLoyaltyContext("loyalty_configure", request ?? undefined),
    resolveLoyaltyContext("statistics_aggregate_read", request ?? undefined),
    contactsAvailable && isContactsPilot(session.activeLocationId) && request ? getContactsAccess(request) : null,
  ]);

  const contactsVisible = contactsAvailable && (!isContactsPilot(session.activeLocationId) || Boolean(contactsAccess?.contacts_read)) &&
    (!isContactsRollout(session.activeLocationId) || ["owner", "admin", "manager"].includes(session.user.role ?? ""));

  return (
    <MerchantShell
      initialAlerts={initialAlerts}
      merchant={session.merchant}
      user={session.user}
      locations={session.switchableLocations}
      activeLocationId={session.activeLocationId}
      isSaasAdmin={isSaasAdminEmail(session.user.email)}
      contactsVisible={contactsVisible}
      loyaltyVisible={Boolean(loyalty)}
      loyaltyStatisticsVisible={Boolean(loyaltyStatistics)}
      teamVisible={process.env.OKADO_TEAMS_ENABLED === "true" && ["owner", "admin"].includes(session.user.role ?? "")}
    >
      <BetaReplayBoundary subject={`${session.user.merchantId}:${session.user.id}`} />
      {children}
    </MerchantShell>
  );
}
