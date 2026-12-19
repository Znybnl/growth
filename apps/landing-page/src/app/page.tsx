import Link from "next/link";
import localFont from "next/font/local";
import { DemoExplorer } from "@/components/marketing/demo-explorer";
import { GiftSuggestions } from "@/components/marketing/gift-suggestions";
import { canadaMonthlyPrice, franceMonthlyPrice } from "@/lib/marketing-prices";
import { BreakEven } from "@/components/marketing/break-even";
import {
  CompactTracking,
  HomeHero,
  HowItWorks,
  SectorExamples,
  TrustBar,
  ValueBenefits,
} from "@/components/marketing/home-showcase";
import { TemplateGallery } from "@/components/marketing/template-gallery";
import { PrimaryButton } from "@/components/marketing/primary-button";
import { PageSchema } from "@/components/marketing/structured-data";
import { accountConnectionFaq } from "@/lib/marketing-faqs";
import { APP_URL, pageMetadata, reviewIndependence } from "@/lib/site";
import styles from "@/components/marketing/showcase.module.css";

const manrope = localFont({
  src: "../assets/fonts/manrope-variable-latin.woff2",
  weight: "200 800",
  display: "swap",
  variable: "--font-hero-manrope",
});

export const metadata = pageMetadata("/", "Jeux par QR code pour commerces : roue et ticket à gratter | Okado",
  "Donnez à vos clients une raison de revenir avec une roue ou un ticket à gratter par QR code. Jeux personnalisables, lots et retraits suivis. Essai de 30 jours.");

const faqs = [
  { question: "Comment mettre en place mon premier jeu\u202F?", answer: "Choisissez une roue ou un ticket à gratter, personnalisez le modèle et ajoutez vos lots. Testez le parcours en prévisualisation, puis publiez et affichez votre QR code. Vous n’avez pas besoin de développer une application." },
  { question: "Combien coûte Okado ?", answer: `En France, Okado Pro coûte ${franceMonthlyPrice} € HT par mois. Au Canada, il coûte ${canadaMonthlyPrice} $ CAD par mois, avec les taxes calculées au moment de la facturation. Dans les deux cas, sans engagement. Les lots et l’impression restent à votre charge.` },
  { question: "Puis-je arrêter après mon essai ?", answer: "L’essai dure 30 jours, sans carte bancaire. Un abonnement est nécessaire pour poursuivre l’exploitation après l’essai. L’offre est sans engagement ; les lots restent à votre charge." },
  accountConnectionFaq,
  { question: "Quels cadeaux puis-je proposer ?", answer: "Une prestation, un complément de soin, un café, un produit découverte ou une remise sur une prochaine visite. La bibliothèque propose des idées ; vous adaptez les lots, leurs stocks et leurs conditions à votre établissement." },
  { question: "Combien vont me coûter les lots ?", answer: "Les lots restent à votre charge. Vous renseignez leur coût estimé, leurs probabilités et leurs stocks. Les suggestions sont modifiables : choisissez des cadeaux compatibles avec votre coût réel et votre capacité à les remettre." },
  { question: "Le joueur a-t-il besoin d’une application ou d’un compte ?", answer: "Non. Le QR code ouvre le jeu dans le navigateur du téléphone. La collecte d’e-mail avant le jeu est optionnelle ; sinon les coordonnées nécessaires sont demandées au gagnant pour lui transmettre son gain." },
  { question: "Comment mes clients récupèrent-ils leur gain ?", answer: "Le gagnant reçoit son gain par e-mail. Dans votre établissement, l’équipe ouvre son QR individuel, vérifie les dates et conditions, puis valide le retrait avec le PIN. Un gain déjà retiré ne peut pas être remis une deuxième fois." },
  { question: "Puis-je utiliser Okado sans demander d’avis Google ?", answer: "Oui. Vous pouvez créer un jeu sans action Google. " + reviewIndependence + " Un clic vers Google ne prouve pas qu’un avis a été publié." },
  { question: "Quelles actions puis-je proposer à mes clients ?", answer: "Vous pouvez proposer des liens vers Google, Instagram, Facebook, Tripadvisor, TikTok, votre site web ou un lien personnalisé. Ces actions restent facultatives pour participer au jeu." },
  { question: "Puis-je relancer un gagnant ?", answer: "Oui, vous pouvez activer une relance automatique par e-mail avant expiration pour les gains éligibles non retirés et choisir le délai. Cette relance de service est distincte de la prospection marketing, soumise à un accord distinct et facultatif." },
  { question: "Comment suivre mes lots et mes résultats ?", answer: "Vous configurez les probabilités, stocks et coûts estimés de vos lots et consultez les résultats actualisés à l’ouverture de votre espace marchand. Vous pouvez activer par e-mail une notification à chaque gain et des récapitulatifs quotidiens, hebdomadaires ou mensuels." },
  { question: "Okado convient-il à plusieurs établissements ?", answer: "Oui, Okado permet de gérer plusieurs établissements. Contactez-nous pour connaître la tarification multi-établissements sur demande." },
  { question: "Les campagnes e-mail sont-elles disponibles ?", answer: "La gestion de campagnes e-mail automatiques et à la demande est prévue prochainement. Elle sera distincte des relances de gain déjà disponibles." },
  { question: "Comment sont gérées les données des joueurs ?", answer: "Le consentement marketing est distinct et facultatif. Il ne conditionne ni le jeu ni le gain. Vous définissez l’usage de vos contacts ; la politique de confidentialité et le DPA précisent le périmètre du service." },
];

