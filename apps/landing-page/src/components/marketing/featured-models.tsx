"use client";

import Image from "next/image";
import { useRef, useState, type KeyboardEvent, type UIEvent } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import catalog from "@/lib/homepage-template-catalog.json";
import { APP_URL } from "@/lib/site";
import { captureMarketingEvent } from "@/lib/marketing-analytics";
import { PrimaryButton } from "./primary-button";
import { TemplateGallery } from "./template-gallery";
import styles from "./featured-models.module.css";

const ids = ["beauty-editorial", "travel-scratch-roadtrip", "beauty-botanical", "scratch-christmas-noir-or", "beauty-pop", "beauty-scratch-botanical", "cafe-orange-espresso", "travel-tropical", "cafe-botanical-cocoa"];
const featured = ids.flatMap(id => { const model = catalog.find(item => item.id === id); return model ? [model] : []; });
const mockupImages: Record<string, string> = Object.fromEntries(ids.map((id, index) => [id, `/images/homepage/refonte-demo/modeles/${[
  "noir-et-or", "road-trip-ticket", "botanical", "satin-noir-et-or-ticket", "beauty-pop", "botanique-premium-ticket", "au-cafe-espresso-orange", "vacances-tropicales", "au-cafe-cacao-botanique",
][index]}.webp`]));
const mockupNames: Record<string, string> = Object.fromEntries(ids.map((id, index) => [id, ["Noir et Or", "Road trip", "Botanical", "Satin noir et or", "Beauty Pop", "Botanique Premium", "Au café, espresso orange", "Vacances tropicales", "Au café, cacao botanique"][index]]));
type Filter = "all" | "wheel" | "scratch";

export function FeaturedModels() {
  const [filter, setFilter] = useState<Filter>("all");
  const [index, setIndex] = useState(0);
  const list = useRef<HTMLUListElement>(null);
  const visible = featured.filter(model => filter === "all" || model.gameType === filter);
  const current = visible[index] ?? visible[0];
  function selectFilter(value: Filter) { setFilter(value); setIndex(0); list.current?.scrollTo({ left: 0, behavior: "instant" }); captureMarketingEvent("marketing_cta_clicked", { cta: "filter_featured_models", location: "featured_models", variant: value, destination: "/" }); }
  function advance(direction: number) {
    const next = (index + direction + visible.length) % visible.length;
    setIndex(next);
    captureMarketingEvent("marketing_cta_clicked", { cta: "browse_featured_models", location: "featured_models", variant: filter, destination: "/" });
    if (window.matchMedia("(max-width: 760px)").matches) {
      const rail = list.current;
      const card = rail?.children[next] as HTMLElement | undefined;
      if (rail && card) rail.scrollTo({ left: rail.scrollLeft + card.getBoundingClientRect().left - rail.getBoundingClientRect().left - (rail.clientWidth - card.offsetWidth) / 2, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
    }
  }
  function handleKeyDown(event: KeyboardEvent<HTMLUListElement>) {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      advance(event.key === "ArrowRight" ? 1 : -1);
    }
  }
  function handleScroll(event: UIEvent<HTMLUListElement>) {
    if (!window.matchMedia("(max-width: 760px)").matches) return;
    const rail = event.currentTarget;
    const center = rail.getBoundingClientRect().left + rail.clientWidth / 2;
    let closest = 0;
    let distance = Infinity;
    Array.from(rail.children).forEach((child, position) => {
      const rect = child.getBoundingClientRect();
      const delta = Math.abs(rect.left + rect.width / 2 - center);
      if (delta < distance) { distance = delta; closest = position; }
    });
    setIndex(closest);
  }
  return <section id="modeles" className={styles.section} aria-labelledby="featured-models-title">
    <div className={styles.inner}>
      <header data-scroll-reveal className={styles.header}>
        <h2 id="featured-models-title">Un jeu aussi unique que votre commerce.</h2>
        <div><p>Choisissez un univers, ajoutez votre logo, vos textes et vos lots.</p>
          <div className={styles.filters} role="group" aria-label="Type de modèle">
            {([ ["all", "Tous"], ["wheel", "Roues"], ["scratch", "Tickets"] ] as const).map(([value,label]) => <button key={value} type="button" aria-pressed={filter === value} onClick={() => selectFilter(value)}>{label}</button>)}
          </div>
        </div>
      </header>
      <ul className={styles.fan} ref={list} aria-label="Sélection de modèles" tabIndex={0} onKeyDown={handleKeyDown} onScroll={handleScroll}>
        {visible.map((model, position) => {
          let offset = position - index;
          if (offset > visible.length / 2) offset -= visible.length;
          if (offset < -visible.length / 2) offset += visible.length;
          const image = mockupImages[model.id];
          return <li key={model.id} className={styles.card} data-center={offset === 0} data-far={Math.abs(offset) > 3}
            style={{ "--offset": offset, "--depth": 10 - Math.abs(offset) } as React.CSSProperties}>
            <div className={styles.phone}><Image src={image} alt={`Modèle ${mockupNames[model.id]}`} width={640} height={1357} sizes="(max-width: 760px) 232px, 262px" loading="lazy" /></div>
            <p><strong>{mockupNames[model.id]}</strong><span>{model.gameType === "wheel" ? "Roue de la fortune" : "Ticket à gratter"}</span></p>
          </li>;
        })}
      </ul>
      <div className={styles.actions}>
        <div className={styles.arrows}>
          <button type="button" aria-label="Modèle précédent" onClick={() => advance(-1)}><ChevronLeft aria-hidden="true" /></button>
          <output aria-live="polite">{index + 1} sur {visible.length}<span className={styles.srOnly}> : {current && mockupNames[current.id]}</span></output>
          <button type="button" aria-label="Modèle suivant" onClick={() => advance(1)}><ChevronRight aria-hidden="true" /></button>
        </div>
        <PrimaryButton href={`${APP_URL}/inscription`} trackingName="start_trial" trackingLocation="featured_models" className={styles.cta}>Personnaliser un modèle</PrimaryButton>
        <details className={styles.catalog}><summary>Voir tous les modèles et les filtres</summary><TemplateGallery multisector sectionId="catalogue-complet" /></details>
      </div>
    </div>
  </section>;
}
