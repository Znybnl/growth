"use client";

import { useState } from "react";
import Image, { getImageProps } from "next/image";
import Link from "next/link";
import { ArrowRight, Check } from "lucide-react";
import { demoSectors, type DemoSector } from "@/lib/demo-examples";
import { captureMarketingEvent } from "@/lib/marketing-analytics";
import { APP_URL } from "@/lib/site";
import { PrimaryButton } from "./primary-button";
import styles from "./showcase.module.css";

import cafeReward from "../../../public/images/homepage/da-09-final/rewards/reward-restaurant-v2.webp";
import beautyReward from "../../../public/images/homepage/da-09-final/rewards/reward-beauty-v2.webp";
import boutiqueReward from "../../../public/images/homepage/da-08-09/rewards/reward-retail-v2.webp";

type Suggestion = { name: string; condition: string; probability?: string; cost?: string };
const cardCopy: Record<DemoSector, { names: string[]; conditions: string[]; link: string }> = {
  restaurant: { names: ["Dessert offert", "Café offert", "10 % sur un repas"], conditions: ["avec un repas", "à la prochaine visite", "hors menus et offres"], link: "Idées pour la restauration" },
  beauty: { names: ["French offerte", "Nail art offert", "Pose offerte"], conditions: ["avec une pose payante", "jusqu’à 2 ongles", "semi-permanent mains"], link: "Idées pour les instituts" },
  retail: { names: ["Produit découverte", "Petit cadeau", "5 € de remise"], conditions: ["selon le stock prévu", "avec un prochain achat", "dès le minimum fixé"], link: "Idées pour les boutiques" },
};
const examples: Record<DemoSector, { title: string; note: string; guide?: string; suggestions: Suggestion[] }> = {
  beauty: {
    title: "Ongles",
    note: "Extraits de la bibliothèque Beauté. Coûts estimés et probabilités individuels, indicatifs et modifiables ; ils ne constituent pas un jeu complet.",
    guide: "/guides/lots-institut-beaute",
    suggestions: [
      { name: "French offerte", probability: "15 %", cost: "3\u00a0€", condition: "Avec une pose payante." },
      { name: "Nail art offert", probability: "15 %", cost: "2\u00a0€", condition: "Jusqu’à 2 ongles, avec une pose payante." },
      { name: "Pose offerte", probability: "3 %", cost: "15\u00a0€", condition: "Pose semi-permanente mains, couleur unie." },
    ],
  },
  restaurant: {
    title: "Restaurants & cafés",
    note: "Valeurs indicatives à adapter selon votre carte, vos coûts et vos stocks. Elles ne constituent pas une composition de jeu.",
    guide: "/guides/lots-restaurant",
    suggestions: [
      { name: "Dessert offert", probability: "10 %", cost: "2,50\u00a0€", condition: "Avec un repas, lors d’une prochaine visite." },
      { name: "Café offert", probability: "12 %", cost: "1,20\u00a0€", condition: "Un café de votre sélection, à la prochaine visite." },
      { name: "10 % sur un prochain repas", probability: "5 %", cost: "5\u00a0€", condition: "Hors menus et offres en cours." },
    ],
  },
  retail: {
    title: "Boutiques & commerces",
    guide: "/guides/cout-jeu-marketing",
    note: "Valeurs indicatives à adapter à vos produits, coûts et stocks. Elles ne constituent pas une composition de jeu.",
    suggestions: [
      { name: "Produit découverte", probability: "10 %", cost: "3\u00a0€", condition: "Un produit de votre sélection, dans la limite du stock prévu." },
      { name: "Petit cadeau avec un achat", probability: "10 %", cost: "2\u00a0€", condition: "Un accessoire offert lors d’un prochain achat." },
      { name: "5\u00a0€ sur une prochaine visite", probability: "5 %", cost: "5\u00a0€", condition: "À partir du minimum d’achat défini par votre boutique." },
    ],
  },
};

