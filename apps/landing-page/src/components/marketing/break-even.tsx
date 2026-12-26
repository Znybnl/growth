"use client";

import { useState } from "react";
import Link from "next/link";
import { APP_URL } from "@/lib/site";
import { canadaMonthlyPrice, franceMonthlyPrice } from "@/lib/marketing-prices";
import { PrimaryButton } from "./primary-button";
import { useMarketCountry } from "./localized-price";
import styles from "./showcase.module.css";
import pricing from "./homepage-pricing.module.css";

const fields = [
  { name: "basket", value: "35", max: 300, step: 0.01 },
  { name: "rate", value: "60", max: 100, step: 0.1 },
  { name: "gift", value: "4", max: 100, step: 0.01 },
  { name: "costs", value: "0", max: 1000, step: 0.01 },
] as const;

function displayRangeValue(value: string, max: number, unit: string, fallback: number) {
  const parsed = Number(value);
  if (value === "" || !Number.isFinite(parsed)) {
    return `Valeur numérique invalide, curseur visuel à ${fallback} ${unit}`;
  }
  const formatted = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(parsed);
  return parsed > max
    ? `${formatted} ${unit}, curseur visuel plafonné à ${max} ${unit}`
    : `${formatted} ${unit}`;
}

export function BreakEven({ simulatorOnly = false }: { simulatorOnly?: boolean }) {
  const country = useMarketCountry();
  const isCanada = country === "CA";
  const monthlyPrice = isCanada ? canadaMonthlyPrice : franceMonthlyPrice;
  const currencyCode = isCanada ? "CAD" : "EUR";
  const currencyLabel = isCanada ? "CAD" : "€";
  const money = new Intl.NumberFormat(isCanada ? "fr-CA" : "fr-FR", {
    style: "currency",
    currency: currencyCode,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const localizedFields = fields.map((field) => {
    const unit = field.name === "rate" ? "%" : currencyLabel;
    const labels = isCanada
      ? { basket: "Panier moyen (CAD)", rate: "Taux de marge (%)", gift: "Coût du cadeau par achat supplémentaire (CAD)", costs: "Autres coûts mensuels (CAD)" }
      : { basket: "Panier moyen HT (€)", rate: "Taux de marge (%)", gift: "Coût du cadeau par achat supplémentaire (€)", costs: "Autres coûts mensuels (€)" };
    return { ...field, unit, label: labels[field.name] };
  });
  const [values, setValues] = useState<string[]>(fields.map((field) => field.value));
  const [basket, rate, gift, costs] = values.map(Number);
  const valid = values.every((value) => value !== "" && Number.isFinite(Number(value)) && Number(value) >= 0) && rate <= 100;
  const margin = basket * (rate / 100) - gift;
  const monthlyCosts = monthlyPrice + costs;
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

  if (!simulatorOnly) {
    const labels = isCanada
      ? ["Panier moyen", "Taux de marge", "Coût du cadeau par achat", "Autres coûts mensuels"]
      : ["Panier moyen HT", "Taux de marge", "Coût du cadeau par achat", "Autres coûts mensuels"];
    const validResult = valid && margin > 0 && Number.isSafeInteger(purchases);
    return <section id="tarifs" className={pricing.section} aria-labelledby="homepage-pricing-title">
      <div data-scroll-reveal className={pricing.panel}><div className={pricing.grid}>
        <div className={pricing.offer} data-testid="localized-offer">
          <h2 id="homepage-pricing-title"><span>Une offre simple.</span>{" "}<span>Des coûts explicites.</span></h2>
          <h3 className={pricing.srOnly}>Tous les outils pour lancer votre jeu.</h3>
          <p className={pricing.price}><strong>{monthlyPrice} {isCanada ? "$" : "€"}</strong><span>{isCanada ? "CAD par mois," : "HT par mois,"}{" "}<br />sans engagement</span></p>
          <p className={pricing.offerText}>{isCanada ? "Prix affiché pour le Canada. Taxes calculées au moment de la facturation. Les 30 premiers jours sont gratuits, sans carte bancaire." : "Soit 24 € TTC en France, avec une TVA à 20 %. Les 30 premiers jours sont gratuits, sans carte bancaire."}</p>
          <ul className={pricing.includedList}>{["Roue et ticket à gratter personnalisables", "Jeux et participations illimités", "Affiches A4, A5 et QR code", "Lien vers votre fiche Google et vos réseaux", "E-mails de gain, suivi des retraits, export CSV"].map(item => <li key={item}>{item}</li>)}</ul>
          <div className={pricing.actions}><PrimaryButton href={`${APP_URL}/inscription`} trackingName="start_trial" trackingLocation="pricing" className={pricing.primary}>Commencer mes 30 jours gratuits</PrimaryButton><Link href="/tarifs" className={pricing.conditions}>Voir les conditions <span aria-hidden="true">→</span></Link></div>
          <p className={pricing.offerNote}>Les lots et l’impression de vos supports restent à votre charge.</p>
        </div>
        <section className={pricing.simulator} aria-labelledby="homepage-simulator-title">
          <h3 id="homepage-simulator-title">Combien de ventes pour couvrir Okado ?</h3>
          <span id="homepage-result-label" className={pricing.srOnly}>Votre seuil de rentabilité estimé</span>
          <output className={pricing.result} aria-labelledby="homepage-result-label" aria-live="polite" aria-atomic="true">
            {validResult ? <><span className={pricing.value} data-testid="break-even-value">{purchaseCount}</span><span className={pricing.resultText}><span data-testid="break-even-unit">{purchaseUnit} par mois</span> pour couvrir vos coûts</span></> : <span className={pricing.error} data-testid="break-even-error">{resultError}</span>}
          </output>
          <div className={pricing.fields}>{localizedFields.map((field, index) => {
            const parsed = Number(values[index]);
            const sliderValue = values[index] !== "" && Number.isFinite(parsed) ? Math.min(field.max, Math.max(0, parsed)) : Number(field.value);
            return <div key={field.name} className={pricing.field}>
              <label htmlFor={`calc-${field.name}`}>{labels[index]}</label>
              <div className={pricing.control}>
                <input type="range" min={0} max={field.max} step={field.step} value={sliderValue} aria-label={`Ajuster visuellement ${field.label.toLowerCase()}`} aria-valuetext={displayRangeValue(values[index], field.max, field.unit, Number(field.value))} onChange={event => updateValue(index, event.currentTarget.value)} />
                <div className={pricing.number}><input id={`calc-${field.name}`} type="number" min={0} max={field.name === "rate" ? field.max : undefined} step="any" value={values[index]} aria-label={field.label} aria-invalid={fieldHasError(index) || undefined} aria-describedby={fieldHasError(index) ? `calc-${field.name}-error` : undefined} onChange={event => updateValue(index, event.currentTarget.value)} /><span aria-hidden="true">{field.unit}</span></div>
              </div>
              <p id={`calc-${field.name}-error`} className={pricing.fieldError} hidden={!fieldHasError(index)}>{field.name === "rate" ? "Saisissez un taux entre 0 et 100 %." : "Saisissez une valeur numérique supérieure ou égale à zéro."}</p>
            </div>;
          })}</div>
          {valid && <p className={pricing.detail}>{money.format(margin)} de marge par achat, cadeau déduit, pour {money.format(monthlyCosts)} de coûts mensuels.</p>}
          <p className={pricing.note}>{isCanada ? `Abonnement Canada · ${monthlyPrice} $ CAD par mois. Taxes calculées au moment de la facturation. ` : `Simulation indicative sur la base de l’abonnement France, ${monthlyPrice} € HT par mois. `}Elle ne garantit aucun résultat. Comptez uniquement les achats réellement supplémentaires, et ajoutez l’impression et les cadeaux remis sans achat.</p>
        </section>
      </div></div>
    </section>;
  }

  return (
    <section id={simulatorOnly ? "simulateur" : "tarifs"} className={`${styles.section} ${styles.economicsSection}`} aria-labelledby="pricing-title" style={simulatorOnly ? { paddingBlock: "3rem" } : undefined}>
      <div className={styles.container}>
        <header className={styles.economicsHeader}>
          <p className={styles.eyebrow}>Rentabilité · Tarifs</p>
          <h2 id="pricing-title" className={`${styles.heading} ${styles.dplusHeading}`}>{simulatorOnly ? "Calculez votre seuil de rentabilité." : "Une offre simple. Des coûts explicites."}</h2>
        </header>

        <div className={styles.economicsGrid} style={simulatorOnly ? { gridTemplateColumns: "minmax(0, 1fr)" } : undefined}>
          <section className={styles.calculatorCard} aria-labelledby="break-even-title">
            <p className={styles.eyebrow}>Simulation · Tarifs localisés</p>
            <h3 id="break-even-title">À partir de combien de ventes Okado devient-il rentable pour vous ?</h3>
            <div className={styles.calculatorFields}>
              {localizedFields.map((field, index) => {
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
                        aria-valuetext={displayRangeValue(values[index], field.max, field.unit, fallback)}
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
              <p>{isCanada
                ? `Abonnement Canada · ${monthlyPrice} $ CAD par mois. Taxes calculées au moment de la facturation.`
                : `Abonnement France · ${monthlyPrice} € HT par mois.`}</p>
              {valid && <dl className={styles.calcFigures}><div><dt>Marge par achat supplémentaire</dt><dd>{money.format(margin)}</dd></div><div><dt>Total des coûts mensuels</dt><dd>{money.format(monthlyCosts)}</dd></div></dl>}
              <p id="calc-result-label" className={styles.calcResultLabel}>Votre seuil de rentabilité estimé</p>
              <output className={styles.calcOutput} aria-labelledby="calc-result-label" aria-live="polite" aria-atomic="true">
                {valid && margin > 0 && Number.isSafeInteger(purchases) ? <>
                  <span className={styles.calcOutputValue} data-testid="break-even-value">{purchaseCount}</span>
                  <span className={styles.calcOutputUnit} data-testid="break-even-unit">{purchaseUnit} par mois</span>
                  <span className={styles.calcOutputDescription}>Pour couvrir vos coûts mensuels estimés.</span>
                </> : <span className={styles.calcOutputError} data-testid="break-even-error">{resultError}</span>}
              </output>
              {valid && margin > 0 && Number.isSafeInteger(purchases) ? <p className={styles.calcContribution}>Chaque achat supplémentaire au-delà du seuil contribue à votre marge estimée de {money.format(margin)}, cadeau déduit.</p> : null}
              <p className={styles.calcCaveat}>Cette simulation est indicative et ne constitue pas une garantie de résultat. Seuls les achats réellement supplémentaires doivent être comptabilisés. Intégrez également les coûts d’impression et les récompenses distribuées sans achat additionnel.</p>
              <PrimaryButton href={APP_URL + "/inscription"} trackingName="start_trial" trackingLocation={simulatorOnly ? "pricing_simulator" : "break_even"}>Essayer Okado gratuitement</PrimaryButton>
            </div>
          </section>

        </div>
      </div>
    </section>
  );
}
