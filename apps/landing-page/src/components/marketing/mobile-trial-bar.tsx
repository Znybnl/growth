"use client";

import { useEffect, useState } from "react";
import { APP_URL } from "@/lib/site";
import { PrimaryButton } from "./primary-button";
import styles from "./showcase.module.css";

export function MobileTrialBar() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const update = () => {
      const hero = document.getElementById("hero");
      const exclusions = [document.getElementById("modeles"), document.getElementById("tarifs"), document.querySelector("[data-final-cta]"), document.querySelector("footer")];
      const blocked = exclusions.some(element => {
        if (!element) return false;
        const box = element.getBoundingClientRect();
        return box.top < window.innerHeight && box.bottom > 0;
      });
      setVisible(Boolean(hero && hero.getBoundingClientRect().bottom < 0 && !blocked));
    };
    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => { window.removeEventListener("scroll", update); window.removeEventListener("resize", update); };
  }, []);
  if (!visible) return null;
  return <aside className={styles.mobileTrialBar} aria-label="Essayer Okado"><p>30 jours gratuits<br />sans carte bancaire</p><PrimaryButton href={`${APP_URL}/inscription`} trackingName="start_trial" trackingLocation="mobile_bar">Créer mon jeu</PrimaryButton></aside>;
}
