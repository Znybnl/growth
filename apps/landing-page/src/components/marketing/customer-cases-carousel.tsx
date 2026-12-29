"use client";

import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import styles from "./customer-cases.module.css";

const pixelsPerSecond = 28;
const touchPauseMs = 1800;

export function CustomerCasesCarousel({ children }: { children: ReactNode }) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const touchTimer = useRef<number | undefined>(undefined);
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [touching, setTouching] = useState(false);

  useEffect(() => () => window.clearTimeout(touchTimer.current), []);

  useEffect(() => {
    const viewport = viewportRef.current;
    const cycle = viewport?.querySelector<HTMLElement>("[data-case-cycle]");
    if (!viewport || !cycle || paused || hovered || focused || touching) return;

    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false;
    let frame = 0;
    let previousTime: number | undefined;
    let remainder = 0;
    let cycleWidth = cycle.offsetWidth;

    function tick(time: number) {
      const elapsed = previousTime === undefined ? 0 : Math.min(time - previousTime, 50);
      previousTime = time;
      remainder += elapsed * pixelsPerSecond / 1000;
      const pixels = Math.floor(remainder);
      if (viewport && pixels && cycleWidth) {
        remainder -= pixels;
        viewport.scrollLeft = (viewport.scrollLeft + pixels) % cycleWidth;
      }
      frame = window.requestAnimationFrame(tick);
    }

    function updateAnimation() {
      window.cancelAnimationFrame(frame);
      previousTime = undefined;
      if (visible && !document.hidden && !motion.matches) frame = window.requestAnimationFrame(tick);
    }

    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      updateAnimation();
    });
    const resize = new ResizeObserver(() => { cycleWidth = cycle.offsetWidth; });
    visibility.observe(viewport);
    resize.observe(cycle);
    motion.addEventListener("change", updateAnimation);
    document.addEventListener("visibilitychange", updateAnimation);

    return () => {
      window.cancelAnimationFrame(frame);
      visibility.disconnect();
      resize.disconnect();
      motion.removeEventListener("change", updateAnimation);
      document.removeEventListener("visibilitychange", updateAnimation);
    };
  }, [paused, hovered, focused, touching]);

  function scrollCards(direction: -1 | 1) {
    const viewport = viewportRef.current;
    const cycle = viewport?.querySelector<HTMLElement>("[data-case-cycle]");
    const first = cycle?.firstElementChild;
    const second = first?.nextElementSibling;
    if (!viewport || !cycle || !first || !second) return;

    const step = second.getBoundingClientRect().left - first.getBoundingClientRect().left;
    const offset = viewport.scrollLeft % cycle.offsetWidth;
    const position = offset / step;
    const target = direction === -1
      ? (Math.ceil(position - 0.01) - 1) * step
      : (Math.floor(position + 0.01) + 1) * step;

    viewport.scrollLeft = target < 0 ? offset + cycle.offsetWidth : offset;
    viewport.scrollTo({
      left: target < 0 ? target + cycle.offsetWidth : target,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  }

  return (
    <div
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") setHovered(true);
      }}
      onPointerLeave={(event) => {
        if (event.pointerType === "mouse") setHovered(false);
      }}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setFocused(false);
      }}
    >
      <div className={styles.controls}>
        <button type="button" aria-label="Cas précédents" aria-controls="cas-clients-cartes" onClick={() => scrollCards(-1)}>
          <ChevronLeft size={20} aria-hidden="true" />
        </button>
        <button type="button" aria-label="Cas suivants" aria-controls="cas-clients-cartes" onClick={() => scrollCards(1)}>
          <ChevronRight size={20} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={styles.autoControl}
          aria-label={paused ? "Reprendre le défilement" : "Mettre le défilement en pause"}
          aria-controls="cas-clients-cartes"
          onClick={() => setPaused(!paused)}
        >
          {paused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
        </button>
      </div>
      <div
        id="cas-clients-cartes"
        className={styles.viewport}
        ref={viewportRef}
        onPointerDown={(event) => {
          if (event.pointerType === "mouse") return;
          window.clearTimeout(touchTimer.current);
          setTouching(true);
        }}
        onPointerUp={() => {
          window.clearTimeout(touchTimer.current);
          touchTimer.current = window.setTimeout(() => setTouching(false), touchPauseMs);
        }}
        onPointerCancel={() => {
          window.clearTimeout(touchTimer.current);
          touchTimer.current = window.setTimeout(() => setTouching(false), touchPauseMs);
        }}
      >
        <div className={styles.track}>{children}</div>
      </div>
    </div>
  );
}
