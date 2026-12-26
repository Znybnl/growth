"use client";

import { useEffect, useId, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  Gift,
  Mail,
  MessageSquare,
  RotateCcw,
  ShieldCheck,
} from "lucide-react";
import { captureMarketingEvent } from "@/lib/marketing-analytics";
import { APP_URL } from "@/lib/site";
import { PrimaryButton } from "./primary-button";
import { beautyDemoRewards, type BeautyDemoSpecialty, type DemoSector } from "@/lib/demo-examples";
import { DemoScratchCard } from "./demo-scratch-card";
import { travelModels, travelWheelPalettes, travelWheelSegments, type TravelFormat } from "@/lib/travel-models";
import rosePowderBackground from "../../../public/images/beauty-rose-satin.webp";
import {
  DemoMailPreview,
  DemoRedemption,
} from "./demo-story-panels";
import styles from "./landing-demo.module.css";

const wheelSegments = [
  { label: "Dessert", dark: false },
  { label: "Perdu", dark: true },
  { label: "Café", dark: false },
  { label: "Perdu", dark: true },
  { label: "Remise", dark: false },
  { label: "Perdu", dark: true },
  { label: "Boisson", dark: false },
  { label: "Perdu", dark: true },
];
const beautyWheelSegments = [
  { label: "Soin", dark: false },
  { label: "Perdu", dark: true },
  { label: "−10 %", dark: false },
  { label: "Perdu", dark: true },
  { label: "Mini soin", dark: false },
  { label: "Perdu", dark: true },
  { label: "Trousse", dark: false },
  { label: "Perdu", dark: true },
];
const retailWheelSegments = [
  { label: "Produit découverte", dark: false },
  { label: "Perdu", dark: true },
  { label: "Cadeau", dark: false },
  { label: "Perdu", dark: true },
  { label: "Remise", dark: false },
  { label: "Perdu", dark: true },
  { label: "Échantillon", dark: false },
  { label: "Perdu", dark: true },
];
const floralWheelSegments = ["Bouquet", "−10 %", "Une rose", "Mini vase", "Fleurs", "−15 %", "Plante", "Surprise"].map((label, index) => ({ label, dark: index % 2 === 0 }));
const demoChartData = [
  { day: "Lun.", scans: 22, leads: 7 },
  { day: "Mar.", scans: 34, leads: 11 },
  { day: "Mer.", scans: 29, leads: 9 },
  { day: "Jeu.", scans: 48, leads: 17 },
  { day: "Ven.", scans: 61, leads: 23 },
  { day: "Sam.", scans: 74, leads: 31 },
  { day: "Dim.", scans: 52, leads: 19 },
];
const kpis = [
  { label: "Scans", value: "320" },
  { label: "Participations", value: "224" },
  { label: "Contacts collectés", value: "117" },
  { label: "Conversion parties / scans", value: "70 %" },
];
const stages = ["Jouer", "Recevoir", "E-mail"];
type DemoStep =
  | "intro"
  | "action"
  | "spinning"
  | "scratching"
  | "form"
  | "done"
  | "mail";
const panelTitles: Partial<Record<DemoStep, string>> = {
  action: "Avant de jouer",
  done: "Votre gain est confirmé !",
  mail: "Votre e-mail de gain",
};

function wheelPoint(degrees: number) {
  const radians = ((degrees - 90) * Math.PI) / 180;
  return `${150 + 146 * Math.cos(radians)},${150 + 146 * Math.sin(radians)}`;
}

