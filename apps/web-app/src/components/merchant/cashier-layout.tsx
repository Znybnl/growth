import { CashierPolicyLink } from "./cashier-policy-link";

import { PageHeader, SectionCard } from "@/components/ui/workspace";
import styles from "./cashier-layout.module.css";

type CashierView = "withdrawal" | "loyalty";

const views = {
  withdrawal: { href: "/caisse", label: "Retrait de lot" },
  loyalty: { href: "/caisse/fidelite", label: "Caisse fidélité" },
} as const;

const steps = {
  withdrawal: [
    ["Saisir le code", "Le code figure dans l’e-mail du gagnant."],
    ["Contrôler le gain", "Vérifiez le lot, les conditions et la période de validité."],
    ["Confirmer la remise", "Validez uniquement lorsque vous remettez le lot."],
  ],
  loyalty: [
    ["Scanner la carte", "Utilisez la caméra ou votre lecteur de code."],
    ["Vérifier le compteur", "Consultez les tampons et les récompenses disponibles."],
    ["Confirmer l’action", "Validez l’ajout d’un tampon ou l’utilisation d’une récompense."],
  ],
} as const;

export function CashierHeader({ view, showLoyalty = false }: { view: CashierView; showLoyalty?: boolean }) {
  const isLoyalty = view === "loyalty";

  return (
    <div className={`grid gap-3 ${styles.header}`}>
      <PageHeader eyebrow="Caisse" title={isLoyalty ? "Carte de fidélité" : "Validez un retrait"} />
      {isLoyalty || showLoyalty ? (
        <nav aria-label="Parcours de caisse" className="okado-action-row flex flex-wrap gap-2">
          {Object.entries(views).map(([key, { href, label }]) => (
            <CashierPolicyLink key={key} href={href} prefetch={false} aria-current={key === view ? "page" : undefined}
              className={`${key === view ? "okado-filled-action" : "okado-secondary-action"} px-4`}>
              {label}
            </CashierPolicyLink>
          ))}
        </nav>
      ) : null}
    </div>
  );
}

export function CashierGuide({ view }: { view: CashierView }) {
  return (
    <aside aria-labelledby="cashier-guide-title">
      <SectionCard>
        <h2 id="cashier-guide-title" className="okado-section-title">En pratique</h2>
        <ol className="mt-4 space-y-4">
          {steps[view].map(([label, description], index) => (
            <li key={label} className="flex gap-3 text-sm">
              <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-full bg-purple-haze font-semibold text-aubergine">{index + 1}</span>
              <div><p className="font-semibold text-carbon">{label}</p><p className="mt-0.5 leading-5 text-ash">{description}</p></div>
            </li>
          ))}
        </ol>
      </SectionCard>
    </aside>
  );
}
