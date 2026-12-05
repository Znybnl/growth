"use client";

import { useEffect, useId, useRef, useState } from "react";
import { PrimaryButton } from "./primary-button";
import { APP_URL } from "@/lib/site";
import { Expand, X } from "lucide-react";
import { gameModels, homeGameModels, type GameModel } from "@/lib/marketing-examples";
import { captureMarketingEvent } from "@/lib/marketing-analytics";
import { GamePreview } from "./game-preview";
import styles from "./showcase.module.css";

export function TemplateGallery({ multisector = false }: { multisector?: boolean }) {
  const [filter, setFilter] = useState("all");
  const collection = multisector ? homeGameModels : gameModels;
  const models = collection.filter(model => filter === "all" || model.type === filter);
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const [selected, setSelected] = useState<GameModel | null>(null);
  const id = useId();

  useEffect(() => {
    if (selected && !dialog.current?.open) dialog.current?.showModal();
  }, [selected]);

  return (
    <section id="modeles" aria-labelledby={`${id}-title`} className={`${styles.container} ${styles.section} ${styles.gallerySection}`}>
      <div className={styles.sectionTop}>
        <div><p className={styles.eyebrow}>Les modèles Okado</p><h2 id={`${id}-title`} className={styles.heading}>{multisector ? "Un jeu aussi unique que votre commerce." : "Un jeu qui ressemble à votre établissement."}</h2></div>
      </div>
      <p className={styles.intro}>Choisissez un univers graphique. Ajoutez votre logo, vos textes et vos lots. Roue ou ticket à gratter, la surprise porte votre signature.</p>
      {multisector && <div role="group" aria-label="Filtrer les modèles" className="mt-5 flex flex-wrap gap-2">
        {[["all", "Tous"], ["Roue de la fortune", "Roues de la fortune"], ["Ticket à gratter", "Tickets à gratter"]].map(([value, label]) => (
          <button key={value} type="button" aria-pressed={filter === value} onClick={() => setFilter(value)}
            className="rounded-full border border-[#d9c9e2] px-4 py-2 text-sm font-semibold aria-pressed:bg-[#6c00f6] aria-pressed:text-white">{label}</button>
        ))}
      </div>}
      <div id={`${id}-models`} className={multisector ? styles.homeModelGrid : styles.modelGrid} role="region" aria-label="Galerie des modèles de jeux">
        {models.map(model => <article key={model.id} className={styles.modelCard}>
          <button type="button" className={styles.modelButton} aria-label={`Voir le modèle ${model.name} — ${model.type}`} onClick={event => {
            opener.current = event.currentTarget;
            setSelected(model);
            captureMarketingEvent("marketing_cta_clicked", { cta: "model_preview", location: "models", variant: model.id, destination: "#modeles" });
          }}>
            <div className={styles.modelArt}><GamePreview model={model} sizes="(min-width: 1200px) 116px, (min-width: 768px) 164px, (min-width: 360px) 116px, 96px" /></div>
            <div className={styles.modelCopy}><strong>{model.name}</strong><span>{model.type}</span><small>Agrandir</small><Expand size={17} aria-hidden="true" /></div>
          </button>
        </article>)}
      </div>
      <p className={styles.note}>{multisector ? "Des univers Beauté, restauration et boutique, avec enseignes et lots fictifs." : "Une sélection de la collection Beauté, avec enseigne et lots fictifs. D’autres modèles sont disponibles pour les autres activités."} Sélectionnez un modèle pour l’agrandir. Les options de couleur et de fond varient selon le modèle.</p>
      <dialog ref={dialog} className={styles.dialog} aria-labelledby={`${id}-dialog-title`}
        onClick={event => { if (event.target === event.currentTarget) dialog.current?.close(); }}
        onClose={() => { setSelected(null); opener.current?.focus({ preventScroll: true }); }}>
        <div className={styles.dialogTop}><h3 id={`${id}-dialog-title`}>{selected?.name}</h3><button type="button" aria-label="Fermer l’aperçu du modèle" onClick={() => dialog.current?.close()}><X size={20} aria-hidden="true" /></button></div>
        {selected ? <><div className={styles.dialogArt}><GamePreview model={selected} eager sizes="228px" /></div><p className={styles.note}>{selected.type} · Exemple fictif. Logo, textes et lots personnalisables ; les options de couleur et de fond dépendent du modèle.</p>{multisector && <PrimaryButton href={APP_URL + "/inscription"} appearance="text" trackingName="start_trial" trackingLocation="model_preview" trackingVariant={selected.id}>Créer mon jeu</PrimaryButton>}</> : null}
      </dialog>
    </section>
  );
}
