import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Check } from "lucide-react";
import dashboard from "../../../public/images/merchant-dashboard.webp";
import counter from "../../../public/images/restaurant-a5-counter.webp";
import heroPoster from "../../../public/images/homepage/maison-botanique.svg";
import heroGame from "../../../public/images/game-beauty-pop.webp";
import beautyShop from "../../../public/images/blog/animation-institut-beaute.webp";
import retailShop from "../../../public/images/blog/animation-boutique-vetements.webp";
import cafe from "../../../public/images/restaurant-qr-table.webp";
import { APP_URL } from "@/lib/site";
import { PrimaryButton } from "./primary-button";
import styles from "./showcase.module.css";

export function HomeHero() {
  return (
    <section
      id="hero"
      className={styles.heroDplus}
      aria-labelledby="home-hero-title"
    >
      <div className={styles.heroCopyDplus}>
        <p className={styles.heroEyebrowDplus}>
          Le marketing ludique des commerces de proximité
        </p>
        <h1 id="home-hero-title" className={`${styles.heroTitleDplus} dplus-h1`}>
          <span>Faites jouer vos clients.</span>
          <em>Donnez-leur envie de revenir.</em>
        </h1>
        <p className={styles.heroDescriptionDplus}>
          Créez des roues de la fortune et des tickets à gratter à votre image.
          {" "}Vos clients jouent grâce à un simple QR code, sans application.
        </p>
        <div className={styles.heroActionsDplus}>
          <PrimaryButton
            href={`${APP_URL}/inscription`}
            trackingName="start_trial"
            trackingLocation="hero"
            className="dplus-button dplus-button--primary dplus-hero-cta"
          >
            Créer mon premier jeu
          </PrimaryButton>
          <Link href="#demo" className={styles.heroSecondaryDplus}>
            Tester un jeu <ArrowRight size={16} aria-hidden="true" />
          </Link>
          <p className={styles.heroAssuranceDplus}>
            30 jours gratuits · Sans carte bancaire · Sans engagement
          </p>
        </div>
      </div>
      <figure
        className={styles.heroVisualDplus}
        aria-label="Affiche et jeu de démonstration Maison Botanique"
      >
        <span className={`${styles.heroOrbitDplus} dplus-motif-wheel`} aria-hidden="true" />
        <span className={`${styles.heroSparkleDplus} dplus-motif-surprise`} aria-hidden="true" />
        <Image
          src={heroPoster}
          alt="Affiche de démonstration Maison Botanique avec QR code de prévisualisation non opérationnel."
          sizes="(min-width: 1024px) 290px, 44vw"
          className={styles.heroPosterDplus}
          loading="eager"
        />
        <div className={styles.heroPhoneDplus}>
          <Image
            src={heroGame}
            alt="Jeu Beauty Pop de Maison Botanique : roue de fortune rose et or avec un lot de réduction pour une prochaine visite."
            sizes="(min-width: 1024px) 248px, 40vw"
            className={styles.heroGameDplus}
            fetchPriority="high"
            loading="eager"
          />
        </div>
        <aside
          className={styles.heroRewardDplus}
          aria-label="Exemple de gain confirmé : moins dix pour cent à la prochaine visite"
        >
          <span aria-hidden="true"><Check /></span>
          <span><strong>Gain confirmé</strong><small>−10 % à la prochaine visite</small></span>
        </aside>
        <figcaption className="sr-only">
          Affiche Maison Botanique et aperçu du jeu Beauty Pop. Le gain présenté
          correspond à une réduction visible sur la roue.
        </figcaption>
      </figure>
    </section>
  );
}

export function TrustBar() {
  return (
    <aside className={styles.dplusTrustBar} aria-label="Repères Okado">
      <ul className={styles.dplusTrustList}>
        <li>
          <Check className="dplus-icon" aria-hidden="true" />
          <span>
            <strong>Aucune application</strong>
            <small>à installer côté joueur</small>
          </span>
        </li>
        <li>
          <Check className="dplus-icon" aria-hidden="true" />
          <span>
            <strong>Vos lots, vos règles</strong>
            <small>vous choisissez les conditions</small>
          </span>
        </li>
        <li>
          <Check className="dplus-icon" aria-hidden="true" />
          <span>
            <strong>Un suivi clair</strong>
            <small>participations, gains et retraits</small>
          </span>
        </li>
      </ul>
    </aside>
  );
}