const rewardMobileImageProps = {
  restaurant: getImageProps({ src: cafeReward, alt: "", sizes: "(max-width: 767px) calc(100vw - 40px), (max-width: 900px) calc(50vw - 26px), 34vw", quality: 90 }).props,
  beauty: getImageProps({ src: beautyReward, alt: "", sizes: "(max-width: 767px) calc(100vw - 40px), (max-width: 900px) calc(50vw - 26px), 34vw", quality: 90 }).props,
  boutique: getImageProps({ src: boutiqueReward, alt: "", sizes: "(max-width: 767px) calc(100vw - 40px), (max-width: 900px) calc(50vw - 26px), 34vw", quality: 90 }).props,
};

export function GiftSuggestions() {
  const [sector, setSector] = useState<DemoSector>("beauty");
  const example = examples[sector];
  const rewards = [
    {
      sectorId: "restaurant" as const,
      href: "/restaurants",
      label: "Café et restaurant",
      title: "Dessert offert",
      copy: "Un cadeau pour une prochaine visite, selon les conditions de votre établissement.",
      alt: "Brownie au chocolat nappé de sauce et boule de glace servis dans une assiette.",
      desktop: cafeReward,
      mobileProps: rewardMobileImageProps.restaurant,
    },
    {
      sectorId: "beauty" as const,
      href: "/instituts-beaute",
      label: "Institut de beauté",
      title: "Un produit de soin offert",
      copy: "Un produit découverte sélectionné par l’institut, selon le stock disponible et les conditions choisies.",
      alt: "Pot de crème et flacon de sérum pour les soins du visage sur fond violet.",
      desktop: beautyReward,
      mobileProps: rewardMobileImageProps.beauty,
    },
    {
      sectorId: "retail" as const,
      href: "/boutiques-commerces",
      label: "Boutique",
      title: "Un produit découverte",
      copy: "Un petit cadeau pour accompagner un prochain achat, dans la limite du stock prévu.",
      alt: "Bougie parfumée dans un pot bleu devant son emballage illustré.",
      desktop: boutiqueReward,
      mobileProps: rewardMobileImageProps.boutique,
    },
  ];

  return (
    <section id="fonctionnalites" aria-labelledby="gift-title" className={`${styles.gifts} ${styles.section}`}>
      <div className={styles.container}>
        <header id="benefices" data-scroll-reveal className={styles.giftHeader}>
          <p className={styles.eyebrow}>Des lots adaptés à votre activité</p>
          <h2 id="gift-title" className={`${styles.heading} ${styles.dplusHeading}`}>Votre budget, vos règles.</h2>
          <p className={styles.intro}>Un dessert, un soin, un produit découverte : vous choisissez les lots, leur coût et leurs chances de sortir. Voici de quoi commencer.</p>
        </header>

        <div id="cas-usage" className={styles.giftExamples} role="region" aria-label="Exemples de cadeaux selon votre activité" tabIndex={0}>
          {rewards.map((reward) => (
            <article key={reward.label} data-scroll-reveal className={styles.giftRewardCard}>
              <figure>
                <picture>
                  <source media="(max-width: 900px)" srcSet={reward.mobileProps.srcSet} sizes={reward.mobileProps.sizes} />
                  <Image src={reward.desktop} alt={reward.alt} quality={90} sizes="(min-width: 1280px) 440px, (min-width: 901px) 32vw, calc(100vw - 40px)" />
                </picture>
                <figcaption className={styles.giftRewardCopy}>
                  <h3>{reward.label}</h3>
                  <ul className={styles.giftExamplesList}>
                    {examples[reward.sectorId].suggestions.map((item, index) => <li key={item.name}>
                      <div><strong>{cardCopy[reward.sectorId].names[index]}</strong><span>{cardCopy[reward.sectorId].conditions[index]}</span></div>
                      <div><strong>{item.cost}</strong><span>probabilité {item.probability}</span></div>
                    </li>)}
                  </ul>
                  <Link href={reward.href} className={styles.giftGuide}>{cardCopy[reward.sectorId].link} <ArrowRight size={14} aria-hidden="true" /></Link>
                </figcaption>
              </figure>
            </article>
          ))}
        </div>

        <div className={styles.giftPrimaryAction}>
          <PrimaryButton href={`${APP_URL}/inscription`} trackingName="start_trial" trackingLocation="gifts">Choisir mes premiers cadeaux</PrimaryButton>
          <p>Coûts estimés et probabilités indicatifs, tous modifiables. Les lots restent à votre charge. Vous êtes <Link href="/fleuristes">fleuriste</Link> ou <Link href="/agences-voyages">agence de voyage</Link> ? Des pages vous sont dédiées.</p>
        </div>
        <details className={styles.giftMore}>
          <summary>Voir plus d’idées de lots</summary>
        <div className={styles.giftDecisionBand}>
          <div className={styles.giftLibrary}>
            <div className={styles.giftLibraryHeading}>
              <div><p className={styles.giftBandEyebrow}>La bibliothèque de récompenses</p><h3>Quelques idées à adapter</h3></div>
            </div>
            <div className={styles.giftChoices} data-testid="gift-sector-selectors" role="group" aria-label="Activité des exemples de lots">
              {demoSectors.map(item => <button key={item.id} type="button" aria-pressed={sector === item.id} onClick={() => {
                setSector(item.id);
                captureMarketingEvent("marketing_cta_clicked", { cta: "select_gift_sector", location: "gift_suggestions", variant: item.id, destination: "/" });
              }}>{item.id === "beauty" ? "Beauté" : item.id === "restaurant" ? "Restaurant" : "Commerce"}</button>)}
            </div>
            <div className={styles.giftSuggestionsPanel} data-testid="gift-suggestions-panel">
              <div className={styles.giftSuggestionsHeading}>
                <p>Exemples pour</p>
                <h4>{example.title}</h4>
              </div>
              <div aria-live="polite" aria-atomic="true" aria-label={`Suggestions pour ${example.title}`}>
                {example.suggestions.map(item => (
                  <div key={item.name} className={styles.suggestion} data-testid="gift-suggestion">
                    <div className={styles.suggestionHead}><strong>{item.name}</strong><span>{item.probability}</span></div>
                    <p>{item.condition}<br />Coût estimé pour l’établissement : {item.cost}.</p>
                  </div>
                ))}
              </div>
            </div>
            <p data-testid="gift-example-note" className={`${styles.note} ${styles.giftLibraryNote}`}>{example.note}</p>
            <aside data-testid="gift-control-panel" className={styles.giftControlPanel} aria-labelledby="gift-control-title">
              <p className={styles.giftBandEyebrow}>Vous gardez le dernier mot</p>
              <h4 id="gift-control-title">Des réglages adaptés à votre activité.</h4>
              <p>Les idées ne s’activent pas automatiquement. Dans votre jeu, vous définissez vos propres valeurs et conditions pour chaque lot.</p>
              <ul>
                <li><Check aria-hidden="true" /><span><strong>Coût estimé</strong> par récompense</span></li>
                <li><Check aria-hidden="true" /><span><strong>Probabilité</strong> d’attribution</span></li>
                <li><Check aria-hidden="true" /><span><strong>Stock</strong> disponible</span></li>
                <li><Check aria-hidden="true" /><span><strong>Conditions</strong> d’utilisation</span></li>
              </ul>
            </aside>
            <div data-testid="gift-actions" className={styles.giftActions}>
              <PrimaryButton href={`#demo-${sector}`} trackingName="sector_demo" trackingLocation="gift_suggestions" trackingVariant={sector} appearance="text">Essayer cet univers</PrimaryButton>
              {example.guide ? <Link href={example.guide} className={styles.giftGuide}>Choisir les lots et leurs conditions <ArrowRight size={14} aria-hidden="true" /></Link> : null}
            </div>
          </div>

        </div>
        </details>
      </div>
    </section>
  );
}
