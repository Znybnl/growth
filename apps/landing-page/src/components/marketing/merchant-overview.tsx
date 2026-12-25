import Image from "next/image";
import Link from "next/link";
import { CompactTracking } from "./home-showcase";
import styles from "./merchant-overview.module.css";

export function MerchantOverview() {
  return <section id="suivi" className={styles.section} aria-labelledby="merchant-overview-title">
    <div className={styles.inner}>
      <header className={styles.header}><h2 id="merchant-overview-title">Toute votre opération, sous contrôle.</h2><div><p>Participations, gains, retraits, contacts : votre espace marchand réunit les informations utiles, du premier scan au cadeau remis.</p><Link href="/guides/mesurer-jeu-qr-code">Découvrir le suivi des gains →</Link></div></header>
      <div className={styles.grid}>
        <article className={styles.dashboard}>
          <div className={styles.dashboardUi} aria-label="Exemple de tableau de bord, données fictives">
            <div className={styles.side}><b>✦ Okado</b><span>Vue d’ensemble</span><span>Jeux</span><span>Gains</span><span>Contacts</span></div>
            <div className={styles.dashboardBody}><div className={styles.uiHeader}><b>Roue du comptoir</b><small>Données d’exemple</small></div>
              <div className={styles.metrics}><span>Participations<strong>248</strong></span><span>Gains<strong>61</strong></span><span>Retraits<strong>37</strong></span></div>
              <svg viewBox="0 0 480 100" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="merchant-chart-fill" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#9b50f8" stopOpacity=".3"/><stop offset="1" stopColor="#9b50f8" stopOpacity="0"/></linearGradient></defs><path d="M0 80 C45 78 55 42 100 52 S170 76 215 54 S280 42 320 46 S390 18 420 24 S455 18 480 12 L480 100 L0 100Z" fill="url(#merchant-chart-fill)"/><path d="M0 80 C45 78 55 42 100 52 S170 76 215 54 S280 42 320 46 S390 18 420 24 S455 18 480 12" fill="none" stroke="#7a1dff" strokeWidth="3"/></svg>
              <div className={styles.uiRows}><span>Camille <b>Café offert</b><em>Retiré</em></span><span>Hugo <b>Dessert offert</b><em>À retirer</em></span><span>Inès <b>Cookie offert</b><em>Retiré</em></span></div>
            </div>
          </div>
          <h3>Vos jeux en un regard</h3><p>Les indicateurs s’actualisent à l’ouverture. Vous ajustez ensuite probabilités, stocks et coûts.</p>
        </article>
        <article className={styles.scan}><div className={styles.scanGraphic} aria-hidden="true"><span>⌜</span><span>⌝</span><i /><span>⌞</span><span>⌟</span><b>PIN de l’équipe　••••</b></div><h3>Un scan, votre PIN, c’est validé</h3><p>Un gain déjà retiré ne peut pas être remis une deuxième fois.</p></article>
        <article className={styles.contact}><Image src="/images/homepage/da-04-05/benefit-relationship-v3.webp" alt="" fill sizes="(min-width: 768px) 55vw, 100vw" /><div><h3>Un lien qui dure</h3><p>Retrouvez les contacts de vos joueurs et exportez-les. L’accord pour recevoir vos offres reste facultatif, sans effet sur le jeu ni le gain.</p></div></article>
        <article className={styles.reminder}><div className={styles.mail}><small>●　Au Café <span>Rappel</span></small><strong>Votre dessert vous attend</strong><p>Plus que 5 jours pour en profiter.</p><b>Voir mon cadeau</b></div><h3>Une relance avant l’expiration</h3><p>Activez un rappel par e-mail pour les gains éligibles non retirés.</p></article>
      </div>
      <details className={styles.more}><summary>Voir en détail les outils de l’espace marchand</summary><CompactTracking sectionId="suivi-detail" /></details>
    </div>
  </section>;
}
