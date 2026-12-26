import Image from "next/image";
import Link from "next/link";
import { CompactTracking } from "./home-showcase";
import styles from "./merchant-overview.module.css";

export function MerchantOverview() {
  return <section id="suivi" className={styles.section} aria-labelledby="merchant-overview-title">
    <div className={styles.inner}>
      <header data-scroll-reveal className={styles.header}><h2 id="merchant-overview-title">Toute votre opération, sous contrôle.</h2><div><p>Participations, gains, retraits, contacts : votre espace marchand réunit tout, du premier scan au cadeau remis.</p><Link href="/guides/mesurer-jeu-qr-code">Découvrir le suivi des gains →</Link></div></header>
      <div className={styles.grid}>
        <article data-scroll-reveal className={styles.dashboard}>
          <div className={styles.dashboardUi} data-testid="homepage-dashboard-illustration" role="img" aria-label="Exemple d’espace marchand : participations, gains attribués, retraits validés et derniers gains.">
            <div className={styles.side}><Image src="/images/homepage/refonte-demo/okado-horizontal-inverse.svg" alt="" width={80} height={27} /><span>Vue d’ensemble</span><span>Jeux</span><span>Gains</span><span>Contacts</span><span>Affiches</span></div>
            <div className={styles.dashboardBody}><div className={styles.uiHeader}><b>Roue du comptoir</b><small>Données d’exemple</small></div>
              <div className={styles.metrics}><span>Participations<strong>248</strong></span><span>Gains<strong>61</strong></span><span>Retraits<strong>37</strong></span></div>
              <svg viewBox="0 0 560 150" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="merchant-chart-fill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6c00f6" stopOpacity=".22"/><stop offset="1" stopColor="#6c00f6" stopOpacity="0"/></linearGradient></defs><path d="M0 40H560M0 80H560M0 120H560" stroke="#ece6ef" strokeWidth="1"/><path d="M0 118C50 112 70 84 120 86S190 104 240 74 320 30 370 52 450 66 490 34 540 22 560 18V150H0Z" fill="url(#merchant-chart-fill)"/><path d="M0 118C50 112 70 84 120 86S190 104 240 74 320 30 370 52 450 66 490 34 540 22 560 18" fill="none" stroke="#6c00f6" strokeWidth="2.5" vectorEffect="non-scaling-stroke"/></svg>
              <ul className={styles.uiRows}><li><i>C</i><b>Camille</b><span>Café offert</span><em>Retiré</em></li><li><i>H</i><b>Hugo</b><span>Dessert offert</span><em>À retirer</em></li><li><i>I</i><b>Inès</b><span>Cookie offert</span><em>Retiré</em></li></ul>
            </div>
          </div>
          <div className={styles.cardText}><h3>Vos jeux en un regard</h3><p>Les indicateurs s’actualisent à chaque ouverture. Vous ajustez ensuite probabilités, stocks et coûts.</p></div>
        </article>
        <article data-scroll-reveal className={styles.scan}><div className={styles.scanGraphic} aria-hidden="true"><svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M8 28V16a8 8 0 0 1 8-8h12M72 8h12a8 8 0 0 1 8 8v12M92 72v12a8 8 0 0 1-8 8H72M28 92H16a8 8 0 0 1-8-8V72" /></svg><i /><div className={styles.pin}><span>PIN de l’équipe</span><b>••••</b></div></div><div className={styles.cardText}><h3>Un scan, votre PIN, c’est validé</h3><p>Un gain déjà retiré ne peut pas être remis une deuxième fois.</p></div></article>
        <article data-scroll-reveal className={styles.contact}><Image src="/images/homepage/refonte-demo/photos/commercant.webp" alt="" fill sizes="(min-width: 768px) 55vw, 100vw" /><div><h3>Un lien qui dure</h3><p>Retrouvez les contacts de vos joueurs et exportez-les. L’accord pour recevoir vos offres reste facultatif, sans effet sur le jeu ni le gain.</p></div></article>
        <article data-scroll-reveal className={styles.reminder}><div className={styles.mail} aria-hidden="true"><div className={styles.mailFrom}><i>C</i><span>Au Café</span><span>Rappel</span></div><strong>Votre dessert vous attend</strong><span>Plus que 5 jours pour en profiter.</span><b>Voir mon cadeau</b></div><div className={styles.cardText}><h3>Une relance avant l’expiration</h3><p>Activez un rappel par e-mail pour les gains éligibles non retirés.</p></div></article>
      </div>
      <details className={styles.more}><summary>Voir en détail les outils de l’espace marchand</summary><CompactTracking sectionId="suivi-detail" /></details>
    </div>
  </section>;
}
