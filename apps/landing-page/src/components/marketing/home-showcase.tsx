import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Check } from "lucide-react";
import dashboard from "../../../public/images/merchant-dashboard.webp";
import vis10Desktop from "../../../public/images/homepage/da-04-05/vis-10-desktop.webp";
import vis11Desktop from "../../../public/images/homepage/da-04-05/vis-11-desktop.webp";
import vis11Mobile from "../../../public/images/homepage/da-04-05/vis-11-mobile.webp";
import vis12ConsentRecorded from "../../../public/images/homepage/da-04-05/vis-12-consent-recorded.webp";
import vis12ConsentDeclined from "../../../public/images/homepage/da-04-05/vis-12-consent-declined.webp";
import editorAppearance from "../../../public/images/homepage/da-04-05/editor-appearance.webp";
import editorAppearanceMobile from "../../../public/images/homepage/da-04-05/editor-appearance-mobile.webp";
import posterMaisonBotanique from "../../../public/images/homepage/da-04-05/poster-maison-botanique.svg";
import posterAgenceVoyage from "../../../public/images/homepage/da-04-05/poster-agence-voyage.svg";
import posterQrAlone from "../../../public/images/homepage/da-04-05/poster-qr-alone.svg";
import retailScratchPlay from "../../../public/images/homepage/da-04-05/retail-scratch-play.png";
import retailGainConfirmation from "../../../public/images/homepage/da-04-05/retail-gain-confirmation.png";
import retailGainEmail from "../../../public/images/homepage/da-04-05/retail-gain-email.png";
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
  return (
    <section
      id="benefices"
      aria-labelledby="benefits-title"
      className={styles.da04Section}
    >
      <div className={styles.container}>
        <div className={styles.da04Header}>
          <div>
            <p className={styles.eyebrow}>Les bénéfices pour votre commerce</p>
            <h2 id="benefits-title" className={styles.heading}>
              Bien plus qu’un jeu. Un atout pour votre commerce.
            </h2>
          </div>
          <p className={styles.da04Intro}>
            Créez des expériences qui donnent envie de revenir, animent votre
            établissement et renforcent votre relation client.
          </p>
        </div>
        <div className={styles.da04Grid}>
          <article className={styles.da04Feature}>
            <Image
              src={vis10Desktop}
              alt="Un commerçant remet une récompense à une cliente dans un café."
              sizes="(min-width: 1024px) 58vw, (min-width: 768px) 94vw, 100vw"
              className={styles.da04FeatureImage}
            />
            <div className={styles.da04FeatureCopy}>
              <p className={styles.da04CardEyebrow}>01 · Fidélisation</p>
              <h3>Fidélisez vos clients</h3>
              <p>
                Offrez un cadeau à utiliser lors d’une prochaine visite, selon
                les conditions de votre établissement.
              </p>
            </div>
          </article>

          <article className={`${styles.da04Side} ${styles.da04Animation}`}>
            <picture className={styles.da04AnimationMedia}>
              <source media="(max-width: 700px)" srcSet={vis11Mobile.src} />
              <Image
                src={vis11Desktop}
                alt="Une cliente tient un téléphone affichant la roue Okado dans une boutique."
                sizes="(min-width: 1024px) 23vw, (min-width: 768px) 45vw, 45vw"
              />
            </picture>
            <div className={styles.da04SideCopy}>
              <p className={styles.da04CardEyebrow}>02 · Visibilité locale</p>
              <h3>Animez votre commerce et gagnez en visibilité</h3>
              <p>
                Proposez un jeu à vos couleurs, accessible depuis un simple QR
                code. Encouragez vos clients à découvrir votre établissement en
                ligne et à partager leur expérience sur Google.
              </p>
            </div>
            <p className={styles.da04Independence}>
              La publication, le contenu et la note d’un avis ne conditionnent
              ni la participation ni l’obtention d’un gain.
            </p>
          </article>

          <article className={`${styles.da04Side} ${styles.da04Relationship}`}>
            <div
              className={styles.da04ContactArt}
              role="img"
              aria-label="Extraits de la liste de contacts Okado, avec un consentement enregistré et un refus."
            >
              <div className={styles.da04ContactRows} aria-hidden="true">
                <Image
                  src={vis12ConsentRecorded}
                  alt=""
                  sizes="(min-width: 1024px) 20vw, 82vw"
                />
                <Image
                  src={vis12ConsentDeclined}
                  alt=""
                  sizes="(min-width: 1024px) 18vw, 76vw"
                />
              </div>
              <span className={styles.da04ContactSpark} aria-hidden="true">
                ✦
              </span>
            </div>
            <div className={styles.da04SideCopy}>
              <p className={styles.da04CardEyebrow}>03 · Relation client</p>
              <h3>Développez votre relation client</h3>
              <p>
                Gardez le lien avec les clients qui souhaitent recevoir vos
                offres. Le consentement marketing est facultatif et ne
                conditionne ni le jeu ni le gain.
              </p>
            </div>
          </article>
        </div>
      </div>
    </section>
  );
}

