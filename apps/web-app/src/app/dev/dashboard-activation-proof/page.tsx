import { cookies } from "next/headers";
import { notFound } from "next/navigation";

import { Suspense } from "react";
import DashboardLoading from "@/app/(merchant)/(home)/loading";
import { DelayedProof } from "../delayed-proof";
import { MerchantDashboardContent } from "@/components/merchant/merchant-dashboard-content";
import { MerchantHomeHeader, MerchantHomeOverview } from "@/components/merchant/merchant-home-overview";
import { MerchantHomeContactsVisibility } from "@/components/merchant/merchant-home-contacts-visibility";
import { MerchantHomeActivity } from "@/components/merchant/merchant-home-activity";
import type { ContactsHomeIndicators, ContactsHomeStockCheck, ContactsHomeStockRefresh } from "@/lib/contacts-home-indicators-server";
import type { LoyaltyHomeIndicators } from "@/lib/loyalty-home-indicators-server";
import { EMPTY_MERCHANT_ALERTS } from "@/lib/merchant-alerts";
import { MerchantShell } from "@/components/merchant/merchant-shell";
import { parseCampaignSetupInput } from "@/lib/merchant-input";
import type { CampaignPerformance, Merchant, MerchantDashboardData, MerchantRecentContact } from "@/lib/types";

export const metadata = { robots: { index: false, follow: false } };

const scenarios = ["current", "no-games", "inactive", "published-empty", "expired-access", "chart-transition", "first-results", "regular", "trial", "workspace"] as const;
type Scenario = (typeof scenarios)[number];

// Replays a synthetic reader result through the real dashboard, without calling a production data source.
function readRecordedContacts(raw: string | undefined): ContactsHomeIndicators | null {
  if (!raw || raw.length > 3000) return null;
  try {
    const data = JSON.parse(raw) as ContactsHomeIndicators;
    const validCount = (value: number | null) => value === null || (Number.isSafeInteger(value) && value >= 0);
    if (!["complete", "partial", "unavailable"].includes(data.state) || !validCount(data.total) ||
        !Array.isArray(data.days) || data.days.length !== 30 ||
        !data.days.every((day, index) => {
          if (!/^\d{4}-\d{2}-\d{2}$/.test(day.date) || !validCount(day.count)) return false;
          const time = Date.parse(day.date + "T00:00:00Z");
          return Number.isFinite(time) && (index === 0 || time - Date.parse(data.days[index - 1].date + "T00:00:00Z") === 86400000);
        })) return null;
    return data;
  } catch {
    return null;
  }
}

async function readLocalContactsFixture<T>(path: string): Promise<T | null> {
  const origin = process.env.OKADO_R10_LIVE_TIMING_ENDPOINT;
  if (process.env.NODE_ENV !== "development" || !origin || !/^http:\/\/127\.0\.0\.1:\d{4,5}$/.test(origin)) return null;
  try {
    const response = await fetch(origin + path, { cache: "no-store", signal: AbortSignal.timeout(1500) });
    return response.ok ? await response.json() as T : null;
  } catch {
    return null;
  }
}

function getActivityPoints(hasActivity: boolean, regular: boolean) {
  return Array.from({ length: 30 }, (_, index) => {
    const day = new Date("2026-11-29T00:00:00.000Z");
    day.setUTCHours(0, 0, 0, 0);
    day.setUTCDate(day.getUTCDate() - (29 - index));
    const scans = hasActivity && index > 23 ? (index - 22) * (regular ? 4 : 2) : 0;
    return { label: day.toISOString().slice(0, 10), scans,
      participations: scans ? Math.max(1, Math.floor(scans * 0.4)) : 0 };
  });
}

