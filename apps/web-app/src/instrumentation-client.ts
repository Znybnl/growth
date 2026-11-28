import { startConsentManagedAnalytics } from "@/lib/consent-managed-analytics";
import { captureCookielessPageView, startCookielessAnalytics } from "@/lib/cookieless-analytics";
import { isPublicGamePage } from "@/lib/cookie-preferences-visibility";

startConsentManagedAnalytics();
if (!isPublicGamePage(window.location.pathname) && !window.location.pathname.startsWith("/redeem/")) {
  startCookielessAnalytics();
  captureCookielessPageView(window.location.href);
}

export function onRouterTransitionStart(url: string) {
  captureCookielessPageView(url);
}
