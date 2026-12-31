"use client";

import { CashierPolicyLink, loyaltyCashierPath } from "./cashier-policy-link";
import { usePathname, useRouter } from "next/navigation";
import { BarChart3, CircleAlert, CircleCheck, CircleDollarSign, CircleHelp, Clock3, Cookie, Gamepad2, Gift, LayoutDashboard, MailWarning, PackageX, Plus, Star, TriangleAlert, UserRound, UsersRound, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState, useTransition, type KeyboardEvent, type ReactNode } from "react";

import { SignOutButton } from "@/components/auth/sign-out-button";
import { MerchantAlertsProvider, useMerchantAlerts } from "@/components/merchant/merchant-alerts-provider";
import { EMPTY_MERCHANT_ALERTS, type MerchantAlerts } from "@/lib/merchant-alerts";
import { MerchantSessionGuard } from "@/components/merchant/merchant-session-guard";
import { LoyaltyNavigationContext, type LoyaltyDestination } from "@/components/merchant/loyalty-navigation";
import { ContactsNavigationContext, type ContactsVisit } from "@/components/merchant/contacts-scroll-memory";
import { ContactsPageSkeleton } from "@/components/merchant/contacts-page-skeleton";
import { LoyaltyPageSkeleton } from "@/components/merchant/loyalty-page-skeleton";
import { MerchantPageSkeleton } from "@/components/merchant/merchant-page-skeleton";
import { LocationSwitcher } from "@/components/merchant/location-switcher";
import { Button } from "@/components/ui/button";
import { APP_NAME_CAPITALIZED } from "@/lib/branding";
import { getMerchantBillingSummary } from "@/lib/billing";
import { MerchantAnalyticsIdentity } from "@/components/merchant/merchant-analytics-identity";
import { getPlatformAdminNavigationItems } from "@/lib/platform-admin-navigation";
import { Merchant, MerchantLocationAccess, MerchantUser } from "@/lib/types";
import { isAnalyticsConfigured } from "@/lib/consent-managed-analytics";
import { openCookiePreferences } from "@/lib/cookie-preferences-control";

type MerchantShellProps = {
  children: React.ReactNode;
  initialAlerts?: Promise<MerchantAlerts | null>;
  merchant: Merchant;
  user: MerchantUser;
  locations: MerchantLocationAccess[];
  activeLocationId: string;
  isSaasAdmin: boolean;
  contactsVisible?: boolean;
  loyaltyVisible?: boolean;
  loyaltyStatisticsVisible?: boolean;
  teamVisible?: boolean;
  syntheticOnly?: boolean;
  syntheticContactsNavigation?: { listPath: string; returnFrom: string };
};

const navItems: Array<{ href: string; label: string; icon: LucideIcon }> = [
  { href: "/", label: "Accueil", icon: LayoutDashboard },
  { href: "/campaigns", label: "Mes jeux", icon: Gamepad2 },
  { href: "/data", label: "Résultats", icon: BarChart3 },
  { href: "/caisse", label: "Valider un retrait", icon: CircleDollarSign },
  { href: "/account", label: "Mon compte", icon: UserRound },
];

// Authenticated workspace pages render mutable operational data. Keeping them
// out of the shell prefetch cache avoids showing a snapshot captured before a
// successful mutation when the merchant navigates back to the page.
const prefetchedNavRoutes = new Set<string>();
const menuFocusable = 'a[href], button:not([disabled]):not([tabindex="-1"])';

function AlertContents({ icon: Icon, children, count }: { icon: LucideIcon; children: ReactNode; count: number }) {
  return (<>
    <span className="okado-sidebar-alert-icon"><Icon size={14} aria-hidden="true" /></span>
    <span>{children}</span>
    <span className="okado-sidebar-alert-count">{count}</span>
  </>);
}

export function MerchantShell(props: MerchantShellProps) {
  if (process.env.NODE_ENV === "development" && props.syntheticOnly) return <MerchantShellContent {...props} />;
  return (
    <MerchantAlertsProvider key={props.user.id + ":" + props.activeLocationId} initialAlerts={props.initialAlerts}>
      <MerchantShellContent {...props} />
    </MerchantAlertsProvider>
  );
}

