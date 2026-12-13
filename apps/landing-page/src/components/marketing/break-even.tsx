"use client";

import { useState } from "react";
import Link from "next/link";
import { APP_URL } from "@/lib/site";
import { PrimaryButton } from "./primary-button";
import { LocalizedPrice } from "./localized-price";
import styles from "./showcase.module.css";

const fields = [
  { name: "basket", label: "Panier moyen HT (€)", value: "35", max: 300, step: 0.01, unit: "€" },
  { name: "rate", label: "Taux de marge (%)", value: "60", max: 100, step: 0.1, unit: "%" },
  { name: "gift", label: "Coût du cadeau par achat supplémentaire (€)", value: "4", max: 100, step: 0.01, unit: "€" },
  { name: "costs", label: "Autres coûts mensuels (€)", value: "0", max: 1000, step: 0.01, unit: "€" },
] as const;

function displayRangeValue(value: string, field: (typeof fields)[number], fallback: number) {
  const parsed = Number(value);
  if (value === "" || !Number.isFinite(parsed)) {
    return `Valeur numérique invalide, curseur visuel à ${fallback} ${field.unit}`;
  }
  const formatted = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(parsed);
  return parsed > field.max
    ? `${formatted} ${field.unit}, curseur visuel plafonné à ${field.max} ${field.unit}`
    : `${formatted} ${field.unit}`;
}

