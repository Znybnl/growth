import Image from "next/image";
import { APP_URL, reviewIndependence } from "@/lib/site";
import { PrimaryButton } from "./primary-button";
import styles from "./showcase.module.css";

export function GoogleReviewPanel() {
  return <section id="avis-google" className={styles.reviewPanel} aria-labelledby="review-panel-title">
    <div className={styles.reviewCopy}>
      <h2 id="review-panel-title">Invitez vos clients à partager leur avis Google.</h2>
      <p>Un lien direct vers votre fiche aide vos clients à retrouver votre établissement et à partager librement leur expérience.</p>
      <ul><li><strong>Un lien direct vers votre fiche</strong><span>Votre client n’a pas à vous chercher sur Google.</span></li><li><strong>Aucun compte à connecter</strong><span>Ajoutez le lien de votre fiche dans Okado.</span></li><li><strong>Des avis libres</strong><span>{reviewIndependence}</span></li></ul>
      <PrimaryButton href={`${APP_URL}/inscription`} trackingName="start_trial" trackingLocation="google_reviews">Créer mon premier jeu</PrimaryButton>
    </div>
    <div className={styles.reviewArtwork} aria-hidden="true"><Image src="/images/homepage/creative-editorial/local-visibility-editorial.svg" alt="" width={820} height={600} sizes="(min-width: 768px) 45vw, 90vw" /></div>
  </section>;
}
