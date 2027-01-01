import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { Gamepad2, Gift, PackageCheck, Plus, ScanLine, Users } from "lucide-react";
import { PageHeader } from "@/components/ui/workspace";
import { Indicator } from "./merchant-home-indicator";
import type { ContactsHomeStockWatch } from "./merchant-home-contacts-live";
import { MerchantHomeContactsStock } from "./merchant-home-contacts-stock";
import { getAuthenticatedMerchantRequest } from "@/lib/auth";
import { contactsHomeDaysStillValid, readContactsHomeIndicators, readContactsHomeStockConditionally,
  type ContactsHomeIndicators, type ContactsHomeStock, type ContactsHomeStockCheck, type ContactsHomeStockRefresh } from "@/lib/contacts-home-indicators-server";
import type { MerchantScopeContext } from "@/lib/customer-scope-evidence-server";
import styles from "./merchant-home-overview.module.css";
import type { LoyaltyHomeIndicators } from "@/lib/loyalty-home-indicators-server";

const number = new Intl.NumberFormat("fr-FR");
type Games = { active: number; participations: number; redeemed: number; consumption: number | null };
type HomeData = { games: Games | null; contacts: Promise<(ContactsHomeIndicators & { observedAt?: number }) | null>; loyalty: Promise<LoyaltyHomeIndicators | null> };

export function MerchantHomeHeader({ contacts, checkout, canCreate, canRedeem, workspaceView }: {
  contacts: Promise<boolean>; checkout: Promise<boolean>; canCreate: boolean; canRedeem: boolean; workspaceView: boolean;
}) {
  return <PageHeader className={styles.header} descriptionOnMobile title="Accueil" description="Jeux, contacts et fidélité de votre établissement."
    actions={<>
      <Suspense fallback={null}><QuickAction allowed={contacts} href="/contacts"><Users className="size-4" aria-hidden="true" />Consulter les contacts</QuickAction></Suspense>
      <Suspense fallback={null}><QuickAction allowed={checkout} href="/caisse/fidelite"><ScanLine className="size-4" aria-hidden="true" />Ouvrir la caisse Fidélité</QuickAction></Suspense>
      {canRedeem && !workspaceView && <Link href="/caisse" prefetch={false} className="okado-secondary-action gap-2 px-3 text-[13px]"><PackageCheck className="size-4" aria-hidden="true" />Valider un retrait</Link>}
      {canCreate && <Link href="/campaigns/new/guided" prefetch={false} className="okado-filled-action gap-2 px-3 text-[13px]"><Plus className="size-4" aria-hidden="true" />Créer un jeu</Link>}
    </>} />;
}

async function QuickAction({ allowed, href, children }: { allowed: Promise<boolean>; href: string; children: ReactNode }) {
  return await allowed ? <Link href={href} prefetch={false} className="okado-secondary-action gap-2 px-3 text-[13px]">{children}</Link> : null;
}

function Group({ title, icon, compact, children }: { title: string; icon: ReactNode; compact?: boolean; children: ReactNode }) {
  return <section className={"min-w-0 border-b border-fog p-4 last:border-b-0 md:border-r md:border-b-0 md:last:border-r-0 " + (compact ? "md:basis-[22%]" : "md:flex-1")}>
    <h3 className="flex items-center gap-2 border-b border-fog pb-2.5 text-sm font-semibold text-aubergine">{icon}{title}</h3>
    {children}
  </section>;
}

const grid = "mt-2 grid grid-cols-2 gap-x-3 gap-y-2";

export function MerchantHomeOverview({ games, contacts, loyalty, canConfigure, contactsBinding, refreshContactsStock, contactsStockWatch }: HomeData & {
  canConfigure: Promise<boolean>;
  contactsBinding?: Promise<MerchantScopeContext | null>;
  refreshContactsStock?: ContactsHomeStockRefresh;
  contactsStockWatch?: ContactsHomeStockWatch;
}) {
  return <section aria-labelledby="merchant-home-overview">
    <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
      <h2 id="merchant-home-overview" className="okado-section-title">Vue d’ensemble</h2>
      <details className="relative text-sm text-ash">
        <summary className="cursor-pointer font-semibold text-aubergine">Définitions</summary>
        <div className="okado-card absolute right-0 z-10 mt-2 w-72 space-y-2 p-4 text-sm">
          <p>Les jeux actifs, les contacts et les cartes actives correspondent à la situation actuelle.</p>
          <p>Les autres indicateurs cumulent l’activité de l’établissement. Le taux de consommation divise les lots retirés par les lots gagnés.</p>
          <p>Les cartes web et Wallet d’un même programme sont comptées une seule fois. La période du graphique ne change pas les indicateurs.</p>
        </div>
      </details>
    </div>
    <div data-testid="dashboard-kpis" className="okado-card flex min-w-0 flex-col overflow-visible p-0 md:flex-row">
      <Group title="Jeux" icon={<Gamepad2 className="size-4" aria-hidden="true" />}>
        <div className={grid}>
          <Indicator label="Jeux actifs" value={games ? number.format(games.active) : "—"} note={games ? "Actuellement" : "Données indisponibles"} href="/campaigns" />
          <Indicator label="Participations" value={games ? number.format(games.participations) : "—"} note={games ? "Depuis le lancement" : "Données indisponibles"} href="/data" />
          <Indicator label="Lots retirés" value={games ? number.format(games.redeemed) : "—"} note={games ? "Depuis le lancement" : "Données indisponibles"} href="/data" />
          <Indicator label="Taux de consommation" value={games?.consumption != null ? number.format(games.consumption) + " %" : "—"}
            note={!games ? "Données indisponibles" : games.consumption === null ? "Aucun lot gagné" : "Depuis le lancement"} href="/data" />
        </div>
      </Group>
      <Suspense fallback={null}><ContactsGroup result={contacts} binding={contactsBinding} fixtureRefresh={refreshContactsStock} fixtureWatch={contactsStockWatch} /></Suspense>
      <Suspense fallback={null}><LoyaltyGroup result={loyalty} canConfigure={canConfigure} /></Suspense>
    </div>
  </section>;
}

