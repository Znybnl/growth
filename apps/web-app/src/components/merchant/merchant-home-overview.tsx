import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, Gamepad2, Gift, PackageCheck, Plus, ScanLine, Users } from "lucide-react";
import { PageHeader } from "@/components/ui/workspace";
import styles from "./merchant-home-overview.module.css";
import type { ContactsHomeIndicators } from "@/lib/contacts-home-indicators-server";
import type { LoyaltyHomeIndicators } from "@/lib/loyalty-home-indicators-server";

const number = new Intl.NumberFormat("fr-FR");
type Games = { active: number; participations: number; redeemed: number; consumption: number | null };
type HomeData = { games: Games | null; contacts: Promise<ContactsHomeIndicators | null>; loyalty: Promise<LoyaltyHomeIndicators | null> };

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

function Indicator({ label, value, note, href }: { label: string; value: string; note: string; href: string }) {
  return <Link href={href} prefetch={false}
    className="group block min-w-0 rounded px-1 py-1 text-carbon focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aubergine">
    <strong className={(value.length > 10 ? "text-base" : "text-[28px]") + " block break-words leading-tight tracking-tight tabular-nums"}>{value}</strong>
    <span className="mt-0.5 block text-sm font-semibold leading-tight group-hover:underline">
      {label}{"\u00a0"}<ArrowRight className="inline size-3 text-aubergine" aria-hidden="true" />
    </span>
    <span className="mt-1 block text-xs text-ash">{note}</span>
  </Link>;
}

const grid = "mt-2 grid grid-cols-2 gap-x-3 gap-y-2";

export function MerchantHomeOverview({ games, contacts, loyalty, canConfigure }: HomeData & { canConfigure: Promise<boolean> }) {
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
      <Suspense fallback={null}><ContactsGroup result={contacts} /></Suspense>
      <Suspense fallback={null}><LoyaltyGroup result={loyalty} canConfigure={canConfigure} /></Suspense>
    </div>
  </section>;
}

async function ContactsGroup({ result }: { result: HomeData["contacts"] }) {
  const data = await result;
  if (!data) return null;
  const value = data.state === "complete" && data.total !== null ? number.format(data.total)
    : data.state === "partial" ? "Données partielles" : "Données indisponibles";
  return <Group compact title="Contacts" icon={<Users className="size-4" aria-hidden="true" />}>
    <div className="mt-2"><Indicator label="Contacts" value={value}
      note={data.state === "complete" ? "Actuellement" : "Historique non couvert intégralement"} href="/contacts" /></div>
  </Group>;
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