export function HowItWorks() {
  return (
    <section
      id="fonctionnement"
      aria-labelledby="how-it-works-title"
      className={styles.da05Section}
    >
      <div className={styles.container}>
        <header className={styles.da05Header}>
          <p className={styles.eyebrow}>Comment ça marche</p>
          <h2 id="how-it-works-title" className={styles.heading}>
            Votre premier jeu en quatre étapes.
          </h2>
          <p className={styles.intro}>
            Créez votre jeu, affichez votre QR code et proposez une nouvelle
            expérience à vos clients.
          </p>
        </header>
        <ol className={styles.da05Grid}>
          <li className={styles.da05Card}>
            <figure className={`${styles.da05Visual} ${styles.da05EditorVisual}`}>
              <div
                className={styles.da05EditorCrops}
                role="img"
                aria-label="Éditeur Okado : choix du modèle et aperçu du jeu sur smartphone."
              >
                <div className={styles.da05EditorSettingsCrop}>
                  <Image
                    src={editorAppearance}
                    alt=""
                    sizes="(min-width: 1024px) 20vw, 40vw"
                  />
                </div>
                <div className={styles.da05EditorPreviewCrop}>
                  <Image
                    src={editorAppearance}
                    alt=""
                    sizes="(min-width: 1024px) 12vw, 28vw"
                  />
                </div>
              </div>
              <picture className={styles.da05EditorMobile}>
                <Image
                  src={editorAppearanceMobile}
                  alt=""
                  sizes="(max-width: 767px) 30vw, 1px"
                />
              </picture>
              <figcaption className={styles.da05Caption}>
                Modèle sélectionné · aperçu sur téléphone
              </figcaption>
            </figure>
            <div className={styles.da05Copy}>
              <span className={styles.da05Number}>01</span>
              <h3>Créez votre jeu</h3>
              <p>
                Choisissez une roue ou un ticket, personnalisez-le et définissez
                vos lots et leurs conditions.
              </p>
            </div>
          </li>

          <li className={styles.da05Card}>
            <figure className={`${styles.da05Visual} ${styles.da05PosterVisual}`}>
              <div className={styles.da05PosterComposition}>
                <div className={`${styles.da05PosterSheet} ${styles.da05PosterA4}`}>
                  <Image
                    src={posterMaisonBotanique}
                    alt="Affiche Maison Botanique."
                    sizes="(min-width: 1024px) 10vw, 23vw"
                  />
                  <span>A4</span>
                </div>
                <div className={`${styles.da05PosterSheet} ${styles.da05PosterA5}`}>
                  <Image
                    src={posterAgenceVoyage}
                    alt="Affiche Agence Voyage."
                    sizes="(min-width: 1024px) 9vw, 21vw"
                  />
                  <span>A5</span>
                </div>
                <div className={styles.da05QrSolo}>
                  <Image
                    src={posterQrAlone}
                    alt=""
                    sizes="64px"
                  />
                  <span>QR seul</span>
                </div>
              </div>
              <figcaption className={styles.da05Caption}>
                Affiches et QR code à télécharger
              </figcaption>
            </figure>
            <div className={styles.da05Copy}>
              <span className={styles.da05Number}>02</span>
              <h3>Affichez votre QR code</h3>
              <p>
                Téléchargez votre affiche ou votre QR code et installez-le dans
                votre établissement.
              </p>
            </div>
          </li>

          <li className={`${styles.da05Card} ${styles.da05CardPhone}`}>
            <figure className={`${styles.da05Visual} ${styles.da05PhoneVisual}`}>
              <Image
                src={retailScratchPlay}
                alt="Ticket à gratter de La petite boutique, prêt à être révélé sur smartphone."
                sizes="(min-width: 1024px) 12vw, (min-width: 768px) 24vw, 36vw"
                className={styles.da05PhoneImage}
              />
              <figcaption className={styles.da05Caption}>
                Le ticket s’ouvre sur téléphone
              </figcaption>
            </figure>
            <div className={styles.da05Copy}>
              <span className={styles.da05Number}>03</span>
              <h3>Vos clients jouent</h3>
              <p>
                Le QR code ouvre le jeu dans le navigateur, sans application à
                installer.
              </p>
            </div>
          </li>

          <li className={`${styles.da05Card} ${styles.da05CardGain}`}>
            <figure className={`${styles.da05Visual} ${styles.da05GainVisual}`}>
              <Image
                src={retailGainConfirmation}
                alt="Confirmation du gain Produit découverte pour La petite boutique, avec le QR de retrait."
                sizes="(min-width: 1024px) 11vw, (min-width: 768px) 22vw, 35vw"
                className={styles.da05GainImage}
              />
              <Image
                src={retailGainEmail}
                alt="E-mail de gain Produit découverte adressé à Camille."
                sizes="(min-width: 1024px) 11vw, (min-width: 768px) 22vw, 35vw"
                className={styles.da05GainImage}
              />
              <figcaption className={styles.da05Caption}>
                Confirmation · e-mail de gain
              </figcaption>
            </figure>
            <div className={styles.da05Copy}>
              <span className={styles.da05Number}>04</span>
              <h3>Donnez-leur envie de revenir</h3>
              <p>
                Proposez un cadeau à retirer sur place selon les conditions de
                votre campagne.
              </p>
              <p className={styles.da05PinNote}>
                Le gagnant présente son QR individuel. Votre équipe vérifie les
                conditions et valide la remise avec son PIN.
              </p>
            </div>
          </li>
        </ol>
        <div className={styles.da05Actions}>
          <PrimaryButton
            href={APP_URL + "/inscription"}
            trackingName="start_trial"
            trackingLocation="how_it_works"
          >
            Créer mon premier jeu
          </PrimaryButton>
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
