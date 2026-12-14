"use client";

import { isPublicGamePage } from "@/lib/cookie-preferences-visibility";
import { safeAnalyticsPage } from "@/lib/consent-managed-analytics";
import {
  safeAnalyticsReferringDomain,
  safeAnalyticsReferringDomainValue,
  safeAnalyticsUtm,
} from "@/lib/analytics-attribution";

const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
const enabled = Boolean(key) && process.env.NEXT_PUBLIC_POSTHOG_ENABLED !== "false";
const instanceName = "okado_cookieless";
const trackingVersion = "v2";
const allowedEvents = new Set([
  "$pageview",
  "marketing_cta_clicked",
  "marketing_demo_started",
  "marketing_demo_completed",
]);

type PostHogClient = typeof import("posthog-js").default;
type MarketingEvent = "marketing_cta_clicked" | "marketing_demo_started" | "marketing_demo_completed";
let client: PostHogClient | null = null;
let loading: Promise<PostHogClient | null> | null = null;

function safeSlug(value: unknown) {
  return typeof value === "string" && value.length <= 80 && /^[a-z0-9][a-z0-9._-]*$/i.test(value)
    ? value.toLowerCase()
    : undefined;
}

function pageContext(href: string) {
  try {
    const url = new URL(href, window.location.origin);
    const page = safeAnalyticsPage(url.pathname);
    if (page === "/other" || isPublicGamePage(url.pathname)) return undefined;
    const utmSource = safeAnalyticsUtm(url.searchParams.get("utm_source"));
    const utmMedium = safeAnalyticsUtm(url.searchParams.get("utm_medium"));
    const utmCampaign = safeAnalyticsUtm(url.searchParams.get("utm_campaign"));
    const referringDomain = safeAnalyticsReferringDomain(document.referrer);
    return {
      page,
      ...(utmSource ? { utmSource } : {}),
      ...(utmMedium ? { utmMedium } : {}),
      ...(utmCampaign ? { utmCampaign } : {}),
      ...(referringDomain ? { referringDomain } : {}),
    };
  } catch {
    return undefined;
  }
}

function initialize() {
  if (!enabled || !key || typeof window === "undefined") return Promise.resolve(null);
  if (!loading) {
    loading = import("posthog-js").then(({ default: posthog }) => {
      if (!client) {
        client = posthog.init(key, {
          api_host: process.env.NEXT_PUBLIC_POSTHOG_HOST || "https://eu.i.posthog.com",
          cookieless_mode: "always",
          person_profiles: "never",
          persistence: "memory",
          disable_persistence: true,
          capture_pageview: false,
          capture_pageleave: false,
          request_batching: false,
          autocapture: false,
          capture_exceptions: false,
          capture_performance: false,
          disable_session_recording: true,
          disable_surveys: true,
          disable_product_tours: true,
          advanced_disable_flags: true,
          before_send: (event) => {
            if (!event || !allowedEvents.has(event.event)) return null;
            const properties = event.properties ?? {};
            const page = safeAnalyticsPage(typeof properties.page === "string" ? properties.page : "");
            if (page === "/other" || isPublicGamePage(page)) return null;
            const safeProperties: Record<string, string> = {
              page,
              source: "client",
              measurementMode: "cookieless",
              trackingVersion,
              environment: process.env.NEXT_PUBLIC_VERCEL_ENV || "local",
            };
            const utmSource = safeAnalyticsUtm(typeof properties.utmSource === "string" ? properties.utmSource : undefined);
            const utmMedium = safeAnalyticsUtm(typeof properties.utmMedium === "string" ? properties.utmMedium : undefined);
            const utmCampaign = safeAnalyticsUtm(typeof properties.utmCampaign === "string" ? properties.utmCampaign : undefined);
            const referringDomain = safeAnalyticsReferringDomainValue(typeof properties.referringDomain === "string" ? properties.referringDomain : undefined);
            if (utmSource) safeProperties.utmSource = utmSource;
            if (utmMedium) safeProperties.utmMedium = utmMedium;
            if (utmCampaign) safeProperties.utmCampaign = utmCampaign;
            if (referringDomain) safeProperties.referringDomain = referringDomain;
            if (event.event === "marketing_cta_clicked") {
              for (const name of ["cta", "location", "variant"]) {
                const value = safeSlug(properties[name]);
                if (value) safeProperties[name] = value;
              }
            } else if (event.event === "marketing_demo_started" || event.event === "marketing_demo_completed") {
              for (const name of ["variant", "specialty", "game_type"]) {
                const value = safeSlug(properties[name]);
                if (value) safeProperties[name] = value;
              }
            }
            delete event.$set;
            delete event.$set_once;
            event.properties = safeProperties;
            return event;
          },
        }, instanceName) ?? posthog;
      }
      return client;
    }).catch(() => {
      loading = null;
      return null;
    });
  }
  return loading;
}

function capture(event: "$pageview" | MarketingEvent, href: string, properties: Record<string, unknown> = {}) {
  const route = pageContext(href);
  if (!route) return false;
  const safeProperties: Record<string, string> = {
    ...route,
    source: "client",
    measurementMode: "cookieless",
    trackingVersion,
    environment: process.env.NEXT_PUBLIC_VERCEL_ENV || "local",
  };
  if (event === "marketing_cta_clicked") {
    for (const name of ["cta", "location", "variant"]) {
      const value = safeSlug(properties[name]);
      if (value) safeProperties[name] = value;
    }
  } else if (event === "marketing_demo_started" || event === "marketing_demo_completed") {
    for (const name of ["variant", "specialty", "game_type"]) {
      const value = safeSlug(properties[name]);
      if (value) safeProperties[name] = value;
    }
  }
  void initialize().then((posthog) => {
    if (!posthog) return;
    posthog.capture(event, safeProperties, { transport: "sendBeacon", send_instantly: true });
  });
  return true;
}

export function startCookielessAnalytics() {
  void initialize();
}

export function captureCookielessPageView(href: string) {
  return capture("$pageview", href);
}

export function captureCookielessMarketingEvent(event: MarketingEvent, properties: Record<string, unknown> = {}) {
  return capture(event, window.location.href, properties);
}