export function LandingDemo({
  variant = "restaurant",
  specialty,
  hideHeading = false,
  homepage = false,
  homepageJourney = false,
  mechanic,
  onStageChange,
  travelFormat = "wheel",
  travelTheme = "elegant",
}: {
  variant?: DemoSector | "travel" | "florist";
  specialty?: BeautyDemoSpecialty;
  hideHeading?: boolean;
  homepage?: boolean;
  homepageJourney?: boolean;
  mechanic?: "wheel" | "scratch";
  onStageChange?: (stage: 0 | 1 | 2) => void;
  travelFormat?: TravelFormat;
  travelTheme?: keyof typeof travelWheelPalettes;
}) {
  const id = useId();
  const [step, setStep] = useState<DemoStep>("intro");
  const [rotation, setRotation] = useState(0);
  const [gameInstance, setGameInstance] = useState(0);
  const screen = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const panelHeading = useRef<HTMLHeadingElement>(null);
  const playButton = useRef<HTMLButtonElement>(null);
  const previousStep = useRef<DemoStep>("intro");
  const isFlorist = variant === "florist";
  const isBeauty = variant === "beauty";
  const isRetail = variant === "retail";
  const isTravel = variant === "travel";
  const isScratch = mechanic ? mechanic === "scratch" : isRetail;
  const isScratchGame = isTravel ? travelFormat === "scratch" : isScratch;
  const selectedTravelModel = travelModels.find((model) => model.palette === travelTheme) ?? travelModels[0];
  const beautyReward = isBeauty && specialty ? beautyDemoRewards[specialty] : undefined;
  const segments = isFlorist ? floralWheelSegments : isBeauty
    ? beautyWheelSegments.map((segment, index) => beautyReward && !segment.dark
      ? { ...segment, label: index === 0 ? beautyReward.wheelLabel : beautyReward.otherLabels[index / 2 - 1] }
      : segment)
    : isRetail ? retailWheelSegments : isTravel ? travelWheelSegments : wheelSegments;
  const segmentDegrees = 360 / segments.length;
  const winningSegmentCenterDegrees = segmentDegrees / 2;
  const winningRotationDegrees = isTravel ? 270 : homepage && !isScratchGame && (variant === "restaurant" || variant === "beauty")
    ? 360 - ((variant === "restaurant" ? 1 : 3) * 45 + 22.5)
    : 360 - winningSegmentCenterDegrees;
  const wheelDarkStart = isFlorist ? "#b0c1a5" : homepage && !isBeauty && !isRetail ? "var(--demo-accent)" : isBeauty ? (homepage ? "#e4d4bb" : "#ad6078") : isRetail ? (homepage ? "#181613" : "#866143") : "#916337";
  const wheelDarkEnd = isFlorist ? "#a2b795" : homepage && !isBeauty && !isRetail ? "var(--demo-deep)" : isBeauty ? (homepage ? "#d2ba92" : "#62304a") : isRetail ? (homepage ? "#080808" : "#563f54") : "#49351e";
  const businessName = isFlorist ? "L’Atelier Floral" : isTravel ? "Bleu Voyages" : isRetail ? "La petite boutique" : isBeauty ? (homepage ? "L’Institut" : "L’atelier beauté") : homepage ? "Au Café" : "Le bistro";
  const rewardLabel = isFlorist ? "un bouquet" : isTravel ? "un tote bag (exemple fictif)" : isRetail ? "un produit découverte" : isBeauty ? (homepage && !isScratchGame ? "un soin visage offert" : beautyReward?.reward ?? "un soin découverte") : homepage && !isScratchGame ? "un cookie offert" : "1 dessert";
  const homepageReward = isRetail ? "Un produit découverte offert" : isBeauty ? "Un soin visage offert" : "Un cookie offert";
  const hasPanel = step !== "intro" && step !== "spinning" && step !== "scratching";
  const stage =
    step === "done" || step === "mail" ? 2 : step === "form" ? 1 : 0;

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );
  useEffect(() => {
    screen.current?.scrollTo({ top: 0, left: 0 });
    if (hasPanel) panelHeading.current?.focus({ preventScroll: true });
    if (step === "intro" && previousStep.current !== "intro")
      playButton.current?.focus({ preventScroll: true });
    previousStep.current = step;
  }, [step, hasPanel]);

  useEffect(() => {
    onStageChange?.(stage);
  }, [onStageChange, stage]);

  function resetDemo() {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    onStageChange?.(0);
    setGameInstance(value => value + 1);
    setStep("intro");
    setRotation(0);
  }

  function beginDemo() {
    if (!isTravel) captureMarketingEvent("marketing_demo_started", { variant, specialty, game_type: isScratchGame ? "scratch" : "wheel" });
    if (homepageJourney) startSpin();
    else setStep("action");
  }

  function startSpin() {
    if (isScratchGame) { setStep("scratching"); return; }
    setStep("spinning");
    setRotation((value) => {
      const normalized = ((value % 360) + 360) % 360;
      return (
        value + 4 * 360 + ((winningRotationDegrees - normalized + 360) % 360)
      );
    });
    if (timer.current) clearTimeout(timer.current);
    const reducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    timer.current = setTimeout(
      () => setStep("form"),
      reducedMotion ? 100 : isTravel ? 4400 : 2100,
    );
  }

  function complete() {
    setStep(homepageJourney ? "mail" : "done");
    if (!isTravel) captureMarketingEvent("marketing_demo_completed", { variant, specialty, game_type: isScratchGame ? "scratch" : "wheel" });
  }

  return (
    <div data-testid="demo-game" className={`${styles.demo}${homepage ? ` ${styles.demoHomepage}` : ""}`} data-variant={variant} data-homepage={homepage ? "true" : undefined} data-homepage-journey={homepageJourney ? "true" : undefined} data-game-type={isScratchGame ? "scratch" : "wheel"} data-travel-theme={travelTheme} data-travel-format={travelFormat}>
      {!hideHeading && <header className={styles.heading}>
        <p className={styles.eyebrow}>
          <span className={styles.liveDot} /> Démo interactive
        </p>
        <h2>À vous de jouer.</h2>
        <p>
          Découvrez le parcours de vos clients, du jeu à l’e-mail de gain.
        </p>
      </header>}
      <div className={styles.workspace}>
        <div className={styles.player}>
          <div className={styles.columnLabel}>
            <span>01</span> Côté client{" "}
          </div>
          <ol
            className={styles.progress}
            aria-label="Étapes de la démonstration"
          >
            {stages.map((label, index) => (
              <li
                key={label}
                aria-current={stage === index ? "step" : undefined}
                data-complete={stage > index}
              >
                <span>
                  {stage > index ? (
                    <Check size={12} aria-hidden="true" />
                  ) : (
                    index + 1
                  )}
                </span>
                {label}
              </li>
            ))}
          </ol>
          <div className={styles.phone} data-testid="demo-phone" style={isBeauty && !homepage ? { backgroundImage: `url("${rosePowderBackground.src}")` } : undefined}>
            <div className={styles.phoneTop} aria-hidden="true">
              <span>9:41</span>
              <span className={styles.speaker} />
              <span>•••</span>
            </div>
            <div ref={screen} className={styles.screen} data-testid="demo-screen" data-screen-step={step}>
              {homepage && isRetail && <div className={styles.retailBackdropCopy} aria-hidden="true"><b>La petite boutique</b><strong>JOUEZ &amp;<br />GAGNEZ</strong><span>Tentez de gagner un produit découverte et d’autres surprises.</span></div>}
              <p className={styles.business} data-testid="demo-business">
                <span
                  className={styles.businessMark}
                  data-testid="demo-business-mark"
                  aria-hidden="true"
                >
                  {isFlorist ? "af" : isTravel ? "ae" : isRetail ? "pb" : isBeauty ? (homepage ? "li" : "ab") : homepage ? "lc" : "lb"}
                </span>
                <span>
                  {businessName}
                  <small>
                    {isFlorist ? "Fleuriste" : isTravel ? "Agence de voyages" : isRetail ? "Boutique & cadeaux" : isBeauty ? "Institut de beauté" : "Café · restaurant"}
                  </small>
                </span>
              </p>
              <span className={styles.businessRule} aria-hidden="true" />
              <div className={styles.stageContent}>
                {hasPanel && (homepageJourney ? (
                  <section className={`${styles.homeResult} ${step === "mail" ? styles.homeResultMail : ""}`} data-step={step} aria-labelledby={`${id}-panel-title`}>
                    {step === "form" ? <>
                      <h3 id={`${id}-panel-title`} ref={panelHeading} tabIndex={-1}>Bravo !<span>{homepageReward}</span></h3>
                      <p>À retirer lors de votre prochaine visite.</p>
                      <button type="button" className={styles.homeResultPrimary} onClick={complete}>Recevoir mon gain</button>
                      <button type="button" className={styles.homeResultReplay} onClick={resetDemo}>Rejouer</button>
                    </> : <>
                      <p>L’e-mail que reçoit votre client</p>
                      <h3 id={`${id}-panel-title`} ref={panelHeading} tabIndex={-1}>{homepageReward}</h3>
                      <svg className={styles.homeResultQr} viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" role="img" aria-label="Repère du QR code individuel"><path d="M8 30V14a6 6 0 0 1 6-6h16M70 8h16a6 6 0 0 1 6 6v16M92 70v16a6 6 0 0 1-6 6H70M30 92H14a6 6 0 0 1-6-6V70"/><path stroke="#6c00f6" d="M22 50h56"/></svg>
                      <p>Il présente son QR code au comptoir. Vous validez avec votre PIN.</p>
                      <PrimaryButton href={`${APP_URL}/inscription`} trackingName="start_trial" trackingLocation="demo_email" className={styles.homeResultPrimary}>Créer mon jeu</PrimaryButton>
                      <button type="button" className={styles.homeResultReplay} onClick={resetDemo}>Rejouer</button>
                    </>}
                  </section>
                ) : (
                  <section
                    className={styles.panel}
                    data-step={step}
                    aria-labelledby={`${id}-panel-title`}
                  >
                    <div className={styles.panelIcon} aria-hidden="true">
                      {step === "action" ? (
                        <MessageSquare />
                      ) : step === "form" ? (
                        <Gift />
                      ) : step === "done" ? (
                        <Check />
                      ) : (
                        <Mail />
                      )}
                    </div>
                    <h3
                      id={`${id}-panel-title`}
                      ref={panelHeading}
                      tabIndex={-1}
                    >
                      {step === "form" ? (
                        <>
                          Félicitations ! Vous avez remporté
                          <span className={styles.prizeLabel}>
                            « {rewardLabel} »
                          </span>
                        </>
                      ) : (
                        panelTitles[step]
                      )}
                    </h3>
                    {step === "action" ? (
                      <>
                        <p>Publier un avis reste facultatif et indépendant du jeu.</p>
                        <div className={styles.participationActions}>
                        <button type="button" className={styles.reviewButton} disabled>ÉCRIRE UN AVIS</button>
                        <button
                          type="button"
                          onClick={startSpin}
                          className={styles.primary}
                        >
                          JOUER
                        </button>
                        </div>
                      </>
                    ) : step === "mail" ? (
                      <>
                        <DemoMailPreview
                          businessName={businessName}
                          rewardLabel={rewardLabel}
                          beauty={isBeauty}
                          travel={isTravel}
                          onBack={() => setStep("done")}
                        />
                        {homepage && <PrimaryButton href={`${APP_URL}/inscription`} trackingName="start_trial" trackingLocation="demo_email" className={styles.homeMailCta}>Créer mon jeu</PrimaryButton>}
                      </>
                    ) : step === "form" ? (
                      <>
                        <div className={styles.fields}>
                          <label>
                            <span className={styles.srOnly}>Prénom</span>
                            <input
                              value="Camille"
                              readOnly
                              placeholder="Prénom"
                              aria-label="Prénom de démonstration"
                              autoComplete="off"
                            />
                          </label>
                          <label>
                            <span className={styles.srOnly}>E-mail</span>
                            <input
                              value="camille@domaine.com"
                              readOnly
                              placeholder="E-mail"
                              aria-label="E-mail de démonstration"
                              type="email"
                              autoComplete="off"
                            />
                          </label>
                        </div>
                        <button
                          type="button"
                          onClick={complete}
                          className={`${styles.primary} ${styles.receive}`}
                        >
                          Recevoir mon gain
                        </button>
                      </>
                    ) : (
                      <>
                        <div className={styles.reward}>
                          <Gift size={20} aria-hidden="true" />
                          <span>{rewardLabel}</span>
                        </div>
                        <p>
                          {isTravel ? "Exemple de parcours : aucun lot n’est attribué et aucun e-mail n’est envoyé." : "Vous allez recevoir votre gain par e-mail (vérifiez vos spams)."}
                        </p>
                        <DemoRedemption beauty={isBeauty} travel={isTravel} />
                        <button
                          type="button"
                          onClick={() => setStep("mail")}
                          className={styles.secondary}
                        >
                          Voir l’e-mail{" "}
                          <ArrowRight size={16} aria-hidden="true" />
                        </button>
                      </>
                    )}
                  </section>
                ))}
                <div
                  className={styles.game}
                  data-testid="demo-game-content"
                  data-hidden={hasPanel && !isTravel}
                  inert={hasPanel}
                  aria-hidden={hasPanel || undefined}
                >
                  {isTravel ? (
                    <div className={styles.travelPreview} data-testid="demo-travel-preview" data-model={selectedTravelModel.id} data-format={travelFormat}>
                      {isScratchGame ? (
                        <>
                          <Image
                            src={selectedTravelModel.scratchPreview}
                            alt={`Écran du ticket de voyage ${selectedTravelModel.name}, avec le texte « Jouez et gagnez » et un ticket à gratter.`}
                            fill
                            sizes="(max-width: 600px) 100vw, 390px"
                            className={styles.travelPreviewImage}
                          />
                          {step === "intro" ? (
                            <button
                              ref={playButton}
                              type="button"
                              onClick={beginDemo}
                              className={styles.travelScratchHotspot}
                              aria-label="Jouer"
                              data-testid="demo-travel-play"
                            />
                          ) : null}
                          {step === "scratching" ? (
                            <DemoScratchCard
                              travelTheme={travelTheme}
                              embedded
                              onReveal={() => setStep("form")}
                            />
                          ) : null}
                        </>
                      ) : (
                        <>
                          <Image
                            src={selectedTravelModel.wheelScene.base}
                            alt={`Écran de jeu de voyage ${selectedTravelModel.name}, avec une roue de cadeaux.`}
                            fill
                            sizes="(max-width: 600px) 100vw, 390px"
                            className={styles.travelPreviewImage}
                          />
                          <div
                            className={styles.travelRotorPosition}
                            data-testid="demo-wheel-rotor"
                            style={{ transform: `rotate(${rotation}deg)`, transitionDuration: step === "spinning" ? "4300ms" : "0ms" }}
                          >
                            <Image
                              src={selectedTravelModel.wheelScene.rotor}
                              alt=""
                              fill
                              unoptimized
                              aria-hidden="true"
                              data-testid="demo-wheel"
                              className={styles.travelVectorLayer}
                            />
                          </div>
                          <Image
                            src={selectedTravelModel.wheelScene.rim}
                            width={640}
                            height={640}
                            alt=""
                            unoptimized
                            aria-hidden="true"
                            className={styles.travelRimLayer}
                          />
                          <Image
                            src={selectedTravelModel.wheelScene.pointer}
                            width={64}
                            height={96}
                            alt=""
                            unoptimized
                            aria-hidden="true"
                            className={styles.travelPointerLayer}
                          />
                          {step === "intro" ? (
                            <>
                              <button
                                type="button"
                                onClick={beginDemo}
                                className={styles.travelCenterButton}
                                aria-label="Jouer à la roue"
                              />
                              <button
                                ref={playButton}
                                type="button"
                                onClick={beginDemo}
                                className={styles.travelCtaHotspot}
                                aria-label="Jouer"
                                data-testid="demo-travel-play"
                              />
                            </>
                          ) : null}
                        </>
                      )}
                    </div>
                  ) : (
                    <>
                      <p className={styles.gameTitle}>
                        {isFlorist ? <>JOUEZ &amp;<br />GAGNEZ</> : isScratchGame ? <>Une surprise<br />vous attend.</> : isBeauty ? <>Prenez soin<br />de vous.</> : <>Jouez<br />et gagnez.</>}
                      </p>
                      <p className={styles.gameHint}>
                        {isFlorist ? "Tentez de gagner un bouquet et bien d’autres surprises fleuries." : isScratchGame ? "Découvrez votre cadeau." : "Un tour de roue, une surprise à découvrir."}
                      </p>
                      {isScratchGame ? step === "scratching" || (homepageJourney && isRetail && step === "intro") ? <DemoScratchCard homepageTicket={homepageJourney && isRetail} revealButtonRef={homepageJourney && isRetail ? playButton : undefined} onStart={homepageJourney && isRetail && step === "intro" ? beginDemo : undefined} onReveal={() => setStep("form")} /> : <div className={styles.scratchGame}>
                        <button ref={playButton} type="button" onClick={beginDemo} className={styles.scratchStart} aria-label="Jouer"><Gift size={54} strokeWidth={1.2} aria-hidden="true" /><span>{homepage && isRetail ? "Grattez ici" : "Jouer"}</span></button>
                      </div> : <div className={styles.wheel}>
                        <div className={styles.wheelFrame} aria-hidden="true" />
                        <div className={styles.rotorClip}>
                        <div
                          key={gameInstance}
                          className={styles.rotor}
                          data-testid="demo-wheel"
                          style={{
                            transform: `rotate(${rotation}deg)`,
                            transitionDuration:
                              step === "spinning" ? "1650ms" : "0ms",
                          }}
                        >
                          <svg viewBox="0 0 300 300" aria-hidden="true">
                            <defs>
                              <linearGradient id={`${id}-light`} x1="0" y1="0" x2="1" y2="1">
                                <stop stopColor={isFlorist ? "#f6f7f1" : homepage && isBeauty ? "#fbf7f0" : homepage && !isRetail && !isTravel ? "#fff0dc" : isBeauty ? "#fff9f5" : "#fffdf5"} />
                                <stop offset="1" stopColor={isFlorist ? "#f6f7f1" : homepage && isBeauty ? "#ece2d2" : homepage && !isRetail && !isTravel ? "#edc69c" : isBeauty ? "#f2d6dc" : homepage && !isRetail ? "#e8def5" : "#e7d0a9"} />
                              </linearGradient>
                              <linearGradient id={`${id}-dark`} x1="0" y1="0" x2="1" y2="1">
                                <stop stopColor={wheelDarkStart} />
                                <stop offset="1" stopColor={wheelDarkEnd} />
                              </linearGradient>
                            </defs>
                            {segments.map((segment, index) => (
                              <g key={index}>
                                <path
                                  d={`M150,150 L${wheelPoint(index * segmentDegrees)} A146,146 0 0 1 ${wheelPoint((index + 1) * segmentDegrees)} Z`}
                                  fill={`url(#${id}-${segment.dark ? "dark" : "light"})`}
                                  stroke={homepage && isBeauty ? "#fffaf3" : homepage && !isRetail && !isTravel ? "#fff1df" : "#fff9ef"}
                                  strokeWidth="1.5"
                                />
                                <text
                                  x="150"
                                  y="51"
                                  textAnchor="middle"
                                  dominantBaseline="middle"
                                  transform={`rotate(${index * segmentDegrees + winningSegmentCenterDegrees} 150 150)`}
                                  fill={isFlorist ? "#254238" : homepage && isBeauty ? "#4e3b2d" : segment.dark ? (homepage && !isBeauty && !isRetail && !isTravel ? "#fff7e9" : "#ffffff") : isBeauty ? "#512d3b" : homepage && !isRetail && !isTravel ? "#2d1d19" : "#49351e"}
                                  fontSize={homepage && isRetail ? "10" : "14"}
                                  fontWeight="700"
                                >
                                  {segment.label}
                                </text>
                              </g>
                            ))}
                            <circle
                              cx="150"
                              cy="150"
                              r="147"
                              fill="none"
                              stroke="#ffffff"
                              strokeWidth="6"
                            />
                          </svg>
                        </div>
                        </div>
                        <svg
                          className={styles.pointer}
                          data-testid="demo-pointer"
                          aria-hidden="true"
                          viewBox="0 0 32 42"
                        >
                          <path d={isFlorist ? "M16 3 C7 3 4 9 5 15 C6 22 11 31 16 39 C21 31 26 22 27 15 C28 9 25 3 16 3 Z" : "M5 3 Q2 3 3 7 L13 36 Q16 42 19 36 L29 7 Q30 3 27 3 Z"} fill="currentColor" stroke="#fffaf2" strokeWidth="3" strokeLinejoin="round" />
                        </svg>
                        <button
                          ref={playButton}
                          type="button"
                          onClick={beginDemo}
                          disabled={step === "spinning"}
                          className={styles.play}
                          data-testid="demo-play"
                          aria-label={step === "spinning" ? "Roue en cours de rotation" : "Jouer"}
                        >
                          {step === "spinning" ? <span className={styles.spinner} aria-hidden="true" /> : "Jouer"}
                        </button>
                      </div>}
                    </>
                  )}
                  {isFlorist && <Link className={styles.floristRules} href="/campaign/reglement">Règlement</Link>}
                  <p className={styles.wheelHint}>
                    {step === "spinning" ? "La roue tourne…" : ""}
                  </p>
                </div>
              </div>
            </div>
          </div>
          {!homepageJourney && <p className={styles.disclaimer} data-testid="demo-disclaimer">
            <ShieldCheck size={16} aria-hidden="true" />
            <span>
              {isTravel ? "Simulation fictive : rien n’est transmis ni enregistré. Aucun lot, e-mail ou contact réel." : "Démo : aucun lot réel, avis publié ou e-mail envoyé."}
            </span>
          </p>}
          {homepageJourney && <p className={styles.srOnly}>Démonstration : aucun lot réel, avis publié ou e-mail envoyé.</p>}
          <p className={styles.srOnly} role="status">
            {step === "spinning"
              ? "La roue tourne…"
              : `Étape ${stage + 1} sur 3 : ${panelTitles[step] ?? stages[stage]}`}
          </p>
          {!homepageJourney && <button type="button" onClick={resetDemo} className={styles.reset}>
            <RotateCcw size={15} aria-hidden="true" />
            Redémarrer la démo
          </button>}
        </div>
        {!homepage && <div className={styles.merchant}>
          <div className={styles.columnLabel}>
            <span>02</span> Côté commerce{" "}
            <span className={styles.example}>Exemple fictif</span>
          </div>
          <div className={styles.resultsHeading}>
            <p className={styles.eyebrow}>Vos résultats, en un regard</p>
            <h3>
              Du passage en boutique
              <br />
              aux prochaines visites.
            </h3>
            <p>
              Repérez les cadeaux à suivre et les lots à ajuster. Scans,
              parties jouées et retraits restent des événements différents.
            </p>
          </div>
          <dl className={styles.kpis}>
            {kpis.map((kpi) => (
              <div key={kpi.label}>
                <dt>{kpi.label}</dt>
                <dd>{kpi.value}</dd>
              </div>
            ))}
          </dl>
          <div className={styles.chart}>
            <div className={styles.chartHeading}>
              <div>
                <h4>Scans et contacts sur 7 jours</h4>
                <p>Courbe de démonstration</p>
              </div>
              <span>7 jours</span>
            </div>
            <div className={styles.legend} aria-hidden="true">
              <span>
                <i />
                Scans
              </span>
              <span>
                <i />
                Contacts
              </span>
            </div>
            <div
              className={styles.bars}
              role="img"
              aria-label="Exemple fictif sur 7 jours : 320 scans et 117 contacts collectés. Chaque paire de barres représente un jour."
            >
              {demoChartData.map((day) => (
                <div key={day.day} className={styles.day}>
                  <div>
                    <span
                      title={`${day.scans} scans`}
                      style={{ height: `${(day.scans / 80) * 100}%` }}
                    />
                    <span
                      title={`${day.leads} contacts`}
                      style={{ height: `${(day.leads / 80) * 100}%` }}
                    />
                  </div>
                  <span>{day.day}</span>
                </div>
              ))}
            </div>
          </div>
          <p className={styles.resultsNote}>
            Données illustratives, pas une promesse de résultats. La conversion
            correspond aux participations divisées par les scans.
          </p>
        </div>}
      </div>
    </div>
  );
}