export default function IndexPage() {
  return <main id="contenu" data-homepage className={`${styles.home} okado-dplus ${manrope.variable}`}>
    <PageSchema path="/" name="Okado — jeux par QR code" faqs={faqs} />
    <HomeHero />
    <section id="demo" aria-label="Démonstration interactive" className={`${styles.demo} ${styles.homeDemoSection}`}>
      <DemoExplorer compact />
      <TrustBar />
    </section>
    <ValueBenefits />
    <HowItWorks />
    <TemplateGallery multisector />
    <CompactTracking />
    <section className={styles.faq} aria-labelledby="features-title">
      <div className={styles.faqInner}>
        <div className={styles.faqHeading}><p className={styles.faqEyebrow}>Fonctionnalités</p><h2 id="features-title" className={styles.faqTitle}>Fidélisez et pilotez vos jeux.</h2></div>
        <div className={styles.faqContent}>
          <p>Proposez des actions facultatives vers Google, Instagram, Facebook, Tripadvisor, TikTok, votre site web ou un lien personnalisé. Elles ne conditionnent pas la participation.</p>
          <p>Configurez les lots, probabilités et stocks, renseignez leurs coûts estimés et consultez les résultats actualisés à l’ouverture du tableau de bord. Activez une relance automatique avant expiration pour les gains éligibles non retirés : elle est distincte de la prospection marketing soumise à opt-in.</p>
          <p>Choisissez vos notifications par e-mail : à chaque gain, récapitulatif quotidien, hebdomadaire ou mensuel.</p>
          <h3>Multi-établissements</h3><p>Gérez plusieurs établissements avec Okado. La tarification multi-établissements est disponible sur demande : <a href="mailto:contact@okado.app">contactez-nous</a>.</p>
          <h3>Prochainement</h3><p>La gestion de campagnes e-mail automatiques et à la demande arrivera prochainement, distinctement des relances de gain.</p>
        </div>
      </div>
    </section>
    <GiftSuggestions />
    <SectorExamples />
    <BreakEven />
    <section id="faq" aria-labelledby="faq-title" className={styles.faq}>
      <div className={styles.faqInner}>
        <div className={styles.faqHeading}>
          <p className={styles.faqEyebrow}>Vos questions</p>
          <h2 id="faq-title" className={styles.faqTitle}>Tout savoir avant de vous lancer.</h2>
          <p className={styles.faqIntro}>Les repères utiles avant de créer votre première animation.</p>
        </div>
        <div className={styles.faqContent}>
          <div className={styles.faqList}>
            {faqs.map(item => (
              <details key={item.question} className={styles.faqItem}>
                <summary className={styles.faqSummary}>
                  <span>{item.question}</span>
                  <span className={styles.faqIcon} aria-hidden="true" />
                </summary>
                <p className={styles.faqAnswer}>{item.answer}</p>
              </details>
            ))}
          </div>
          <p className={styles.faqLegal}>
            <Link href="/confidentialite">Confidentialité</Link>
            <span aria-hidden="true">·</span>
            <Link href="/cgv">CGV et DPA</Link>
            <span aria-hidden="true">·</span>
            <Link href="/guides">Guides pratiques</Link>
          </p>
        </div>
      </div>
    </section>
    <section className={styles.finalCta} aria-labelledby="final-cta-title">
      <span className={styles.finalDecor} data-testid="final-cta-decoration" aria-hidden="true" />
      <div className={styles.finalInner}>
        <div className={styles.finalCopy}>
          <p className={styles.finalEyebrow}>À votre tour</p>
          <h2 id="final-cta-title" className={styles.finalTitle}>Quel jeu allez-vous proposer à vos clients ?</h2>
          <p className={styles.finalDescription}>Choisissez votre modèle, vos récompenses et l’endroit où afficher votre QR code.</p>
        </div>
        <div className={styles.finalActions}>
          <PrimaryButton href={`${APP_URL}/inscription`} trackingName="start_trial" trackingLocation="footer" className={styles.finalPrimary}>Créer mon premier jeu</PrimaryButton>
          <Link href="#demo" className={styles.finalSecondary}>Tester un jeu</Link>
          <p className={styles.finalReassurance}>30 jours gratuits · Sans carte bancaire</p>
        </div>
      </div>
    </section>
  </main>;
}