function MerchantShellContent({ children, merchant, user, locations, activeLocationId, isSaasAdmin, contactsVisible, loyaltyVisible, loyaltyStatisticsVisible, teamVisible, syntheticOnly, syntheticContactsNavigation }: MerchantShellProps) {
  const isolated=process.env.NODE_ENV === "development" && syntheticOnly === true;
  const pathname = usePathname();
  const router = useRouter();
  const adminNavItems = getPlatformAdminNavigationItems(isSaasAdmin);
  const [menuOpen, setMenuOpen] = useState(false);
  const mainRef = useRef<HTMLElement>(null);
  const contactsPath = (isolated && syntheticContactsNavigation?.listPath) || "/contacts";
  const syntheticReturn = isolated && pathname === syntheticContactsNavigation?.returnFrom;
  const contactsKey = JSON.stringify([user.id, merchant.workspaceId ?? merchant.id, activeLocationId, user.role, Boolean(contactsVisible)]);
  const rememberedContacts = useRef<{ key: string; visit?: ContactsVisit; forgetSearch?: boolean } | null>(null);
  const [pendingContacts, startContactsNavigation] = useTransition();
  const showContactsLoading = pendingContacts && pathname !== contactsPath;
  const contactsNavigation = useMemo(() => ({
    read: () => {
      const previous = rememberedContacts.current;
      return previous?.key === contactsKey && previous.visit && Date.now() - previous.visit.time < 30 * 60_000
        ? previous.visit : undefined;
    },
    remember: (visit: ContactsVisit) => { if (contactsVisible) rememberedContacts.current = { key: contactsKey, visit }; },
    forget: () => { rememberedContacts.current = { key: contactsKey, forgetSearch: true }; },
  }), [contactsKey, contactsVisible]);
  useEffect(() => {
    if (rememberedContacts.current?.key !== contactsKey) rememberedContacts.current = null;
  }, [contactsKey]);
  const [loyaltyDestination, setLoyaltyDestination] = useState<LoyaltyDestination | null>(null);
  const [loyaltyPending, startLoyaltyNavigation] = useTransition();
  const pendingLoyaltyPage = loyaltyPending && loyaltyDestination !== pathname ? loyaltyDestination : null;

  const navigateToLoyalty = useCallback((href: LoyaltyDestination) => {
    if (mainRef.current) mainRef.current.scrollTop = 0;
    setLoyaltyDestination(href);
    startLoyaltyNavigation(() => router.push(href));
  }, [router]);
  const menuRef = useRef<HTMLElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const [locationChangeTarget, setLocationChangeTarget] = useState<string | null>(null);
  const [campaignsVersion, setCampaignsVersion] = useState<string | null>(null);
  const merchantAlerts = useMerchantAlerts() ?? EMPTY_MERCHANT_ALERTS;
  const failedRewardEmails = merchantAlerts.emailCount;
  const billing = useMemo(() => getMerchantBillingSummary(merchant), [merchant]);
  const accountDisplayName = `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim() || user.email;
  const accountInitials = `${user.firstName?.[0] ?? ""}${user.lastName?.[0] ?? ""}`.toUpperCase() || "OK";

  useEffect(() => {
    // The browser may restore a previous document or a Next page segment on
    // Back/Forward. Revalidate private Contacts before that snapshot is shown.
    const onContacts = () => /^\/contacts(?:\/|$)/.test(window.location.pathname);
    const conceal = () => { if (mainRef.current) mainRef.current.style.visibility = "hidden"; };
    const refresh = () => {
      if (!onContacts()) return;
      conceal();
      window.location.reload();
    };
    const hide = (event: PageTransitionEvent) => { if (event.persisted && onContacts()) conceal(); };
    const restore = (event: PageTransitionEvent) => { if (event.persisted) refresh(); };
    window.addEventListener("popstate", refresh);
    window.addEventListener("pagehide", hide);
    window.addEventListener("pageshow", restore);
    return () => {
      window.removeEventListener("popstate", refresh);
      window.removeEventListener("pagehide", hide);
      window.removeEventListener("pageshow", restore);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;

    const trigger = menuButtonRef.current;
    const desktop = window.matchMedia("(min-width: 1024px)");
    const wideWizard = window.matchMedia("(min-width: 1200px)");
    const closeOnDesktop = () => {
      const isWizardPage = Boolean(document.querySelector(".okado-wizard"));
      if (desktop.matches && (!isWizardPage || wideWizard.matches)) setMenuOpen(false);
    };
    desktop.addEventListener("change", closeOnDesktop);
    wideWizard.addEventListener("change", closeOnDesktop);
    const frame = window.requestAnimationFrame(() => closeButtonRef.current?.focus());
    return () => {
      desktop.removeEventListener("change", closeOnDesktop);
      wideWizard.removeEventListener("change", closeOnDesktop);
      window.cancelAnimationFrame(frame);
      trigger?.focus();
    };
  }, [menuOpen]);

  function handleMenuKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (!menuOpen || event.defaultPrevented) return;
    if (event.key === "Escape") {
      event.preventDefault();
      setMenuOpen(false);
      return;
    }
    if (event.key !== "Tab" || !menuRef.current) return;

    const controls = Array.from(menuRef.current.querySelectorAll<HTMLElement>(menuFocusable));
    const first = controls[0];
    const last = controls.at(-1);
    if (event.shiftKey && document.activeElement === first && last) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last && first) {
      event.preventDefault();
      first.focus();
    }
  }

  useEffect(() => {
    const closeMenuAfterGuardedNavigation = () => setMenuOpen(false);
    window.addEventListener("merchant-navigation-guard-complete", closeMenuAfterGuardedNavigation);
    return () => window.removeEventListener("merchant-navigation-guard-complete", closeMenuAfterGuardedNavigation);
  }, []);

  useEffect(() => {
    const handleCampaignsUpdated = () => {
      // /campaigns is prefetched by the shell. A versioned URL prevents the
      // next navigation from reusing the snapshot captured before a save.
      setCampaignsVersion(String(Date.now()));
    };

    window.addEventListener("campaigns-updated", handleCampaignsUpdated);
    return () => window.removeEventListener("campaigns-updated", handleCampaignsUpdated);
  }, []);

  useEffect(() => {
    const handleLocationChanging = (event: Event) => {
      const target = (event as CustomEvent<{ locationId?: string }>).detail?.locationId;
      if (target) {
        rememberedContacts.current = null;
        setLocationChangeTarget(target);
      }
    };
    const handleLocationChangeError = () => setLocationChangeTarget(null);
    window.addEventListener("merchant-location-changing", handleLocationChanging);
    window.addEventListener("merchant-location-change-error", handleLocationChangeError);
    return () => {
      window.removeEventListener("merchant-location-changing", handleLocationChanging);
      window.removeEventListener("merchant-location-change-error", handleLocationChangeError);
    };
  }, []);

  function isActive(href: string) {
    if (href === "/") return pathname === "/";
    if (href === "/loyalty") return pathname === href;
    // The administration overview must not remain active on its child pages.
    return href === "/admin" ? pathname === "/admin" : pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <div className="okado-workspace-shell h-screen overflow-hidden bg-soft-white text-carbon">
      {!isolated && <MerchantAnalyticsIdentity accountMerchantId={user.merchantId} userId={user.id} activeMerchantId={merchant.id} email={user.email} />}
      {!isolated && <MerchantSessionGuard userId={user.id} />}
      {menuOpen ? (
        <button
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          className="fixed inset-0 z-30 bg-midnight-ink/20 lg:hidden"
          onClick={() => setMenuOpen(false)}
        />
      ) : null}

      <aside
        ref={menuRef}
        inert={(isolated && !syntheticReturn) || undefined}
        id="merchant-navigation"
        aria-label="Navigation de l’espace de travail"
        onKeyDown={handleMenuKeyDown}
        className={`okado-merchant-sidebar fixed inset-y-0 left-0 z-40 w-[248px] border-r border-fog bg-white text-carbon transition-transform duration-200 lg:visible lg:translate-x-0 ${menuOpen ? "visible translate-x-0" : "invisible -translate-x-full"}`}
      >
        <div
          role={menuOpen ? "dialog" : undefined}
          aria-modal={menuOpen || undefined}
          aria-label={menuOpen ? "Navigation de l’espace de travail" : undefined}
          className="okado-sidebar-scroll flex h-full flex-col overflow-y-auto overscroll-contain [&>*]:shrink-0"
        >
          <div className="flex items-center gap-3 p-1">
            <div className="flex size-10 items-center justify-center rounded-[4px] bg-primary-action-accent text-white">
              <Star className="size-5 fill-white" aria-hidden="true" />
            </div>
            <h1 className="truncate text-[22px] font-semibold leading-none tracking-[-0.05em] text-carbon">
              {APP_NAME_CAPITALIZED}
            </h1>
            <button
              ref={closeButtonRef}
              type="button"
              aria-label="Fermer le menu"
              className="ml-auto grid size-10 shrink-0 place-items-center rounded-[4px] border border-fog text-graphite hover:bg-purple-haze lg:hidden"
              onClick={() => setMenuOpen(false)}
            >
              <X size={18} aria-hidden="true" />
            </button>
          </div>

          <Button asChild variant="primary" className="okado-sidebar-cta">
            <CashierPolicyLink href="/campaigns/new/guided" prefetch={false} onClick={() => setMenuOpen(false)}>
              <Plus size={17} aria-hidden="true" />
              Créer un jeu
            </CashierPolicyLink>
          </Button>

          <nav aria-label="Navigation marchand" className="mt-1.5 space-y-0.5">
            {[...navItems.slice(0, 3), ...(contactsVisible ? [{ href: "/contacts", label: "Contacts", icon: UsersRound }] : []), ...(loyaltyVisible ? [{ href: "/loyalty", label: "Fidélité", icon: Gift }] : []), ...(loyaltyStatisticsVisible ? [{ href: "/loyalty/statistics", label: "Statistiques fidélité", icon: BarChart3 }] : []), ...navItems.slice(3), ...(teamVisible ? [{ href: "/team", label: "Équipe", icon: UsersRound }] : [])].map(({ href, label, icon: Icon }) => (
              <CashierPolicyLink
                key={href}
                href={href === "/contacts" ? contactsPath + (isolated && syntheticContactsNavigation ? "?live=1" : "") : href === "/campaigns" && campaignsVersion ? `/campaigns?updated=${campaignsVersion}` : href}
                prefetch={prefetchedNavRoutes.has(href)}
                aria-current={isActive(href === "/contacts" ? contactsPath : href) ? (pathname === (href === "/contacts" ? contactsPath : href) ? "page" : "location") : undefined}
                className="okado-sidebar-link"
                onNavigate={event => {
                  if (href === "/contacts" && (!isolated || syntheticReturn)) {
                    event.preventDefault();
                    if (pathname === contactsPath) return;
                    const choice = contactsNavigation.read();
                    const params = new URLSearchParams(choice?.selectors);
                    if (isolated) params.set("live", "1");
                    else if (rememberedContacts.current?.key === contactsKey && rememberedContacts.current.forgetSearch) params.set("search_error", "1");
                    startContactsNavigation(() => router.push(contactsPath + (params.size ? "?" + params : ""), { scroll: !choice }));
                    return;
                  }
                  if ((href === "/loyalty" || href === "/loyalty/statistics") && href !== pathname) {
                    event.preventDefault();
                    navigateToLoyalty(href);
                  }
                }}
                onClick={() => setMenuOpen(false)}
              >
                <Icon size={16} aria-hidden="true" />
                <span>{label}</span>
              </CashierPolicyLink>
            ))}
          </nav>

          <div className="okado-sidebar-operations">
            {billing.isSubscribed ? (
              <div className="okado-sidebar-status" data-status="active">
                <CircleCheck size={16} aria-hidden="true" />
                <span>Abonnement actif</span>
              </div>
            ) : billing.isTrialActive ? (
              <div className="okado-sidebar-status">
                <Clock3 size={16} aria-hidden="true" />
                <span>Essai gratuit : {billing.daysLeftInTrial === 0
                  ? "dernier jour"
                  : `${billing.daysLeftInTrial} ${billing.daysLeftInTrial === 1 ? "jour restant" : "jours restants"}`}</span>
              </div>
            ) : (
              <div className="okado-sidebar-status" data-status="expired">
                <CircleAlert size={16} aria-hidden="true" />
                <span>Votre période d&apos;essai est terminée. Activez votre abonnement pour relancer vos jeux.</span>
              </div>
            )}

            {Boolean(merchantAlerts.exhaustedStockCount || merchantAlerts.lowStockCount || failedRewardEmails) && (
              <section aria-label="Alertes" className="okado-sidebar-alerts">
                <p>Alertes</p>
                {merchantAlerts.exhaustedStockCount > 0 && (
                  <CashierPolicyLink href="/data" className="okado-sidebar-alert" data-tone="danger"
                    aria-label={`${merchantAlerts.exhaustedStockCount} ${merchantAlerts.exhaustedStockCount === 1 ? "lot épuisé" : "lots épuisés"}`}
                    onClick={() => setMenuOpen(false)}>
                    <AlertContents icon={PackageX} count={merchantAlerts.exhaustedStockCount}>
                      {merchantAlerts.exhaustedStockCount === 1 ? "Lot épuisé" : "Lots épuisés"}
                    </AlertContents>
                  </CashierPolicyLink>
                )}
                {merchantAlerts.lowStockCount > 0 && (
                  <CashierPolicyLink href="/data" className="okado-sidebar-alert" data-tone="warning"
                    aria-label={`Stock faible sur ${merchantAlerts.lowStockCount} lot${merchantAlerts.lowStockCount === 1 ? "" : "s"}`}
                    onClick={() => setMenuOpen(false)}>
                    <AlertContents icon={TriangleAlert} count={merchantAlerts.lowStockCount}>Stock faible</AlertContents>
                  </CashierPolicyLink>
                )}
                {merchantAlerts.emailCount > 0 ? (
                  <CashierPolicyLink
                    href={
                      merchantAlerts.emailCampaignId
                        ? `/data?campaign=${encodeURIComponent(merchantAlerts.emailCampaignId)}&emailStatus=attention`
                        : "/data?emailStatus=attention"
                    }
                    className="okado-sidebar-alert"
                    data-tone="info"
                    aria-label={`${failedRewardEmails} e-mail${failedRewardEmails > 1 ? "s" : ""} de gain à vérifier`}
                    onClick={async (event) => {
                      const modified = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0;
                      if (!modified) event.preventDefault();
                      const campaignId = merchantAlerts.emailCampaignId;
                      const destination = campaignId ? `/data?campaign=${encodeURIComponent(campaignId)}&emailStatus=attention` : "/data?emailStatus=attention";
                      setMenuOpen(false);
                      if (campaignId) {
                        try {
                          for (let i = 0; i < merchantAlerts.emailSnapshot.length; i += 10000) {
                            const response = await fetch("/api/merchant/email-alerts", { method: "POST", headers: { "Content-Type": "application/json" },
                              body: JSON.stringify({ campaignId, snapshot: merchantAlerts.emailSnapshot.slice(i, i + 10000) }) });
                            if (!response.ok) break;
                          }
                        } catch { /* A failed acknowledgement leaves the alert visible. */ }
                        window.dispatchEvent(new CustomEvent("merchant-alerts-refresh"));
                      }
                      if (!modified) {
                        if (pathname === loyaltyCashierPath) window.location.assign(destination);
                        else router.push(destination);
                      }
                    }}
                  >
                    <AlertContents icon={MailWarning} count={failedRewardEmails}>
                      {failedRewardEmails === 1 ? "E-mail" : "E-mails"} de gain à vérifier
                    </AlertContents>
                  </CashierPolicyLink>
                ) : null}
              </section>
            )}
          </div>

          {adminNavItems.length > 0 && (
            <div className="mt-7 border-t border-fog pt-5">
              <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-[0.13em] text-graphite">
                Administration plateforme
              </p>
              <nav aria-label="Administration plateforme" className="space-y-0.5">
                {adminNavItems.map(({ href, label, icon: Icon }) => (
                  <CashierPolicyLink key={href} href={href} prefetch={false}
                    aria-current={isActive(href) ? (pathname === href ? "page" : "location") : undefined}
                    className="okado-sidebar-link"
                    onClick={() => setMenuOpen(false)}>
                    <Icon size={16} aria-hidden="true" />
                    <span>{label}</span>
                  </CashierPolicyLink>
                ))}
              </nav>
            </div>
          )}

          <div className="okado-sidebar-footer mt-auto">
            <div className="flex min-h-[39px] items-center gap-2 px-1.5 pt-0.5 pb-1.5">
              {user.authProvider === "google" && user.avatarUrl ? (
                <div
                  role="img"
                  aria-label="Photo de profil Google"
                  className="size-[30px] shrink-0 rounded-full bg-cover bg-center"
                  style={{ backgroundImage: `url(${user.avatarUrl})` }}
                />
              ) : (
                <div className="grid size-[30px] shrink-0 place-items-center rounded-full bg-purple-haze text-xs font-semibold text-aubergine">
                  {accountInitials}
                </div>
              )}
              <p className="min-w-0 truncate text-[13px] font-medium" title={accountDisplayName}>{accountDisplayName}</p>
            </div>
            <CashierPolicyLink href="/contact" prefetch={false} className="okado-sidebar-action"
              aria-current={isActive("/contact") ? "page" : undefined}
              onClick={() => setMenuOpen(false)}>
              <CircleHelp size={15} aria-hidden="true" />
              Aide et contact
            </CashierPolicyLink>
            <SignOutButton fullDocument={pathname === loyaltyCashierPath} />
            {isAnalyticsConfigured && (
              <button type="button" aria-controls="okado-cookie-preferences" className="okado-sidebar-action"
                onClick={(event) => {
                  const trigger = window.matchMedia("(min-width: 1024px)").matches ? event.currentTarget : menuButtonRef.current;
                  setMenuOpen(false);
                  openCookiePreferences(trigger);
                }}>
                <Cookie size={15} aria-hidden="true" />
                Gérer les cookies
              </button>
            )}
          </div>
        </div>
      </aside>

      <div inert={menuOpen} className="flex h-full min-w-0 flex-col lg:ml-[248px]">
        <header className="sticky top-0 z-30 border-b border-fog bg-soft-white/92 backdrop-blur-sm">
          <div className="flex min-h-[56px] items-center gap-4 px-4 py-3 lg:px-7">
            <button
              ref={menuButtonRef}
              type="button"
              disabled={isolated}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] border border-border bg-white lg:hidden"
              onClick={() => setMenuOpen((current) => !current)}
              aria-expanded={menuOpen}
              aria-haspopup="dialog"
              aria-controls="merchant-navigation"
              aria-label={menuOpen ? "Fermer le menu" : "Ouvrir le menu"}
            >
              <span className="space-y-1">
                <span className="block h-0.5 w-4 bg-graphite" />
                <span className="block h-0.5 w-4 bg-graphite" />
                <span className="block h-0.5 w-4 bg-graphite" />
              </span>
            </button>
            <div className="min-w-0 flex-1" />
            <LocationSwitcher key={activeLocationId} locations={locations} activeLocationId={activeLocationId} />
          </div>
        </header>

        <main ref={mainRef} aria-busy={showContactsLoading || Boolean(pendingLoyaltyPage) || (locationChangeTarget !== null && locationChangeTarget !== activeLocationId)}
          data-contacts-pending={showContactsLoading || undefined}
          data-loyalty-pending={locationChangeTarget === null ? pendingLoyaltyPage ?? undefined : undefined}
          className="min-h-0 min-w-0 flex-1 overflow-y-auto overflow-x-hidden px-3 py-6 lg:pr-6 lg:pl-8">
          {locationChangeTarget !== null && locationChangeTarget !== activeLocationId ? <MerchantPageSkeleton /> : (
            <LoyaltyNavigationContext.Provider value={navigateToLoyalty}>
              {pendingLoyaltyPage && <LoyaltyPageSkeleton immediate statistics={pendingLoyaltyPage === "/loyalty/statistics"} />}
              <ContactsNavigationContext.Provider value={contactsNavigation}>
                {showContactsLoading ? <ContactsPageSkeleton /> : children}
              </ContactsNavigationContext.Provider>
            </LoyaltyNavigationContext.Provider>
          )}
        </main>
      </div>
    </div>
  );
}