function buildCampaign(
  merchant: Merchant,
  scenario: Scenario,
  index: number,
  title: string,
): CampaignPerformance {
  const active = scenario === "inactive" ? false : scenario === "regular" ? index !== 2 : true;
  const games = scenario === "first-results" ? 1 : scenario === "regular" ? [126, 74, 18][index] : scenario === "current" ? [37, 18, 0][index] : 0;
  const scans = scenario === "first-results" ? 32 : scenario === "regular" ? [190, 88, 40][index] : scenario === "current" ? [91, 57, 0][index] : 0;
  const campaignId = `dashboard-${scenario}-${index}`;
  const form = parseCampaignSetupInput({
    id: campaignId,
    title,
    subtitle: "Une surprise vous attend",
    creationMode: "wizard",
    gameType: index % 2 ? "scratch" : "wheel",
    isActive: active,
    accent: {},
    rewardRules: {},
    presentation: {
      logo: {}, background: {}, heading: {}, button: {}, layout: {}, wheel: {},
      poster: { wheel: {} }, email: {},
    },
    prizes: [
      { id: `${campaignId}-prize-1`, label: "Soin découverte", probability: 50,
        totalQuantity: 20, remainingQuantity: active ? 3 : 0, estimatedUnitCost: 8 },
      ...(active ? [{ id: `${campaignId}-prize-2`, label: "Remise de 10 %", probability: 50,
        totalQuantity: 20, remainingQuantity: 10, estimatedUnitCost: 8 }] : []),
    ],
  }, merchant.id);
  const campaign = { ...form, id: campaignId,
    createdAt: `2026-11-${String(20 - index).padStart(2, "0")}T10:00:00.000Z` };
  const prizes = form.prizes.map((prize, prizeIndex) => ({
    ...prize,
    id: prize.id || `${campaignId}-prize-${prizeIndex + 1}`,
    campaignId,
    remainingQuantity: prize.remainingQuantity ?? null,
    purchaseRequired: prize.purchaseRequired ?? false,
    createdAt: `2026-11-${String(20 - index).padStart(2, "0")}T10:00:00.000Z`,
  }));
  return {
    campaign,
    merchant,
    prizes,
    kpis: {
      scans,
      contacts: Math.min(games, 10),
      optIns: Math.min(games, 8),
      leads: Math.min(games, 10),
      actions: 5,
      games,
      wins: scenario === "first-results" ? 1 : Math.ceil(games / 3),
      redeemed: scenario === "first-results" ? 0 : Math.ceil(games / 5),
      conversionRate: scans ? Math.round(games / scans * 100) : 0,
      actionRate: 0,
      redemptionRate: 0,
      estimatedSpend: games ? 48 : 0,
      costPerLead: 0,
      costPerRedeemed: 0,
    },
  };
}

