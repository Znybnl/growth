"use client";

import { isPublicGamePage } from "@/lib/cookie-preferences-visibility";
import { isLoyaltyIdentityPage, isTeamInvitationPage, safeApplicationAnalyticsPage } from "@/lib/analytics-routes";
import {
  safeAnalyticsReferringDomain,
  safeAnalyticsReferringDomainValue,
  safeAnalyticsUtm,
} from "@/lib/analytics-attribution";
import type { ProductAnalyticsEvent, ProductAnalyticsProperties } from "@/lib/product-analytics-events";

const key = process.env.NEXT_PUBLIC_POSTHOG_KEY;
const enabled = Boolean(key) && process.env.NEXT_PUBLIC_POSTHOG_ENABLED !== "false";
const instanceName = "okado_cookieless";
const trackingVersion = "v2";
const allowedEvents = new Set([
  "$pageview",
  "signup_started",
  "signup_failed",
  "signup_completed",
]);

type PostHogClient = typeof import("posthog-js").default;
type CookielessEvent = "signup_started" | "signup_failed" | "signup_completed";
let client: PostHogClient | null = null;
let loading: Promise<PostHogClient | null> | null = null;

function isRestrictedCookielessPath(pathname: string) {
  return isPublicGamePage(pathname) || isLoyaltyIdentityPage(pathname) || isTeamInvitationPage(pathname) || pathname.startsWith("/redeem/");
}

function safeSlug(value: unknown) {
  return typeof value === "string" && value.length <= 80 && /^[a-z0-9][a-z0-9._-]*$/i.test(value)
    ? value.toLowerCase()
    : undefined;
}

function pageContext(href: string) {
  try {
    const url = new URL(href, window.location.origin);
    const page = safeApplicationAnalyticsPage(url.pathname);
    if (!page || isRestrictedCookielessPath(url.pathname)) return undefined;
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
            const page = safeApplicationAnalyticsPage(typeof properties.page === "string" ? properties.page : "");
            if (!page || page === "/redeem/[code]" || isPublicGamePage(page) || isLoyaltyIdentityPage(page) || isTeamInvitationPage(page)) return null;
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
            if (event.event !== "$pageview") {
              const method = safeSlug(properties.method);
              if (method === "email" || method === "google") safeProperties.method = method;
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

function capture(event: "$pageview" | CookielessEvent, href: string, properties: ProductAnalyticsProperties = {}) {
  const route = pageContext(href);
  if (!route) return false;
  const safeProperties: ProductAnalyticsProperties = {
    ...route,
    source: "client",
    measurementMode: "cookieless",
    trackingVersion,
    environment: process.env.NEXT_PUBLIC_VERCEL_ENV || "local",
  };
  if (event !== "$pageview") {
    const method = safeSlug(properties.method);
    if (method === "email" || method === "google") safeProperties.method = method;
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

export function captureCookielessProductEvent(event: ProductAnalyticsEvent, properties: ProductAnalyticsProperties = {}) {
  if (event !== "signup_started" && event !== "signup_failed" && event !== "signup_completed") return false;
  return capture(event, window.location.href, properties);
}
