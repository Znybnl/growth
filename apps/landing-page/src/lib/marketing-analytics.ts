"use client";

import { hasAnalyticsConsent } from "@/lib/analytics-consent";
import { captureWithAnalyticsConsent } from "@/lib/consent-managed-analytics";
import { safeAnalyticsReferringDomain, safeAnalyticsUtm } from "@/lib/analytics-attribution";
import { captureCookielessMarketingEvent } from "@/lib/cookieless-analytics";

const posthogKey = process.env.NEXT_PUBLIC_POSTHOG_KEY;
const posthogEnabled = process.env.NEXT_PUBLIC_POSTHOG_ENABLED !== "false";

export type MarketingAnalyticsProperties = Record<string, string | number | boolean | undefined>;

export function captureMarketingEvent(
  event: "marketing_cta_clicked" | "marketing_demo_started" | "marketing_demo_completed",
  properties?: MarketingAnalyticsProperties,
) {
  if (!posthogKey || !posthogEnabled) return;

  const params = new URLSearchParams(window.location.search);
  const page = window.location.pathname;
  captureCookielessMarketingEvent(event, properties);
  if (!hasAnalyticsConsent()) return;
  void captureWithAnalyticsConsent((posthog) => {
    posthog.capture(event, {
      ...properties,
      page,
      utmSource: safeAnalyticsUtm(params.get("utm_source")),
      utmMedium: safeAnalyticsUtm(params.get("utm_medium")),
      utmCampaign: safeAnalyticsUtm(params.get("utm_campaign")),
      referringDomain: safeAnalyticsReferringDomain(document.referrer),
      source: "client",
      trackingVersion: "v1",
      environment: process.env.NEXT_PUBLIC_VERCEL_ENV || "local",
    }, event === "marketing_cta_clicked" ? { transport: "sendBeacon", send_instantly: true } : undefined);
  });
}