export default async function DashboardActivationProofPage({ searchParams }: {
  searchParams: Promise<{ scenario?: string; slow?: string; home?: string; contactsReplay?: string }>;
}) {
  if (process.env.NODE_ENV !== "development") notFound();
  const params = await searchParams;
  const requestedScenario = params.scenario ?? "current";
  if (!scenarios.includes(requestedScenario as Scenario)) notFound();
  const scenario = requestedScenario as Scenario;
  // Keep the synthetic billing states stable as the calendar advances.
  const dayMs = 24 * 60 * 60 * 1000;
  const now = new Date().getTime();
  const baseMerchant: Merchant = {
    id: "dashboard-fixture-location",
    companyName: "Maison Botanique",
    logoText: "Maison Botanique",
    industry: "Beauté",
    onboardingCompleted: true,
    trialEndDate: new Date(now + 30 * dayMs).toISOString(),
    createdAt: "2026-10-15T00:00:00.000Z",
  };
  const merchant: Merchant = scenario === "trial"
    ? { ...baseMerchant, trialEndDate: new Date(now + 7 * dayMs).toISOString() }
    : scenario === "expired-access"
      ? { ...baseMerchant, trialEndDate: new Date(now - 30 * dayMs).toISOString() }
    : scenario === "current"
      ? { ...baseMerchant, trialEndDate: "2026-11-07T00:00:00.000Z" }
      : scenario === "regular"
        ? { ...baseMerchant, stripeSubscriptionStatus: "active" }
        : baseMerchant;
  const otherMerchant: Merchant = { ...baseMerchant, id: "dashboard-fixture-other-location", companyName: "Atelier Botanique", logoText: "Atelier Botanique" };
  const titles = scenario === "regular"
    ? ["Jeu du week-end", "La roue de bienvenue", "Ticket de fidélité"]
    : scenario === "current"
      ? ["Jeu de bienvenue", "Les surprises de l’automne", "Ticket du samedi"]
      : ["Le jeu de la maison"];
  const campaigns = scenario === "no-games"
    ? []
    : titles.map((title, index) => buildCampaign(scenario === "workspace" ? otherMerchant : merchant, scenario, index, title));
  const dashboard: MerchantDashboardData = {
    merchant,
    campaigns,
    prizeInventory: campaigns.flatMap((item) => item.campaign.isActive
      ? item.prizes.map((prize, index) => ({
          prizeId: prize.id,
          campaignId: item.campaign.id,
          campaignTitle: item.campaign.title,
          prizeLabel: prize.label,
          pendingRedemptions: index === 0 ? 2 : 0,
          remainingQuantity: prize.remainingQuantity,
          totalQuantity: prize.totalQuantity,
        }))
      : []),
    totalLeads: campaigns.reduce((total, item) => total + item.kpis.leads, 0),
    totalRedeemed: campaigns.reduce((total, item) => total + item.kpis.redeemed, 0),
    averageConversion: 0,
    activityPoints: scenario === "chart-transition"
      ? getActivityPoints(false, false).map((point, index) => index === 15
          ? { ...point, scans: 12, participations: 4 }
          : point)
      : scenario === "first-results"
        ? getActivityPoints(false, false).map((point, index) => index === 29
            ? { ...point, scans: 3, participations: 1 }
            : point)
        : getActivityPoints(scenario === "regular" || scenario === "current", scenario === "regular"),
  };
  const recentCampaign = campaigns.find((item) => item.kpis.games > 0);
  const contacts: MerchantRecentContact[] = recentCampaign ? [
    { id: "fixture-contact-1", campaignId: recentCampaign.campaign.id, campaignTitle: recentCampaign.campaign.title,
      firstName: "Camille", email: "camille@example.test", prizeLabel: "Soin découverte", status: "redeemed", createdAt: "2026-11-29T12:00:00.000Z" },
    { id: "fixture-contact-2", campaignId: recentCampaign.campaign.id, campaignTitle: recentCampaign.campaign.title,
      firstName: "Alex", email: "alex@example.test", prizeLabel: "Remise de 10 %", status: "claimed", createdAt: "2026-11-29T11:00:00.000Z" },
  ] : [];
  const user = { id: "dashboard-fixture-user", merchantId: merchant.id, role: "owner" as const,
    firstName: "Camille", lastName: "Démo", email: "camille@example.test", password: "", createdAt: merchant.createdAt };
  const locations = scenario === "workspace"
    ? [{ merchant, role: "owner" as const }, { merchant: otherMerchant, role: "owner" as const }]
    : [{ merchant, role: "owner" as const }];

  const profile = params.home;
  const workerLive = profile === "contacts-live-worker";
  const worker = workerLive ? await readLocalContactsFixture<ContactsHomeIndicators>("/home") : null;
  if (workerLive && (!worker?.stockVersion || (worker.total === null && worker.standardTotal === undefined))) notFound();
  const contactsReplay = profile === "contacts-replay" ? readRecordedContacts(params.contactsReplay) : worker;
  if (profile === "contacts-replay" && !contactsReplay) notFound();
  const contactsAbsent = profile === "contacts-absent";
  const contactsUnavailable = profile === "contacts-unavailable";
  const contactsEmpty = profile === "contacts-empty";
  const contactsUpdating = ["contacts-updating", "contacts-updating-stalled", "contacts-updating-denied", "contacts-updating-proof-lost"].includes(profile ?? "");
  async function refreshContactsStock(): ReturnType<ContactsHomeStockRefresh> {
    "use server";
    if (process.env.NODE_ENV !== "development" || profile === "contacts-updating-denied") return null;
    if (profile === "contacts-updating-stalled") return { stock: { state: "partial", total: null, totalStatus: "updating" }, seriesValid: true };
    return { stock: { state: "partial", total: 0 }, seriesValid: profile !== "contacts-updating-proof-lost" };
  }
  const contactsLive = profile === "contacts-live";
  const workerSeriesVersion = worker?.seriesVersion;
  async function watchContactsStock(revision: string): Promise<ContactsHomeStockCheck> {
    "use server";
    if (process.env.NODE_ENV !== "development") return { kind: "closed", seriesConfirmed: false };
    if (workerLive) {
      const known = new URLSearchParams({ stockVersion: revision });
      if (workerSeriesVersion) known.set("seriesVersion", workerSeriesVersion);
      return await readLocalContactsFixture<ContactsHomeStockCheck>("/stock?" + known)
        ?? { kind: "closed", seriesConfirmed: false };
    }
    const mutation = (await cookies()).get("okado_test_r10_stock")?.value;
    if (mutation === "denied" || mutation === "wrong-site") return { kind: "closed", seriesConfirmed: false };
    if (mutation === "proof-lost") return { kind: "unchanged", seriesConfirmed: false };
    if (mutation === "standard-only") {
      return revision === "fixture-standard-324" ? { kind: "unchanged", seriesConfirmed: false }
        : { kind: "current", total: 324, totalScope: "standard", stockVersion: "fixture-standard-324", seriesConfirmed: false };
    }
    const total = mutation === "collected" ? 327 : mutation === "edited" ? 328 : mutation === "while-hidden" ? 329 : 326;
    const stockVersion = "fixture-" + total;
    return stockVersion === revision ? { kind: "unchanged", seriesConfirmed: true }
      : { kind: "current", total, totalScope: "all", stockVersion, seriesConfirmed: true };
  }
  const contactsStockOnly = profile === "contacts-stock-certified";
  const standardScope = profile === "contacts-standard-games" ? "game" : profile === "contacts-standard-games-and-manual" ? "standard" : null;
  const showContacts = profile === "all" || profile === "partial" || profile === "contacts" || contactsUnavailable || contactsAbsent || contactsEmpty || contactsStockOnly || contactsUpdating || contactsLive || contactsReplay !== null || standardScope !== null;
  const showLoyalty = profile === "all" || profile === "partial" || profile === "loyalty" || profile === "no-program" || profile === "games-unavailable" || contactsUnavailable || contactsUpdating || workerLive;
  const dayPoints = getActivityPoints(true, true);
  const contactIndicators = Promise.resolve<ContactsHomeIndicators | null>(contactsReplay ?? (contactsUnavailable || contactsAbsent ? {
    state: contactsAbsent ? "absent" : "unavailable", total: null, sources: { game: "unavailable", manual: "unavailable", loyalty: "unavailable" },
    verifiedAt: null, timeZone: null, days: [],
  } : showContacts ? {
    state: profile === "partial" || contactsStockOnly || contactsUpdating || standardScope ? "partial" : "complete",
    total: profile === "partial" || contactsUpdating ? null : contactsEmpty || standardScope === "game" ? 0 : 326,
    ...(standardScope && { totalScope: standardScope, seriesScope: standardScope }),
    ...(contactsUpdating && { totalStatus: "updating" as const }),
    sources: { game: "complete", manual: profile === "partial" ? "partial" : "complete", loyalty: "absent" },
    verifiedAt: "2026-11-30T00:00:00.000Z", timeZone: "Europe/Paris",
    days: dayPoints.map((point, index) => ({ date: point.label,
      count: contactsStockOnly || (standardScope && index < 25) || ((profile === "partial" || contactsUpdating) && index % 4 === 2)
        ? null : contactsEmpty || standardScope === "game" ? 0 : index % 5,
    })),
  } : null));
  const loyalty = Promise.resolve<LoyaltyHomeIndicators | null>(!showLoyalty ? null : profile === "no-program" || worker?.sources.loyalty === "absent" ?
    { state: "no_program" } : { state: "ready", cards: 84, stamps: 312, rewards: 28, shared: false,
      days: dayPoints.map((point, index) => ({ date: point.label, cards: index % 6, stamps: index % 9 })) });
  const canWrite = profile !== "read-only";
  const home = profile ? {
    header: <MerchantHomeHeader contacts={Promise.resolve(showContacts)} checkout={Promise.resolve(showLoyalty)}
      canCreate={canWrite} canRedeem={canWrite} workspaceView={false} />,
    overview: <MerchantHomeOverview games={profile === "games-unavailable" ? null : { active: 3, participations: 1482,
      redeemed: 91, consumption: 76 }} contacts={contactIndicators} loyalty={loyalty} canConfigure={Promise.resolve(true)}
      refreshContactsStock={contactsUpdating ? refreshContactsStock : undefined}
      contactsStockWatch={contactsLive || worker?.stockVersion ? { revision: worker?.stockVersion ?? "fixture-326", read: watchContactsStock } : undefined} />,
    activity: <MerchantHomeActivity games={profile === "games-unavailable" ? null : dayPoints.map(day => ({
      date: day.label, values: [day.scans, day.participations],
    }))} contacts={contactIndicators} loyalty={loyalty} />,
    canWrite,
  } : undefined;
  const content = <MerchantHomeContactsVisibility><MerchantDashboardContent dashboard={dashboard} contacts={Promise.resolve(contacts)} query=""
    isWorkspaceView={scenario === "workspace"} home={home} /></MerchantHomeContactsVisibility>;

  return (
    <MerchantShell merchant={merchant} user={user} locations={locations}
      activeLocationId={merchant.id} isSaasAdmin={false} contactsVisible={showContacts}
      initialAlerts={profile ? Promise.resolve({ ...EMPTY_MERCHANT_ALERTS, lowStockCount: 1 }) : undefined}
      loyaltyVisible={showLoyalty} loyaltyStatisticsVisible={showLoyalty}>
      {!profile && <p className="mb-3 text-xs font-medium text-ash">Capture de revue · données de fixture locale</p>}
      {params.slow === "1" ? (
        <Suspense fallback={<DashboardLoading />}><DelayedProof>{content}</DelayedProof></Suspense>
      ) : content}
    </MerchantShell>
  );
}
