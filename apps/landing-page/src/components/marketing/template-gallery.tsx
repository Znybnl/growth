"use client";

import Image from "next/image";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import { PrimaryButton } from "./primary-button";
import { APP_URL } from "@/lib/site";
import { gameModels, type GameModel } from "@/lib/marketing-examples";
import { captureMarketingEvent } from "@/lib/marketing-analytics";
import styles from "./showcase.module.css";
import catalog from "@/lib/homepage-template-catalog.json";
import inspirations from "@/lib/homepage-gallery-inspirations.json";

type HomepageArtwork = {
  id: string;
  name: string;
  preview: string;
  width: number;
  height: number;
  previewHighRes?: string;
  previewHighResWidth?: number;
  previewHighResHeight?: number;
};

type HomepageTemplate = HomepageArtwork & {
  gameType: "wheel" | "scratch";
  sectors: string[];
  previewBackground: string;
  description: string;
};

type GalleryInspiration = HomepageArtwork & {
  activity: "restaurant" | "retail";
};

type Activity = "all" | "restaurant" | "beauty" | "retail" | "travel";
type Mechanic = "all" | "wheel" | "scratch";
type GallerySelection = GameModel | HomepageTemplate;

const homepageTemplates = catalog as HomepageTemplate[];
const galleryInspirations = inspirations as GalleryInspiration[];
const activities: Array<{ id: Activity; label: string }> = [
  { id: "all", label: "Toutes" },
  { id: "restaurant", label: "Restaurants & cafés" },
  { id: "beauty", label: "Beauté & bien-être" },
  { id: "retail", label: "Boutiques & commerces" },
  { id: "travel", label: "Voyages & tourisme" },
];
const mechanics: Array<{ id: Mechanic; label: string }> = [
  { id: "all", label: "Tous" },
  { id: "wheel", label: "Roue de la fortune" },
  { id: "scratch", label: "Ticket à gratter" },
];

function isHomepageTemplate(model: GallerySelection): model is HomepageTemplate {
  return "preview" in model;
}

function mechanicLabel(type: string) {
  return type === "wheel" ? "Roue de la fortune" : "Ticket à gratter";
}

function HomepagePreview({ model, eager = false, sizes, alt = "" }: { model: HomepageArtwork; eager?: boolean; sizes: string; alt?: string }) {
  const highResolution = eager && model.previewHighRes;
  return (
    <div className={styles.homeModelPhone} data-testid="home-model-phone">
      <Image
        src={highResolution ? model.previewHighRes! : model.preview}
        alt={alt}
        width={highResolution ? model.previewHighResWidth ?? model.width : model.width}
        height={highResolution ? model.previewHighResHeight ?? model.height : model.height}
        sizes={sizes}
        loading={eager ? "eager" : "lazy"}
        fetchPriority={eager ? "high" : undefined}
        quality={82}
        unoptimized={Boolean(highResolution)}
      />
    </div>
  );
}

