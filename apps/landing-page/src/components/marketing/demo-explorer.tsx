"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import { beautyDemoRewards, demoSectors, isBeautyDemoSpecialty, type DemoSector } from "@/lib/demo-examples";
import { captureMarketingEvent } from "@/lib/marketing-analytics";
import { APP_URL } from "@/lib/site";
import { LandingDemo } from "./landing-demo";
import { PrimaryButton } from "./primary-button";
import styles from "./landing-demo.module.css";

function subscribe(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  window.addEventListener("okado-demo-change", onChange);
  return () => { window.removeEventListener("hashchange", onChange); window.removeEventListener("okado-demo-change", onChange); };
}

// Native fragment links preserve attribution and static rendering. Only known
// editorial IDs can change the simulation; nothing is saved or sent to an API.
export function DemoExplorer({ sector, compact = false }: { sector?: DemoSector | "florist"; compact?: boolean }) {
  const [choice, setChoice] = useState<{ sector: DemoSector | "florist"; mechanic: "wheel" | "scratch" }>();
  const [resetKey, setResetKey] = useState(0);
  const [flow, setFlow] = useState<{ scenario: string; stage: 0 | 1 | 2 }>({ scenario: "", stage: 0 });
  const hash = useSyncExternalStore(subscribe, () => window.location.hash, () => "");
  const requested = hash.replace(/^#demo-/, "");
  const specialty = isBeautyDemoSpecialty(requested) && sector === "beauty" ? requested : undefined;
  const variant = specialty ? "beauty" : demoSectors.find(item => item.id === requested && (!sector || item.id === sector))?.id ?? sector ?? "restaurant";
  const homepageJourney = compact && !sector;
  const mechanic = homepageJourney ? variant === "retail" ? "scratch" : "wheel" : choice?.sector === variant ? choice.mechanic : variant === "retail" ? "scratch" : "wheel";
  const selection = specialty ?? variant;
  const scenario = `${selection}-${mechanic}`;
  const stage = flow.scenario === scenario ? flow.stage : 0;
  const reportStage = useCallback((next: 0 | 1 | 2) => setFlow({ scenario, stage: next }), [scenario]);
  const orderedSectors = compact ? [...demoSectors].sort((a, b) => ["restaurant", "beauty", "retail"].indexOf(a.id) - ["restaurant", "beauty", "retail"].indexOf(b.id)) : demoSectors;
  const sectorChoices = !sector ? <nav className={styles.sectorChoices} aria-label="Activité de la démo">
    {orderedSectors.map(item => <a key={item.id} href={`#demo-${item.id}`} aria-label={item.label} aria-current={variant === item.id ? "true" : undefined}
      onClick={(event) => { event.preventDefault(); window.history.pushState(null, "", `#demo-${item.id}`); window.dispatchEvent(new Event("okado-demo-change")); setResetKey(value => value + 1); reportStage(0); captureMarketingEvent("marketing_cta_clicked", { cta: "select_demo_sector", location: "demo_selector", variant: item.id, destination: "/" }); }}>{item.id === "restaurant" ? "Café" : item.id === "beauty" ? "Institut" : "Boutique"}</a>)}
  </nav> : specialty ? <p className={styles.selectedSpecialty}>Exemple · {beautyDemoRewards[specialty].label} <a href="#demo-beauty">Revenir à la démo beauté générale</a></p> : null;

  return <div data-home-hero={homepageJourney ? "true" : undefined} className={`${styles.explorer}${compact ? ` ${styles.explorerCompact}` : ""}`}>
    {(sector === "beauty" ? ["beauty", ...Object.keys(beautyDemoRewards)] : demoSectors.map(item => item.id)).map(id =>
      <span key={id} id={`demo-${id}`} className={styles.anchor} aria-hidden="true" />)}
    {compact ? <div className={styles.homeExperience}>
      <div className={styles.homeControls}>
        <header className={styles.homeHeading}>
          <h2>Jouez comme un client</h2>
        </header>
        {sectorChoices}
        {!homepageJourney && sector !== "florist" && <div role="group" aria-label="Type de jeu" className={styles.mechanicChoices}>
          {(["wheel", "scratch"] as const).map(type => (
            <button key={type} type="button" aria-pressed={mechanic === type}
              onClick={() => { setChoice({ sector: variant, mechanic: type }); reportStage(0); }}>
              {type === "wheel" ? "Roue de la fortune" : "Ticket à gratter"}
            </button>
          ))}
        </div>}
        {!homepageJourney && <aside className={`${styles.homeStory}${stage === 2 ? "" : ` ${styles.homeStoryIntro}`}`} data-testid="demo-context-card" aria-live="polite" aria-atomic="true">
          {stage === 2 ? <>
            <p className={styles.homeStoryEyebrow}>Le parcours de vos clients</p>
            <h3>Imaginez cette expérience avec votre propre marque.</h3>
            <p>Personnalisez votre jeu, choisissez vos cadeaux et préparez votre affiche QR code.</p>
            <PrimaryButton href={`${APP_URL}/inscription`} trackingName="start_trial" trackingLocation="demo_complete">
              Créer un jeu comme celui-ci
            </PrimaryButton>
          </> : <>
            <p className={styles.homeStoryEyebrow}>Du QR code au cadeau</p>
            <p>Suivez le parcours du jeu jusqu’à la confirmation et à l’e-mail de gain.</p>
          </>}
        </aside>}
      </div>
      <div className={styles.homeGame}>
        <LandingDemo key={`${scenario}-${resetKey}`} variant={variant} specialty={specialty} hideHeading homepage homepageJourney={homepageJourney} mechanic={mechanic} onStageChange={reportStage} />
      </div>
    </div> : <>
      <header className={styles.heading}>
        <p className={styles.eyebrow}>Démo interactive</p>
        <h2>À vous de jouer.</h2>
        <p>Découvrez le parcours de vos clients, du jeu à l’e-mail de gain.</p>
      </header>
      {sectorChoices}
    </>}
    {!compact && <LandingDemo key={selection} variant={variant} specialty={specialty} hideHeading />}
  </div>;
}