export function BreakEven({ monthlyPrice }: { monthlyPrice: number }) {
  const [values, setValues] = useState<string[]>(fields.map((field) => field.value));
  const [basket, rate, gift, costs] = values.map(Number);
  const valid = values.every((value) => value !== "" && Number.isFinite(Number(value)) && Number(value) >= 0) && rate <= 100;
  const margin = basket * (rate / 100) - gift;
  const monthlyCosts = monthlyPrice + costs;
  const euros = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });
  const purchases = Math.ceil(monthlyCosts / margin);
  const purchaseCount = Number.isSafeInteger(purchases) ? purchases.toLocaleString("fr-FR") : "";
  const purchaseUnit = purchases === 1 ? "Achat supplémentaire" : "Achats supplémentaires";
  const resultError = !valid
    ? "Vérifiez les valeurs saisies."
    : margin <= 0
      ? "La marge par achat doit être positive."
      : "Le nombre d’achats dépasse la plage de calcul.";

  function updateValue(index: number, value: string) {
    setValues((current) => current.map((entry, position) => position === index ? value : entry));
  }

  function fieldHasError(index: number) {
    const value = values[index];
    const parsed = Number(value);
    return value === "" || !Number.isFinite(parsed) || parsed < 0 || (fields[index].name === "rate" && parsed > 100);
  }

  return (
    <section id="tarifs" className={`${styles.section} ${styles.economicsSection}`} aria-labelledby="pricing-title">
      <div className={styles.container}>
        <header className={styles.economicsHeader}>
          <p className={styles.eyebrow}>Rentabilité · Tarifs</p>
          <h2 id="pricing-title" className={`${styles.heading} ${styles.dplusHeading}`}>Une offre simple. Des coûts explicites.</h2>
        </header>

        <div className={styles.economicsGrid}>
          <section className={styles.calculatorCard} aria-labelledby="break-even-title">
            <p className={styles.eyebrow}>Simulation · Tarifs localisés</p>
            <h3 id="break-even-title">À partir de combien de ventes Okado devient-il rentable pour vous ?</h3>
            <div className={styles.calculatorFields}>
              {fields.map((field, index) => {
                const parsed = Number(values[index]);
                const fallback = Number(field.value);
                const sliderValue = values[index] !== "" && Number.isFinite(parsed)
                  ? Math.min(field.max, Math.max(0, parsed))
                  : fallback;
                return (
                <div key={field.name} className={styles.calculatorField}>
                    <label htmlFor={`calc-${field.name}`}>{field.label}</label>
                    <div className={styles.calculatorControl}>
                      <input
                        type="range"
                        min={0}
                        max={field.max}
                        step={field.step}
                        value={sliderValue}
                        aria-label={`Ajuster visuellement ${field.label.toLowerCase()}`}
                        aria-valuetext={displayRangeValue(values[index], field, fallback)}
                        onChange={(event) => updateValue(index, event.currentTarget.value)}
                      />
                      <div className={styles.calcNumberField}>
                        <input
                          id={`calc-${field.name}`}
                          type="number"
                          min={0}
                          max={field.name === "rate" ? field.max : undefined}
                          step="any"
                          value={values[index]}
                          onChange={(event) => updateValue(index, event.currentTarget.value)}
                          className={styles.calculatorNumber}
                          aria-invalid={fieldHasError(index) ? true : undefined}
                          aria-describedby={fieldHasError(index) ? `calc-${field.name}-error` : undefined}
                        />
                        <span aria-hidden="true">{field.unit}</span>
                      </div>
                    </div>
                    <p id={`calc-${field.name}-error`} className={styles.calcFieldError} hidden={!fieldHasError(index)}>
                      {field.name === "rate" ? "Saisissez un taux entre 0 et 100 %." : "Saisissez une valeur numérique supérieure ou égale à zéro."}
                    </p>
                  </div>
                );
              })}
            </div>
            <div className={styles.calcResult}>
              <p>Abonnement France · {monthlyPrice} € HT par mois.</p>
              {valid && <dl className={styles.calcFigures}><div><dt>Marge par achat supplémentaire</dt><dd>{euros.format(margin)}</dd></div><div><dt>Total des coûts mensuels</dt><dd>{euros.format(monthlyCosts)}</dd></div></dl>}
              <p id="calc-result-label" className={styles.calcResultLabel}>Votre seuil de rentabilité estimé</p>
              <output className={styles.calcOutput} aria-labelledby="calc-result-label" aria-live="polite" aria-atomic="true">
                {valid && margin > 0 && Number.isSafeInteger(purchases) ? <>
                  <span className={styles.calcOutputValue} data-testid="break-even-value">{purchaseCount}</span>
                  <span className={styles.calcOutputUnit} data-testid="break-even-unit">{purchaseUnit} par mois</span>
                  <span className={styles.calcOutputDescription}>Pour couvrir vos coûts mensuels estimés.</span>
                </> : <span className={styles.calcOutputError} data-testid="break-even-error">{resultError}</span>}
              </output>
              {valid && margin > 0 && Number.isSafeInteger(purchases) ? <p className={styles.calcContribution}>Chaque achat supplémentaire au-delà du seuil contribue à votre marge estimée de {euros.format(margin)}, cadeau déduit.</p> : null}
              <p className={styles.calcCaveat}>Cette simulation est indicative et ne constitue pas une garantie de résultat. Seuls les achats réellement supplémentaires doivent être comptabilisés. Intégrez également les coûts d’impression et les récompenses distribuées sans achat additionnel.</p>
              <PrimaryButton href={APP_URL + "/inscription"} trackingName="start_trial" trackingLocation="break_even">Essayer Okado gratuitement</PrimaryButton>
            </div>
          </section>

          <section className={styles.priceCard} data-testid="localized-offer" aria-labelledby="price-title">
            <p className={styles.priceEyebrow}>Okado Pro</p>
            <h3 id="price-title">Tous les outils pour lancer votre jeu.</h3>
            <LocalizedPrice inverse />
            <div className={styles.priceAction}><PrimaryButton href={`${APP_URL}/inscription`} trackingName="start_trial" trackingLocation="pricing" className={styles.pricePrimary}>Essayer gratuitement</PrimaryButton></div>
            <Link href="/tarifs" className={styles.priceDetails}>Voir tous les tarifs et conditions</Link>
            <ul className={styles.includedList}>{["Roue et ticket à gratter personnalisables", "Jeux et participations illimités, affiches A4/A5 et QR", "E-mails de gain, suivi des retraits et export CSV", "30 jours sans carte, puis sans engagement", "Les lots et l’impression de vos supports restent à votre charge."].map(item => <li key={item}>{item}</li>)}</ul>
          </section>
        </div>
      </div>
    </section>
  );
}