async function ContactsGroup({ result, binding, fixtureRefresh, fixtureWatch }: {
  result: HomeData["contacts"];
  binding?: Promise<MerchantScopeContext | null>;
  fixtureRefresh?: ContactsHomeStockRefresh;
  fixtureWatch?: ContactsHomeStockWatch;
}) {
  const data = await result;
  if (!data || data.state === "absent") return null;
  const { stockVersion, seriesVersion, seriesScope } = data;
  const initialStock = contactsStockForDisplay(data);
  const liveEligible = process.env.OKADO_CONTACTS_HOME_LIVE_REFRESH_ENABLED === "true" && stockVersion !== undefined && initialStock.total !== null;
  const access = liveEligible || data.totalStatus === "updating" ? await binding : null;
  const scopeId = access?.scopeId;
  const certified = data.days.filter(day => day.count !== null);

  async function refreshFromServer(): ReturnType<ContactsHomeStockRefresh> {
    "use server";
    if (!access || !scopeId) return null;
    const fresh = await getBoundContactsRequest(access);
    if (!fresh) return null;
    const current = await readContactsHomeIndicators(fresh, certified.length === 0, scopeId);
    if (current.state === "absent" || (current.state === "unavailable" && current.totalStatus !== "updating")) return null;
    return {
      stock: contactsStockForDisplay(current),
      seriesValid: seriesScope === current.seriesScope && contactsHomeDaysStillValid(certified, current.days),
    };
  }

  async function watchFromServer(previous: string): Promise<ContactsHomeStockCheck> {
    "use server";
    if (!access || !scopeId || !liveEligible || process.env.OKADO_CONTACTS_HOME_LIVE_REFRESH_ENABLED !== "true") {
      return { kind: "closed", seriesConfirmed: false };
    }
    const fresh = await getBoundContactsRequest(access);
    if (!fresh) return { kind: "closed", seriesConfirmed: false };
    return readContactsHomeStockConditionally(fresh, { stockVersion: previous, seriesVersion }, scopeId);
  }

  const refresh = fixtureRefresh ?? (access && data.totalStatus === "updating" ? refreshFromServer : undefined);
  const watch = fixtureWatch ?? (access && liveEligible && stockVersion ? { revision: stockVersion, observedAt: data.observedAt, read: watchFromServer } : undefined);
  return <Group compact title="Contacts" icon={<Users className="size-4" aria-hidden="true" />}>
    <div className="mt-2"><MerchantHomeContactsStock initial={initialStock} refresh={refresh} watch={watch} /></div>
  </Group>;
}

function contactsStockForDisplay(data: ContactsHomeIndicators): ContactsHomeStock {
  return {
    state: data.state, total: data.total ?? data.standardTotal ?? null,
    totalStatus: data.totalStatus, totalScope: data.totalScope,
  };
}

async function getBoundContactsRequest(access: MerchantScopeContext) {
  if (process.env.OKADO_MERCHANT_HOME_R10_ENABLED !== "true") return null;
  const fresh = await getAuthenticatedMerchantRequest();
  return fresh && fresh.session.user.id === access.userId && fresh.session.activeLocationId === access.locationId &&
    fresh.session.workspace?.id === access.workspaceId ? fresh : null;
}

async function LoyaltyGroup({ result, canConfigure }: { result: HomeData["loyalty"]; canConfigure: Promise<boolean> }) {
  const data = await result;
  if (!data) return null;
  return <Group title="Fidélité" icon={<Gift className="size-4" aria-hidden="true" />}>
    {data.state === "no_program" ? <div className="mt-3 space-y-2 text-sm text-ash">
      <p>Aucun programme de fidélité.</p>
      {await canConfigure && <Link href="/loyalty" className="okado-link">Créer un programme de fidélité</Link>}
    </div> : <div className={grid}>
      <Indicator label="Cartes de fidélité actives" value={data.state === "ready" ? number.format(data.cards) : "—"}
        note={data.state !== "ready" ? "Données indisponibles" : data.shared ? "Actuellement · Périmètre partagé" : "Actuellement"} href="/loyalty/statistics" />
      <Indicator label="Tampons attribués" value={data.state === "ready" ? number.format(data.stamps) : "—"} note={data.state === "ready" ? "Depuis le lancement" : "Données indisponibles"} href="/loyalty/statistics" />
      <Indicator label="Récompenses utilisées" value={data.state === "ready" ? number.format(data.rewards) : "—"} note={data.state === "ready" ? "Depuis le lancement" : "Données indisponibles"} href="/loyalty/statistics" />
    </div>}
  </Group>;
}
