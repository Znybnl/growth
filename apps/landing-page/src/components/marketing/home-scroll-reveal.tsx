"use client";

import { useEffect } from "react";

/** Reprend les entrées au défilement de la maquette, sans masquer le contenu sans JS. */
export function HomeScrollReveal() {
  useEffect(() => {
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (!("IntersectionObserver" in window) || motion.matches || document.documentElement.scrollHeight <= window.innerHeight * 1.5) return;

    const targets = Array.from(document.querySelectorAll<HTMLElement>("main[data-homepage] [data-scroll-reveal]"));
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          (entry.target as HTMLElement).dataset.scrollRevealState = "visible";
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px" });

    targets.forEach(target => {
      if (target.getBoundingClientRect().top > window.innerHeight) {
        target.dataset.scrollRevealState = "pending";
        observer.observe(target);
      }
    });

    function revealForReducedMotion() {
      if (motion.matches) {
        targets.forEach(target => { target.dataset.scrollRevealState = "visible"; });
        observer.disconnect();
      }
    }
    motion.addEventListener("change", revealForReducedMotion);
    return () => {
      observer.disconnect();
      motion.removeEventListener("change", revealForReducedMotion);
      targets.forEach(target => { delete target.dataset.scrollRevealState; });
    };
  }, []);
  return null;
}
