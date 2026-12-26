"use client";

import { useEffect, useRef, type PointerEvent, type RefObject } from "react";
import { Gift } from "lucide-react";
import styles from "./landing-demo.module.css";

const standardSize = 216;
const travelSize = { width: 330, height: 212 };
const travelInk: Record<TravelTheme, string> = {
  elegant: "#123c2e",
  tropical: "#065360",
  roadtrip: "#06243b",
};
const travelFoil: Record<TravelTheme, [string, string, string]> = {
  elegant: ["#e6c46c", "#c49a43", "#e8c86f"],
  tropical: ["#f0ca78", "#20a8a3", "#f6d78e"],
  roadtrip: ["#f1ba67", "#b94825", "#df8a51"],
};
type TravelTheme = "elegant" | "tropical" | "roadtrip";

export function DemoScratchCard({
  onReveal,
  travelTheme,
  embedded = false,
  homepageTicket = false,
  onStart,
  revealButtonRef,
}: {
  onReveal: () => void;
  travelTheme?: TravelTheme;
  embedded?: boolean;
  homepageTicket?: boolean;
  onStart?: () => void;
  revealButtonRef?: RefObject<HTMLButtonElement | null>;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const internalRevealButton = useRef<HTMLButtonElement>(null);
  const revealButton = revealButtonRef ?? internalRevealButton;
  const activePointer = useRef<number | null>(null);
  const revealed = useRef(false);
  const started = useRef(false);
  const isTravel = Boolean(travelTheme);
  const width = isTravel || homepageTicket ? travelSize.width : standardSize;
  const height = isTravel || homepageTicket ? travelSize.height : standardSize;
  const revealThreshold = isTravel && embedded ? 0.2 : 0.35;

  useEffect(() => {
    if (!embedded && !homepageTicket) revealButton.current?.focus({ preventScroll: true });
    const context = canvas.current?.getContext("2d");
    if (!context) return;

    if (travelTheme) {
      const gradient = context.createLinearGradient(0, 0, width, height);
      const stops = travelFoil[travelTheme];
      gradient.addColorStop(0, stops[0]);
      gradient.addColorStop(.52, stops[1]);
      gradient.addColorStop(1, stops[2]);
      context.fillStyle = gradient;
      context.fillRect(0, 0, width, height);

      context.strokeStyle = "#fff8dd55";
      context.lineWidth = 1.5;
      for (let x = -height; x < width + height; x += 16) {
        context.beginPath();
        context.moveTo(x, 0);
        context.lineTo(x + height, height);
        context.stroke();
      }

      const ink = travelInk[travelTheme];
      const centerX = width / 2;
      const centerY = height * .38;
      context.strokeStyle = ink;
      context.lineWidth = 3;
      context.lineJoin = "round";
      context.lineCap = "round";
      context.beginPath();
      context.moveTo(centerX - 18, centerY - 5);
      context.lineTo(centerX + 15, centerY - 20);
      context.lineTo(centerX + 8, centerY + 2);
      context.lineTo(centerX + 19, centerY + 12);
      context.lineTo(centerX + 14, centerY + 16);
      context.lineTo(centerX + 3, centerY + 8);
      context.lineTo(centerX - 8, centerY + 20);
      context.lineTo(centerX - 12, centerY + 18);
      context.lineTo(centerX - 7, centerY + 3);
      context.lineTo(centerX - 20, centerY - 1);
      context.closePath();
      context.stroke();

      context.fillStyle = ink;
      context.font = "700 16px Arial, sans-serif";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText("GRATTEZ POUR DÉCOUVRIR", centerX, height * .68);
    } else {
      const gradient = context.createLinearGradient(0, 0, width, height);
      gradient.addColorStop(0, "#f1ddb0");
      gradient.addColorStop(.5, "#c8a76a");
      gradient.addColorStop(1, "#eed7a3");
      context.fillStyle = gradient;
      context.fillRect(0, 0, width, height);
      context.strokeStyle = "#ffffff38";
      context.lineWidth = 1;
      for (let x = -height; x < width + height; x += 12) {
        context.beginPath();
        context.moveTo(x, 0);
        context.lineTo(x + height, height);
        context.stroke();
      }
      context.fillStyle = "#493922";
      context.font = homepageTicket ? "700 24px sans-serif" : "600 16px sans-serif";
      context.textAlign = "center";
      context.fillText("Grattez ici", width / 2, height / 2 + 5);
    }
  }, [embedded, height, homepageTicket, revealButton, travelTheme, width]);

  function start() {
    if (started.current) return;
    started.current = true;
    onStart?.();
  }

  function reveal() {
    if (revealed.current) return;
    start();
    revealed.current = true;
    onReveal();
  }

  function erase(event: PointerEvent<HTMLCanvasElement>) {
    if (activePointer.current !== event.pointerId) return;
    const context = event.currentTarget.getContext("2d");
    if (!context) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const scaleX = width / bounds.width;
    const scaleY = height / bounds.height;
    context.globalCompositeOperation = "destination-out";
    context.beginPath();
    context.arc(
      (event.clientX - bounds.left) * scaleX,
      (event.clientY - bounds.top) * scaleY,
      27 * (scaleX + scaleY) / 2,
      0,
      Math.PI * 2,
    );
    context.fill();
    const pixels = context.getImageData(0, 0, width, height).data;
    let cleared = 0;
    let sampled = 0;
    for (let i = 3; i < pixels.length; i += 16) {
      sampled++;
      if (pixels[i] < 128) cleared++;
    }
    if (cleared / sampled > revealThreshold) reveal();
  }

  return <div className={`${styles.scratchGame} ${embedded ? styles.travelScratchOverlay : ""}`}>
    <div className={styles.scratchCard} data-travel-theme={travelTheme}>
      {homepageTicket ? <div className={styles.scratchPrize}><span>Vous gagnez</span><strong>Un produit découverte offert</strong></div> : <Gift size={54} strokeWidth={1.2} aria-hidden="true" />}
      <canvas ref={canvas} width={width} height={height} role={travelTheme ? "img" : undefined}
        aria-label={travelTheme ? "Carte à gratter. Grattez ou utilisez le bouton Révéler le ticket." : undefined}
        aria-hidden={travelTheme ? undefined : true} data-testid="demo-scratch"
        onPointerDown={event => {
          if (event.button !== 0 || activePointer.current !== null) return;
          start();
          activePointer.current = event.pointerId;
          event.currentTarget.setPointerCapture(event.pointerId);
          erase(event);
        }} onPointerMove={erase} onPointerUp={event => { if (activePointer.current === event.pointerId) activePointer.current = null; }}
        onPointerCancel={event => { if (activePointer.current === event.pointerId) activePointer.current = null; }}
        onLostPointerCapture={event => { if (activePointer.current === event.pointerId) activePointer.current = null; }} />
    </div>
    <button
      ref={revealButton}
      type="button"
      className={embedded ? `${styles.srOnly} ${styles.travelScratchReveal}` : styles.secondary}
      aria-label={homepageTicket ? "Révéler sans gratter le ticket" : undefined}
      onClick={reveal}
    >
      {homepageTicket ? "Révéler sans gratter" : "Révéler le ticket"}
    </button>
  </div>;
}
