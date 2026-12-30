/** Closed route families only: never send user-defined path segments. */
export const APPLICATION_ANALYTICS_PAGES = [
  "/", "/connexion", "/inscription", "/mot-de-passe-oublie", "/connexion/google/callback", "/onboarding", "/merchant",
  // Classified for the closed route registry; before_send explicitly drops this page and its exit events.
  "/reinitialiser-mot-de-passe",
  "/campaigns", "/campaigns/new", "/campaigns/new/guided",
  "/campaigns/[id]/edit", "/campaigns/[id]/edit/guided", "/campaigns/[id]/poster", "/campaigns/[id]/visuals", "/campaigns/[id]/email",
  "/data", "/account", "/contact", "/locations", "/backgrounds", "/affiliates", "/caisse", "/caisse/fidelite", "/support",
  "/contacts", "/contacts/new", "/contacts/[id]", "/loyalty", "/loyalty/statistics",
  "/team", "/team/accept", "/team/verified", "/fidelite/[scope]",
  "/admin", "/admin/campaigns", "/admin/campaigns/new", "/admin/campaigns/[id]/edit", "/admin/campaigns/[id]/poster", "/admin/campaigns/[id]/visuals", "/admin/prize-suggestions", "/admin/loyalty-pilots",
  "/campaign/[id]", "/campaign/[id]/preview-embed", "/redeem/[code]",
] as const;

export function isTeamInvitationPage(pathname: string | null) {
  return pathname === "/team/accept" || pathname === "/team/verified";
}

export function isLoyaltyIdentityPage(pathname: string | null) {
  return pathname !== null && (pathname === "/caisse/fidelite" || pathname === "/loyalty/statistics" || pathname === "/admin/loyalty-pilots" || /^\/fidelite\/[^/?#]+$/.test(pathname));
}

const routes = APPLICATION_ANALYTICS_PAGES.map(route => ({
  route,
  pattern: new RegExp("^" + route.replace(/\[(?:id|code|scope)\]/g, "[^/?#]+") + "$"),
}));

export function safeApplicationAnalyticsPage(pathname: string) {
  if (/[?#]/.test(pathname)) return undefined;
  if (pathname === "/contacts/create" || pathname === "/contacts/export" || pathname === "/contacts/export-unified" || pathname === "/contacts/filter") return undefined;
  return routes.find(({ pattern }) => pattern.test(pathname))?.route;
}
