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
      <PrimaryButton href={`${APP_URL}/inscription`} trackingName="start_trial" trackingLocation="google_reviews">Ajouter ma fiche Google</PrimaryButton>
    </div>
    <div className={styles.reviewArtwork} aria-hidden="true">
      <div className={styles.reviewPhone}><Image src="/images/homepage/catalog/inspirations/cafe-orange-espresso-hd.webp" alt="" width={780} height={1631} sizes="(max-width: 767px) 234px, 310px" />
        <div className={styles.reviewPhoneCard}><strong>Votre avis nous intéresse</strong><span>Écrire un avis</span><span>Jouer</span><small>Publier un avis reste facultatif et indépendant du jeu.</small></div>
      </div>
      <div className={styles.reviewLocation}><b>Votre établissement</b><span>Votre fiche Google</span></div>
      <div className={styles.reviewExample}><b>Votre expérience</b><span>☆ ☆ ☆ ☆ ☆</span><small>Racontez votre visite</small></div>
    </div>
  </section>;
}
