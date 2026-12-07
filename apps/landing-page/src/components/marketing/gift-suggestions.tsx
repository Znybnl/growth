"use client";

import { useState } from "react";
import Image, { getImageProps } from "next/image";
import Link from "next/link";
import { ArrowRight, Check, SlidersHorizontal } from "lucide-react";
import { demoSectors, type DemoSector } from "@/lib/demo-examples";
import { captureMarketingEvent } from "@/lib/marketing-analytics";
import { PrimaryButton } from "./primary-button";
import styles from "./showcase.module.css";

import cafeReward from "../../../public/images/homepage/da-09-final/rewards/vis-30-cafe-reward.webp";
import cafeRewardMobile from "../../../public/images/homepage/da-09-final/rewards/vis-30-cafe-reward-mobile.webp";
import beautyReward from "../../../public/images/homepage/da-09-final/rewards/vis-31-beauty-gift-box.webp";
import beautyRewardMobile from "../../../public/images/homepage/da-09-final/rewards/vis-31-beauty-gift-box.webp";
import boutiqueReward from "../../../public/images/homepage/da-08-09/rewards/vis-32-boutique-gift-handoff.webp";
import boutiqueRewardMobile from "../../../public/images/homepage/da-08-09/rewards/vis-32-boutique-gift-handoff-mobile.webp";

type Suggestion = { name: string; condition: string; probability?: string; cost?: string };
const examples: Record<DemoSector, { title: string; note: string; guide?: string; suggestions: Suggestion[] }> = {
  beauty: {
    title: "Ongles",
    note: "Extraits de la bibliothèque Beauté. Coûts estimés et probabilités individuels, indicatifs et modifiables ; ils ne constituent pas un jeu complet.",
    guide: "/guides/lots-institut-beaute",
    suggestions: [
      { name: "French offerte", probability: "15 %", cost: "3 €", condition: "Avec une pose payante." },
      { name: "Nail art offert", probability: "15 %", cost: "2 €", condition: "Jusqu’à 2 ongles, avec une pose payante." },
      { name: "Pose offerte", probability: "3 %", cost: "15 €", condition: "Pose semi-permanente mains, couleur unie." },
    ],
  },
  restaurant: {
    title: "Restaurants & cafés",
    note: "Idées illustratives à saisir dans votre jeu. Vous définissez les coûts, probabilités, stocks et conditions selon votre carte.",
    guide: "/guides/lots-restaurant",
    suggestions: [
      { name: "Dessert offert", condition: "Exemple : avec un repas lors d’une prochaine visite." },
      { name: "Café offert", condition: "Exemple : un café de votre sélection, à présenter au comptoir." },
      { name: "Avantage sur un prochain repas", condition: "Exemple : remise à définir, hors menus et offres en cours." },
    ],
  },
  retail: {
    title: "Boutiques & commerces",
    note: "Idées illustratives à saisir dans votre jeu. Vous choisissez les produits, leurs coûts, leurs stocks et leurs conditions ; ce n’est pas un catalogue automatique.",
    suggestions: [
      { name: "Produit découverte", condition: "Exemple : un produit de votre sélection, dans la limite du stock prévu." },
      { name: "Petit cadeau avec un achat", condition: "Exemple : un accessoire offert lors d’un prochain achat." },
      { name: "Remise sur une prochaine visite", condition: "Exemple : montant et minimum d’achat à définir par votre boutique." },
    ],
  },
};

const rewardMobileImageProps = {
  restaurant: getImageProps({ src: cafeRewardMobile, alt: "", sizes: "35vw", quality: 82 }).props,
  beauty: getImageProps({ src: beautyRewardMobile, alt: "", sizes: "35vw", quality: 82 }).props,
  boutique: getImageProps({ src: boutiqueRewardMobile, alt: "", sizes: "35vw", quality: 82 }).props,
};

