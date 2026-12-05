"use client";

import { useState } from "react";
import { APP_URL } from "@/lib/site";
import { PrimaryButton } from "./primary-button";
import styles from "./showcase.module.css";

const fields = [
  { name: "basket", label: "Panier moyen HT (€)", value: "35" },
  { name: "rate", label: "Taux de marge (%)", value: "60", max: 100 },
  { name: "gift", label: "Coût du cadeau par achat (€)", value: "4" },
  { name: "costs", label: "Autres coûts mensuels (€)", value: "0" },
] as const;

export function BreakEven({ monthlyPrice }: { monthlyPrice: number }) {
  const [values, setValues] = useState<string[]>(fields.map((field) => field.value));
  const [basket, rate, gift, costs] = values.map(Number);
  const valid = values.every((value) => value !== "" && Number.isFinite(Number(value)) && Number(value) >= 0) && rate <= 100;
  const margin = basket * (rate / 100) - gift;
  const monthlyCosts = monthlyPrice + costs;
  const euros = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });
  const purchases = Math.ceil(monthlyCosts / margin);

  return (
    <section className={`${styles.container} ${styles.section}`} aria-labelledby="break-even-title">
      <p className={styles.eyebrow}>Simulation · Offre France</p>
      <h2 id="break-even-title" className={`${styles.heading} mt-4`}>Combien d’achats supplémentaires pour rentabiliser Okado ?</h2>
      <div className={`${styles.pricing} mt-8`}>
        <div className="grid gap-4">
          {fields.map((field, index) => (
            <label key={field.name} className="grid gap-1 text-sm font-semibold">
              {field.label}
              <input
                type="number"
                min={0}
                max={"max" in field ? field.max : undefined}
                step="any"
                value={values[index]}
                onChange={(event) => {
                  const value = event.currentTarget.value;
                  setValues((current) => current.map((entry, position) => position === index ? value : entry));
                }}
                className="w-full rounded-lg border border-[#d9c9e2] bg-white px-3 py-2 focus-visible:outline-2 focus-visible:outline-[#6c00f6]"
              />
            </label>
          ))}
        </div>
        <div className="self-center rounded-2xl bg-[#302039] p-6 text-white">
          <p>Abonnement France · {monthlyPrice} € HT par mois</p>
          {valid && <dl className="mt-4 grid gap-2 text-sm"><div><dt>Marge par achat supplémentaire</dt><dd>{euros.format(margin)}</dd></div><div><dt>Total des coûts mensuels</dt><dd>{euros.format(monthlyCosts)}</dd></div></dl>}
          <output className="my-4 block text-2xl font-bold" aria-live="polite">
            {!valid ? "Vérifiez les valeurs saisies." : margin <= 0 ? "La marge par achat doit être positive." : !Number.isSafeInteger(purchases) ? "Le nombre d’achats dépasse la plage de calcul." : `${purchases.toLocaleString("fr-FR")} achat${purchases > 1 ? "s" : ""} supplémentaire${purchases > 1 ? "s" : ""} par mois`}
          </output>
          <p className="text-sm text-[#f3edf6]">Cette simulation est indicative et ne constitue pas une garantie de résultat. Seuls les achats réellement supplémentaires doivent être comptabilisés. Intégrez également les coûts d’impression et les récompenses distribuées sans achat additionnel.</p>
          <div className="mt-5"><PrimaryButton href={APP_URL + "/inscription"} trackingName="start_trial" trackingLocation="break_even">Essayer Okado gratuitement</PrimaryButton></div>
        </div>
      </div>
    </section>
  );
}