export function TemplateGallery({ multisector = false }: { multisector?: boolean }) {
  const [activity, setActivity] = useState<Activity>("all");
  const [mechanic, setMechanic] = useState<Mechanic>("all");
  const [selected, setSelected] = useState<GallerySelection | null>(null);
  const [canScrollPrevious, setCanScrollPrevious] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLButtonElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const id = useId();
  const filteredTemplates = homepageTemplates.filter((model) => {
    const matchesActivity = activity === "all" || model.sectors.includes(activity);
    const matchesMechanic = mechanic === "all" || model.gameType === mechanic;
    return matchesActivity && matchesMechanic;
  });
  const filteredInspirations = galleryInspirations.filter((item) => {
    const matchesActivity = activity === "all" || item.activity === activity;
    const matchesMechanic = mechanic === "all" || mechanic === "wheel";
    return matchesActivity && matchesMechanic;
  });

  useEffect(() => {
    if (selected && !dialog.current?.open) dialog.current?.showModal();
  }, [selected]);

  useEffect(() => {
    rail.current?.scrollTo({ left: 0, behavior: "auto" });
  }, [activity, mechanic]);

  useEffect(() => {
    const element = rail.current;
    if (!element) {
      setCanScrollPrevious(false);
      setCanScrollNext(false);
      return;
    }
    const updateControls = () => {
      const maxScroll = element.scrollWidth - element.clientWidth;
      setCanScrollPrevious(element.scrollLeft > 2);
      setCanScrollNext(maxScroll - element.scrollLeft > 2);
    };
    updateControls();
    element.addEventListener("scroll", updateControls, { passive: true });
    const observer = new ResizeObserver(updateControls);
    observer.observe(element);
    return () => {
      element.removeEventListener("scroll", updateControls);
      observer.disconnect();
    };
  }, [activity, mechanic, filteredTemplates.length]);

  function openPreview(model: GallerySelection, button: HTMLButtonElement) {
    opener.current = button;
    setSelected(model);
    captureMarketingEvent("marketing_cta_clicked", {
      cta: "model_preview",
      location: "models",
      variant: model.id,
      destination: "#modeles",
    });
  }

  function scrollRail(direction: -1 | 1) {
    if (!rail.current) return;
    rail.current.scrollBy({
      left: direction * Math.max(rail.current.clientWidth * 0.84, 260),
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  }

  function handleRailKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      scrollRail(event.key === "ArrowRight" ? 1 : -1);
    }
  }

  return (
    <section id="modeles" aria-labelledby={`${id}-title`} className={`${styles.container} ${styles.section} ${styles.gallerySection} ${multisector ? styles.homepageGallery : ""}`}>
      <div className={`${styles.sectionTop} ${multisector ? styles.homeGalleryHeader : ""}`}>
        <div>
          <p className={styles.eyebrow}>Les modèles Okado</p>
          <h2 id={`${id}-title`} className={`${styles.heading} ${multisector ? styles.homeModelHeading : ""}`}>
            {multisector ? "Un jeu aussi unique que votre commerce." : "Un jeu qui ressemble à votre établissement."}
          </h2>
        </div>
        {multisector ? (
          <p className={styles.homeGalleryIntro}>
            Découvrez les univers disponibles dans Okado. Ajoutez votre logo, vos textes et vos lots, puis choisissez la roue ou le ticket qui vous ressemble.
          </p>
        ) : null}
      </div>
      {!multisector ? (
        <p className={styles.intro}>
          Découvrez les univers disponibles dans Okado. Ajoutez votre logo, vos textes et vos lots, puis choisissez la roue ou le ticket qui vous ressemble.
        </p>
      ) : null}

      {multisector ? (
        <>
          <div className={styles.homeModelExplore} data-testid="home-model-explore">
            <div className={`${styles.homeModelFilterGroup} ${styles.homeModelActivity}`}>
              <label htmlFor={`${id}-activity`}>Votre activité</label>
              <select id={`${id}-activity`} value={activity} onChange={(event) => setActivity(event.currentTarget.value as Activity)}>
                {activities.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
              </select>
            </div>
            <div className={styles.homeModelFilterGroup} role="group" aria-labelledby={`${id}-mechanic-label`}>
              <span id={`${id}-mechanic-label`}>Votre jeu</span>
              <div className={styles.homeModelFilters}>
                {mechanics.map((item) => (
                  <button key={item.id} type="button" aria-pressed={mechanic === item.id} onClick={() => setMechanic(item.id)}>
                    {item.label}
                  </button>
                ))}
              </div>
              <select aria-label="Votre jeu" value={mechanic} onChange={(event) => setMechanic(event.currentTarget.value as Mechanic)}>
                {mechanics.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
              </select>
            </div>

            <div className={styles.homeModelNav}>
              <span className={styles.homeModelCount} aria-live="polite">{filteredTemplates.length} {filteredTemplates.length === 1 ? "modèle" : "modèles"}</span>
              <div className={styles.homeModelNavButtons}>
                <button type="button" aria-label="Modèles précédents" aria-controls={`${id}-rail`} disabled={!canScrollPrevious} onClick={() => scrollRail(-1)}>
                  <ChevronLeft size={20} aria-hidden="true" />
                </button>
                <button type="button" aria-label="Modèles suivants" aria-controls={`${id}-rail`} disabled={!canScrollNext} onClick={() => scrollRail(1)}>
                  <ChevronRight size={20} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          <div className={styles.homeModelStage} data-testid="home-model-stage">
          {filteredTemplates.length ? (
            <div
              ref={rail}
              id={`${id}-rail`}
              className={styles.homeModelRail}
              role="region"
              aria-label="Galerie des modèles Okado, faites défiler avec les flèches"
              tabIndex={0}
              onKeyDown={handleRailKeyDown}
            >
              {filteredTemplates.map((model) => (
                <article key={model.id} className={styles.homeModelCard} data-template-id={model.id}>
                  <button
                    type="button"
                    className={styles.homeModelOpen}
                    onClick={(event) => openPreview(model, event.currentTarget)}
                  >
                    <div className={styles.homeModelArt} data-testid="home-model-art">
                      <HomepagePreview model={model} sizes="(min-width: 1440px) 240px, (min-width: 900px) 224px, (min-width: 768px) 220px, (min-width: 390px) 224px, 208px" />
                    </div>
                    <div className={styles.homeModelCopy}>
                      <span className={styles.homeModelIdentity}>
                        <strong>{model.name}</strong>
                        <span>{mechanicLabel(model.gameType)}</span>
                      </span>
                      <span className={styles.homeModelAction}><Expand size={15} aria-hidden="true" /> Voir le modèle</span>
                    </div>
                  </button>
                </article>
              ))}
            </div>
          ) : (
            <p className={styles.homeModelEmpty} role="status">Aucun modèle ne correspond à ces filtres. Choisissez une autre activité ou mécanique.</p>
          )}
          <p className={styles.note}>Ajoutez votre logo, adaptez les textes et choisissez vos lots. Les options de couleur et de fond dépendent du modèle.</p>
          {filteredInspirations.length ? (
            <section className={styles.homeModelInspirations} aria-labelledby={`${id}-inspirations-title`}>
              <div className={styles.homeModelInspirationsHeader}>
                <h3 id={`${id}-inspirations-title`}>Autres inspirations visuelles</h3>
                <p>Des variantes graphiques Au café et de saison, en complément des modèles du catalogue.</p>
              </div>
              <div className={styles.homeModelInspirationRail} role="region" aria-label="Autres inspirations visuelles, faites défiler pour les parcourir" tabIndex={0}>
                {filteredInspirations.map((item) => (
                  <figure key={item.id} className={styles.homeModelInspirationCard}>
                    <div className={styles.homeModelArt}>
                      <HomepagePreview
                        model={item}
                        sizes="(min-width: 1440px) 240px, (min-width: 900px) 224px, (min-width: 768px) 220px, (min-width: 390px) 224px, 208px"
                        alt={`Aperçu de roue : ${item.name}`}
                      />
                    </div>
                    <figcaption className={styles.homeModelInspirationCopy}>
                      <strong>{item.name}</strong>
                      <span>{item.activity === "restaurant" ? "Au café" : "Saison & fêtes"}</span>
                    </figcaption>
                  </figure>
                ))}
              </div>
            </section>
          ) : null}
          </div>
        </>
      ) : (
        <div className={styles.modelGrid} role="region" aria-label="Galerie des modèles de jeux">
          {gameModels.map((model) => (
            <article key={model.id} className={styles.modelCard}>
              <button type="button" className={styles.modelButton} aria-label={`Voir le modèle ${model.name} — ${model.type}`} onClick={(event) => openPreview(model, event.currentTarget)}>
                <div className={styles.modelArt}><LegacyPreview model={model} /></div>
                <div className={styles.modelCopy}><strong>{model.name}</strong><span>{model.type}</span><small>Agrandir</small><Expand size={17} aria-hidden="true" /></div>
              </button>
            </article>
          ))}
        </div>
      )}

      <dialog
        ref={dialog}
        className={multisector ? styles.homeModelDialog : styles.dialog}
        aria-labelledby={`${id}-dialog-title`}
        onClick={(event) => { if (event.target === event.currentTarget) dialog.current?.close(); }}
        onClose={() => { setSelected(null); opener.current?.focus({ preventScroll: true }); }}
      >
        <div className={multisector ? styles.homeModelDialogTop : styles.dialogTop}>
          <h3 id={`${id}-dialog-title`}>{selected?.name}</h3>
          <button type="button" aria-label="Fermer l’aperçu du modèle" onClick={() => dialog.current?.close()}><X size={20} aria-hidden="true" /></button>
        </div>
        {selected ? (
          <>
            <div className={styles.dialogArt}>
              {isHomepageTemplate(selected)
                ? <HomepagePreview model={selected} eager sizes="(min-width: 720px) 300px, 74vw" />
                : <LegacyPreview model={selected} eager sizes="228px" />}
            </div>
            {multisector ? (
              <>
                <p className={styles.note}>{mechanicLabel(isHomepageTemplate(selected) ? selected.gameType : "wheel")} · Personnalisez le logo, les textes et les lots selon le modèle.</p>
                <PrimaryButton href={`${APP_URL}/inscription`} appearance="text" trackingName="start_trial" trackingLocation="model_preview" trackingVariant={selected.id}>
                  Créer mon jeu
                </PrimaryButton>
              </>
            ) : (
              <p className={styles.note}>{isHomepageTemplate(selected) ? mechanicLabel(selected.gameType) : selected.type} · Exemple fictif. Logo, textes et lots personnalisables ; les options de couleur et de fond dépendent du modèle.</p>
            )}
          </>
        ) : null}
      </dialog>
    </section>
  );
}

function LegacyPreview({ model, eager = false, sizes = "208px" }: { model: GameModel; eager?: boolean; sizes?: string }) {
  return (
    <div className={styles.phone}>
      <Image src={model.image} alt={`Rendu Okado du modèle ${model.name} — ${model.type}`} sizes={sizes} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined} />
    </div>
  );
}