export function ValueBenefits() {
  const benefits = [
    {
      title: "Fidélisez vos clients",
      text: "Offrez un cadeau à utiliser lors d’une prochaine visite, selon les conditions de votre établissement.",
      image: counter,
    },
    {
      title: "Animez votre commerce",
      text: "Proposez une roue ou un ticket à gratter aux couleurs de votre commerce, directement depuis un QR code.",
      image: retailShop,
    },
    {
      title: "Développez votre relation client",
      text: "Gardez le lien avec les clients qui souhaitent recevoir vos offres. Le consentement marketing est facultatif et ne conditionne ni le jeu ni le gain.",
      image: beautyShop,
    },
  ];

  return (
    <section
      id="benefices"
      aria-labelledby="benefits-title"
      className={styles.benefits}
    >
      <div className={styles.container}>
        <div className={styles.benefitHeader}>
          <div>
            <p className={styles.eyebrow}>Les bénéfices pour votre commerce</p>
            <h2 id="benefits-title" className={styles.heading}>
              Bien plus qu’un jeu. Un atout pour votre commerce.
            </h2>
          </div>
          <p className={styles.intro}>
            Faites découvrir votre offre, choisissez les récompenses qui vous
            conviennent et gardez une lecture claire de votre opération.
          </p>
        </div>
        <ol className={styles.benefitGrid}>
          {benefits.map((benefit) => (
            <li className={styles.benefitCard} key={benefit.title}>
              <Image src={benefit.image} alt="" sizes="(min-width: 768px) 33vw, 94vw" />
              <h3>{benefit.title}</h3>
              <p>{benefit.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export function HowItWorks() {
  const steps = [
    {
      title: "Créez votre jeu",
      text: "Choisissez une roue ou un ticket, personnalisez-le et définissez vos lots et leurs conditions.",
    },
    {
      title: "Affichez votre QR code",
      text: "Téléchargez une affiche A4 ou A5, ou utilisez le QR code seul dans votre établissement.",
    },
    {
      title: "Vos clients jouent",
      text: "Le QR code ouvre le jeu dans le navigateur, sans application à installer.",
    },
    {
      title: "Donnez-leur envie de revenir",
      text: "Proposez un cadeau à retirer sur place selon les conditions de votre campagne.",
    },
  ];

  return (
    <section
      id="fonctionnement"
      aria-labelledby="how-it-works-title"
      className={styles.section + " " + styles.container}
    >
      <div className={styles.howGrid}>
        <figure className={styles.howImage}>
          <Image
            src={counter}
            alt="Affiche avec QR code sur le comptoir d’un restaurant"
            sizes="(min-width: 768px) 500px, 100vw"
          />
          <figcaption>
            Mise en situation illustrative, sans établissement client représenté.
          </figcaption>
        </figure>
        <div>
          <p className={styles.eyebrow}>Comment ça marche</p>
          <h2 id="how-it-works-title" className={styles.heading}>
            Votre premier jeu en quatre étapes.
          </h2>
          <p className={styles.intro}>
            De la création du jeu à la remise d’un gain, le parcours reste
            simple à suivre pour votre équipe et vos clients.
          </p>
          <ol className={styles.howSteps}>
            {steps.map((step, index) => (
              <li key={step.title}>
                <span className={styles.howStepNumber}>0{index + 1}</span>
                <div>
                  <h3>{step.title}</h3>
                  <p>{step.text}</p>
                </div>
              </li>
            ))}
          </ol>
          <p className={styles.note}>Le gagnant présente son QR individuel. Votre équipe vérifie les conditions et valide la remise avec son PIN.</p>
          <div className="mt-5">
            <PrimaryButton href={APP_URL + "/inscription"} trackingName="start_trial" trackingLocation="how_it_works">Créer mon premier jeu</PrimaryButton>
          </div>
          <Link href="/affiches-qr-code" className={styles.link}>
            Découvrir les affiches et QR{" "}
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}

export function SectorExamples() {
  const sectors = [
    {
      title: "Beauté & bien-être",
      text: "Un masque avec un soin, une French avec une pose : des attentions liées à vos prestations.",
      href: "/instituts-beaute",
      action: "Explorer la beauté",
      image: beautyShop,
      variant: "beauty",
    },
    {
      title: "Restaurants & cafés",
      text: "Un dessert, un café ou un avantage à savourer lors d’une prochaine visite.",
      href: "/restaurants",
      action: "Explorer la restauration",
      image: cafe,
      variant: "restaurant",
    },
    {
      title: "Boutiques & commerces",
      text: "Un produit découverte ou un petit cadeau pour accompagner un prochain achat.",
      href: "#demo-retail",
      action: "Essayer le ticket boutique",
      image: retailShop,
      variant: "retail",
    },
  ];

  return (
    <section
      id="cas-usage"
      aria-labelledby="sectors-title"
      className={styles.section + " " + styles.container}
    >
      <p className={styles.eyebrow}>Pour les commerces locaux</p>
      <h2 id="sectors-title" className={styles.heading + " mt-4"}>
        Pensé pour votre activité.
      </h2>
      <p className={styles.intro}>
        Des animations et des récompenses à adapter à chaque établissement.
      </p>
      <div className={styles.sectorGrid}>
        {sectors.map((sector) => (
          <article key={sector.title} className={styles.sectorCard}>
            <div className={styles.sectorArt}>
              <Image
                src={sector.image}
                alt=""
                sizes="(min-width: 768px) 33vw, 94vw"
              />
            </div>
            <div className={styles.sectorCopy}>
              <h3>{sector.title}</h3>
              <p>{sector.text}</p>
              <PrimaryButton
                href={sector.href}
                trackingName="explore_sector"
                trackingLocation="sectors"
                appearance="text"
                trackingVariant={sector.variant}
              >
                {sector.action}
              </PrimaryButton>
            </div>
          </article>
        ))}
      </div>
      <p className={styles.note + " mt-5"}>
        Illustrations de commerces. Les établissements représentés ne sont pas présentés comme des clients Okado.
      </p>
    </section>
  );
}

export function CompactTracking() {
  return (
    <section
      id="suivi"
      aria-labelledby="tracking-title"
      className={styles.section + " " + styles.tracking}
    >
      <div className={styles.container + " " + styles.trackingGrid}>
        <div>
          <p className={styles.eyebrow}>Votre espace marchand</p>
          <h2 id="tracking-title" className={styles.heading + " mt-4"}>
            Toute votre opération, sous contrôle.
          </h2>
          <p className={styles.intro}>
            Retrouvez vos jeux et leurs participations. Consultez les gains
            attribués et les retraits validés, puis ajustez vos lots pour les
            prochaines parties.
          </p>
          <Link href="/comment-ca-marche" className={styles.link}>
            Découvrir le suivi des gains{" "}
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
        <figure className={styles.dashboardFigure}>
          <a
            href={dashboard.src}
            target="_blank"
            rel="noreferrer"
            aria-label="Agrandir la capture du tableau de bord marchand"
          >
            <Image
              src={dashboard}
              alt="Tableau de bord Okado : indicateurs et tableau de trois jeux avec scans, participations et conversion"
              sizes="(min-width: 768px) 680px, 100vw"
            />
          </a>
          <figcaption>
            Vraie interface Okado · données fictives ·{" "}
            <a href={dashboard.src} target="_blank" rel="noreferrer">
              Agrandir la capture
            </a>
          </figcaption>
        </figure>
      </div>
      <dl className={styles.container + " " + styles.trackingLabels}>
        <div>
          <dt>Participations</dt>
          <dd>Les parties effectivement commencées.</dd>
        </div>
        <div>
          <dt>Gains attribués</dt>
          <dd>Les cadeaux remportés par vos clients.</dd>
        </div>
        <div>
          <dt>Lots récupérés</dt>
          <dd>Les retraits validés par votre équipe.</dd>
        </div>
      </dl>
      <ul className={styles.container + " " + styles.merchantBento}>
        {[
          ["Éditeur et personnalisation", "Créez une roue ou un ticket aux couleurs de votre commerce."],
          ["Récompenses", "Définissez les coûts estimés, les probabilités et les stocks."],
          ["Affiches et QR codes", "Téléchargez les supports A4 et A5 ou le QR seul."],
          ["Suivi des gains", "Retrouvez les gains attribués et les retraits validés."],
          ["Contacts et consentements", "Consultez les contacts collectés selon vos réglages. Le consentement marketing reste facultatif."],
        ].map(([title, description]) => <li key={title}><h3>{title}</h3><p>{description}</p></li>)}
      </ul>
      <p className={styles.container + " " + styles.note + " mt-7"}>
        Un retrait confirme l’utilisation d’un gain. Il ne prouve pas, à lui
        seul, une vente supplémentaire.{" "}
        <Link
          href="/aide/notifications-et-relances"
          className="underline underline-offset-4"
        >
          En savoir plus sur les notifications.
        </Link>
      </p>
    </section>
  );
}
