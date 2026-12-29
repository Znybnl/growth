"use client";
import { useMarketCountry } from "./localized-price";
import { billingOffers, formatBillingOffer } from "@okado/billing-offers";
import styles from "./showcase.module.css";

export function HeroFacts({ modelCount }: { modelCount: number }) {
  const country = useMarketCountry();
  return <aside className={styles.heroFacts} aria-label="Repères Okado"><ul>
    <li><strong>Sans application</strong><span>Le jeu s’ouvre dans le navigateur</span></li>
    <li><strong>Avis Google</strong><span>Un lien direct vers votre fiche</span></li>
    <li><strong>{modelCount}+ modèles</strong><span>À mettre à votre image</span></li>
    <li><strong>{country === "CA" ? `${billingOffers.CA.amount / 100} $ CAD par mois` : `${formatBillingOffer(country)} HT par mois`}</strong><span>Après 30 jours gratuits</span></li>
  </ul></aside>;
}