export function GiftSuggestions() {
  const [sector, setSector] = useState<DemoSector>("beauty");
  const example = examples[sector];
  const rewards = [
    {
      label: "Restauration",
      title: "Dessert offert",
      copy: "Un cadeau pour une prochaine visite, selon les conditions de votre établissement.",
      alt: "Cappuccino et tartelette servis sur une table de café.",
      desktop: cafeReward,
      mobileProps: rewardMobileImageProps.restaurant,
    },
    {
      label: "Beauté",
      title: "Un produit de soin offert",
      copy: "Un produit découverte sélectionné par l’institut, selon le stock disponible et les conditions choisies.",
      alt: "Coffret de soins avec sérum et crème présenté à la cliente.",
      desktop: beautyReward,
      mobileProps: rewardMobileImageProps.beauty,
    },
    {
      label: "Boutique",
      title: "Un produit découverte",
      copy: "Un petit cadeau pour accompagner un prochain achat, dans la limite du stock prévu.",
      alt: "Une commerçante remet un paquet cadeau à une cliente dans sa boutique.",
      desktop: boutiqueReward,
      mobileProps: rewardMobileImageProps.boutique,
    },
  ];

  return (
    <section id="fonctionnalites" aria-labelledby="gift-title" className={`${styles.gifts} ${styles.section}`}>
      <div className={styles.container}>
        <header className={styles.giftHeader}>
          <p className={styles.eyebrow}>Des lots adaptés à votre activité</p>
          <h2 id="gift-title" className={`${styles.heading} ${styles.dplusHeading}`}>Votre budget, vos règles.</h2>
          <p className={styles.intro}>Un soin, un dessert ou un produit découverte : choisissez un cadeau qui a du sens pour vos clients et pour votre établissement.</p>
        </header>

        <div className={styles.giftExamples} role="region" aria-label="Exemples de cadeaux selon votre activité" tabIndex={0}>
          {rewards.map((reward) => (
            <article key={reward.label} className={styles.giftRewardCard}>
              <figure>
                <picture>
                  <source media="(max-width: 600px)" srcSet={reward.mobileProps.srcSet} sizes={reward.mobileProps.sizes} />
                  <Image src={reward.desktop} alt={reward.alt} sizes="(min-width: 1200px) 350px, (min-width: 768px) 30vw, 82vw" />
                </picture>
                <figcaption className={styles.giftRewardCopy}>
                  <span>{reward.label}</span>
                  <h3>{reward.title}</h3>
                  <p>{reward.copy}</p>
                </figcaption>
              </figure>
            </article>
          ))}
        </div>

        <div className={styles.giftDecisionBand}>
          <div className={styles.giftLibrary}>
            <div className={styles.giftLibraryHeading}>
              <div><p className={styles.giftBandEyebrow}>La bibliothèque de récompenses</p><h3>Quelques idées à adapter</h3></div>
              <span>{example.title}</span>
            </div>
            <div className={styles.giftChoices} role="group" aria-label="Activité des exemples de lots">
              {demoSectors.map(item => <button key={item.id} type="button" aria-pressed={sector === item.id} onClick={() => {
                setSector(item.id);
                captureMarketingEvent("marketing_cta_clicked", { cta: "select_gift_sector", location: "gift_suggestions", variant: item.id, destination: "/" });
              }}>{item.id === "beauty" ? "Beauté" : item.id === "restaurant" ? "Restaurant" : "Commerce"}</button>)}
            </div>
            <div aria-live="polite" aria-atomic="true">
              {example.suggestions.map(item => (
                <div key={item.name} className={styles.suggestion}>
                  <div className={styles.suggestionHead}><strong>{item.name}</strong>{item.probability ? <span>{item.probability}</span> : null}</div>
                  <p>{item.condition}{item.cost ? <><br />Coût estimé pour l’établissement : {item.cost}.</> : null}</p>
                </div>
              ))}
              <p className={`${styles.note} mt-4`}>{example.note}</p>
            </div>
            <div className={styles.giftActions}>
              <PrimaryButton href={`#demo-${sector}`} trackingName="sector_demo" trackingLocation="gift_suggestions" trackingVariant={sector} appearance="text">Essayer cet univers</PrimaryButton>
              {example.guide ? <Link href={example.guide} className={styles.giftGuide}>Choisir les lots et leurs conditions <ArrowRight size={14} aria-hidden="true" /></Link> : null}
            </div>
          </div>

          <aside className={styles.giftControlPanel} aria-labelledby="gift-control-title">
            <span className={styles.giftControlIcon}><SlidersHorizontal aria-hidden="true" /></span>
            <p className={styles.giftBandEyebrow}>Vous gardez le dernier mot</p>
            <h3 id="gift-control-title">Des réglages adaptés à votre activité.</h3>
            <p>Les idées ne s’activent pas automatiquement. Dans votre jeu, vous définissez vos propres valeurs et conditions pour chaque lot.</p>
            <ul>
              <li><Check aria-hidden="true" /><span><strong>Coût estimé</strong> par récompense</span></li>
              <li><Check aria-hidden="true" /><span><strong>Probabilité</strong> d’attribution</span></li>
              <li><Check aria-hidden="true" /><span><strong>Stock</strong> disponible</span></li>
              <li><Check aria-hidden="true" /><span><strong>Conditions</strong> d’utilisation</span></li>
            </ul>
          </aside>
        </div>
      </div>
    </section>
  );
}
