import Link from "next/link";
import Image, { getImageProps } from "next/image";
import { ArrowRight, Check, CreditCard, Gift, Handshake, LockKeyhole, MapPin, Minus, QrCode, ScanLine } from "lucide-react";
import merchantEditor from "../../../public/images/homepage/da-08-09/merchant/editor-appearance.webp";
import merchantEditorMobile from "../../../public/images/homepage/da-08-09/merchant/editor-appearance-mobile.webp";
import merchantContactList from "../../../public/images/homepage/da-08-09/merchant/contacts-list.webp";
import merchantContactListMobile from "../../../public/images/homepage/da-08-09/merchant/contacts-list-mobile.webp";
import maisonSepiaPoster from "../../../public/images/homepage/hero/maison-sepia-poster-elegance.webp";
import maisonSepiaGame from "../../../public/images/homepage/hero/maison-sepia-signature-glossy.webp";
import merchantGainsResults from "../../../public/images/homepage/creative-editorial/merchant-redemption-confirmed.png";
import merchantGainsResultsMobile from "../../../public/images/homepage/creative-editorial/merchant-redemption-confirmed-mobile.png";
import vis10Desktop from "../../../public/images/homepage/da-04-05/vis-10-desktop.webp";
import vis11Desktop from "../../../public/images/homepage/da-04-05/vis-11-desktop.webp";
import vis11Mobile from "../../../public/images/homepage/da-04-05/vis-11-mobile-optimized.webp";
import step01CreateGame from "../../../public/images/homepage/how-it-works/step-01-create-game.webp";
import step02DisplayQr from "../../../public/images/homepage/how-it-works/step-02-display-qr.webp";
import step03CustomerPlays from "../../../public/images/homepage/how-it-works/step-03-customer-plays.webp";
import step04PrizeEmail from "../../../public/images/homepage/how-it-works/step-04-prize-email.webp";
import heroEditorialPhoto from "../../../public/images/homepage/hero/hero-creative-editorial.webp";
import heroEditorialPhotoMobile from "../../../public/images/homepage/hero/hero-creative-editorial-mobile-768.webp";
import beautySectorDesktop from "../../../public/images/homepage/da-10-11/sectors/vis-34-beauty-desktop.webp";
import beautySectorMobile from "../../../public/images/homepage/da-10-11/sectors/vis-34-beauty-mobile.webp";
import restaurantSectorDesktop from "../../../public/images/homepage/da-10-11/sectors/vis-33-restaurant-desktop.webp";
import restaurantSectorMobile from "../../../public/images/homepage/da-10-11/sectors/vis-33-restaurant-mobile.webp";
import retailSectorDesktop from "../../../public/images/homepage/da-10-11/sectors/vis-35-retail-desktop.webp";
import retailSectorMobile from "../../../public/images/homepage/da-10-11/sectors/vis-35-retail-mobile.webp";
import { APP_URL } from "@/lib/site";
import { PrimaryButton } from "./primary-button";
import styles from "./showcase.module.css";

const vis11MobileImageProps = getImageProps({ src: vis11Mobile, alt: "", sizes: "calc(100vw - 40px)", quality: 82 }).props;
const beautySectorMobileImageProps = getImageProps({ src: beautySectorMobile, alt: "", sizes: "35vw", quality: 82 }).props;
const restaurantSectorMobileImageProps = getImageProps({ src: restaurantSectorMobile, alt: "", sizes: "35vw", quality: 82 }).props;
const retailSectorMobileImageProps = getImageProps({ src: retailSectorMobile, alt: "", sizes: "35vw", quality: 82 }).props;

export function HomeHero() {
  return (
    <section
      id="hero"
      className={styles.heroDplus}
      aria-labelledby="home-hero-title"
    >
      <svg className={styles.heroCornerDplus} viewBox="0 0 300 210" aria-hidden="true">
        <path d="M0 0h210c8 50-7 91-54 111-43 18-88 11-126 43C15 165 7 186 0 210z" fill="#cbb5fa" />
      </svg>
      <div className={styles.heroCopyDplus}>
        <h1 id="home-hero-title" className={styles.heroTitleDplus} aria-label="Faites jouer vos clients. Donnez-leur envie de revenir.">
          <span>Faites jouer</span>{" "}
          <span>vos clients.</span>{" "}
          <span>Donnez-leur</span>{" "}
          <span className={styles.heroTitleHighlightDplus}>envie de revenir.</span>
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
            className={styles.heroPrimaryDplus}
          >
            Créer mon premier jeu
          </PrimaryButton>
          <PrimaryButton
            href="#fonctionnement"
            trackingName="explore_product"
            trackingLocation="hero"
            appearance="secondary"
            className={styles.heroSecondaryDplus}
          >
            Voir comment ça marche
          </PrimaryButton>
        </div>
        <ul className={styles.heroAssuranceDplus} aria-label="Conditions de l’essai Okado">
          <li><Gift aria-hidden="true" /><span>30 jours gratuits</span></li>
          <li><CreditCard aria-hidden="true" /><span>Sans carte bancaire</span></li>
          <li><Handshake aria-hidden="true" /><span>Sans engagement</span></li>
        </ul>
      </div>
      <figure
        className={styles.heroVisualDplus}
        aria-label="Commerçante souriante consultant son téléphone dans sa boutique"
      >
        <svg className={styles.heroClipDefinitionsDplus} aria-hidden="true" focusable="false">
          <defs>
            <clipPath id="okado-hero-photo-clip" clipPathUnits="objectBoundingBox">
              <path d="M1 0 C.80 .025 .58 .08 .43 .14 C.24 .22 .11 .31 .08 .43 C.04 .58 .12 .70 .19 .80 C.27 .92 .19 .97 .42 1 C.62 1 .82 .96 1 .93 L1 0 Z" />
            </clipPath>
          </defs>
        </svg>
        <picture className={styles.heroPhotoPictureDplus}>
          <source media="(max-width: 767px)" srcSet={heroEditorialPhotoMobile.src} type="image/webp" />
          <Image
            src={heroEditorialPhoto}
            alt="Commerçante souriante, en tablier prune, qui consulte son téléphone dans une boutique chaleureuse."
            fill
            sizes="(min-width: 1024px) 48vw, 100vw"
            className={styles.heroPhotoDplus}
            fetchPriority="high"
            loading="eager"
            quality={88}
          />
        </picture>
        <svg className={styles.heroPhotoHaloDplus} viewBox="0 0 320 320" aria-hidden="true">
          <ellipse cx="160" cy="160" rx="150" ry="136" transform="rotate(-14 160 160)" fill="#cbb5fa" />
        </svg>
        <svg className={styles.heroScribbleDplus} viewBox="0 0 520 230" aria-hidden="true">
          <path d="M7 208C79 130 187 26 252 22c32-2 17 42-49 90-38 28-86 48-81 62 8 22 107-38 186-60 73-20 126-17 185-34" fill="none" stroke="#dfff65" strokeLinecap="round" strokeLinejoin="round" strokeWidth="13" />
        </svg>
      </figure>
      <svg className={styles.heroWaveDplus} viewBox="0 0 1440 120" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 53c179-38 280 35 463 12 193-24 295-19 459 12 185 35 338 4 518-30v73H0z" fill="#49128c" />
        <path d="M0 81c199-30 332 16 512 5 207-13 341-6 491 13 179 22 293-4 437-22v43H0z" fill="#6c00f6" />
        <path d="M0 101c233-15 394 6 581 0 183-7 332 2 493 11 158 9 250-4 366-13v21H0z" fill="#cbb5fa" />
      </svg>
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
              sizes="(min-width: 1200px) min(58vw, 680px), (min-width: 768px) calc((100vw - 68px) * .526), calc(100vw - 40px)"
              className={styles.da04FeatureImage}
              data-benefit-visual="loyalty"
            />
            <div className={styles.da04FeatureCopy} data-benefit-copy="loyalty">
              <p className={styles.da04CardEyebrow}>01 · Fidélisation</p>
              <h3>Fidélisez vos clients</h3>
              <p>
                Offrez un cadeau à utiliser lors d’une prochaine visite, selon
                les conditions de votre établissement.
              </p>
            </div>
          </article>

          <article className={`${styles.da04Side} ${styles.da04Animation}`}>
            <picture className={styles.da04AnimationMedia} data-benefit-visual="animation">
              <source media="(max-width: 700px)" srcSet={vis11MobileImageProps.srcSet} sizes={vis11MobileImageProps.sizes} />
              <Image
                src={vis11Desktop}
                alt="Une cliente tient un téléphone affichant la roue Okado dans une boutique."
                sizes="(min-width: 1024px) 23vw, (min-width: 768px) 45vw, 45vw"
              />
            </picture>
            <div className={styles.da04SideCopy} data-benefit-copy="animation">
              <p className={styles.da04CardEyebrow}>02 · Visibilité locale</p>
              <h3>Animez votre commerce</h3>
              <p>
                Intégrez une expérience ludique à votre accueil pour rythmer la
                relation avec vos clients.
              </p>
            </div>
            <p className={styles.da04Independence}>
              Les avis restent facultatifs et indépendants du jeu et des gains.
            </p>
          </article>

          <article className={`${styles.da04Side} ${styles.da04Relationship}`}>
            <div
              className={styles.da04ContactArt}
              role="img"
              data-benefit-visual="relationship"
              aria-label="Trois contacts, une enveloppe et un carnet de contacts."
            >
              <div className={styles.da04ContactPeople} aria-hidden="true">
                <span>CL</span><span>EM</span><span>AN</span>
              </div>
              <div className={styles.da04ContactBook}>
                <span aria-hidden="true">✉</span>
                <div><strong>Un carnet qui grandit</strong><small>Les contacts de vos jeux</small></div>
              </div>
              <span className={styles.da04ContactSpark} aria-hidden="true">✦</span>
            </div>
            <div className={styles.da04SideCopy} data-benefit-copy="relationship">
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
          <div className={styles.da05TitleGroup} data-how-it-works-title-group>
            <p className={styles.eyebrow}>Comment ça marche</p>
            <h2 id="how-it-works-title" className={styles.heading}>
              Votre premier jeu en quatre étapes.
            </h2>
          </div>
          <p className={styles.intro}>
            Créez votre jeu, affichez votre QR code et proposez une nouvelle
            expérience à vos clients.
          </p>
        </header>
        <ol className={styles.da05Grid}>
          <li className={styles.da05Card}>
            <figure className={styles.da05Figure}>
              <div className={`${styles.da05Visual} ${styles.da05IllustrationVisual}`} data-how-it-works-visual="create-game">
                <Image
                  src={step01CreateGame}
                  alt="Une commerçante prépare l’apparence de sa roue de jeu sur ordinateur."
                  sizes="(min-width: 1024px) 20vw, (min-width: 768px) 45vw, calc(100vw - 40px)"
                  className={styles.da05IllustrationImage}
                  data-how-it-works-illustration="create-game"
                />
              </div>
              <figcaption className={styles.da05Caption}>
                Préparez votre jeu sur ordinateur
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
            <figure className={styles.da05Figure}>
              <div className={`${styles.da05Visual} ${styles.da05IllustrationVisual}`} data-how-it-works-visual="display-qr">
                <Image
                  src={step02DisplayQr}
                  alt="Une commerçante installe une affiche de jeu avec QR code et prépare des supports imprimés dans son établissement."
                  sizes="(min-width: 1024px) 20vw, (min-width: 768px) 45vw, calc(100vw - 40px)"
                  className={styles.da05IllustrationImage}
                  data-how-it-works-illustration="display-qr"
                />
              </div>
              <figcaption className={styles.da05Caption}>
                Affichez le QR code dans votre établissement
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

          <li className={styles.da05Card}>
            <figure className={styles.da05Figure}>
              <div className={`${styles.da05Visual} ${styles.da05IllustrationVisual}`} data-how-it-works-visual="customer-plays">
                <Image
                  src={step03CustomerPlays}
                  alt="Une cliente s’apprête à lancer une roue de jeu sur son smartphone, dans une boutique."
                  sizes="(min-width: 1024px) 20vw, (min-width: 768px) 45vw, calc(100vw - 40px)"
                  className={styles.da05IllustrationImage}
                  data-how-it-works-illustration="customer-plays"
                />
              </div>
              <figcaption className={styles.da05Caption}>
                Le jeu s’ouvre sur le téléphone du client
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

          <li className={styles.da05Card}>
            <figure className={styles.da05Figure}>
              <div className={`${styles.da05Visual} ${styles.da05IllustrationVisual}`} data-how-it-works-visual="prize-email">
                <Image
                  src={step04PrizeEmail}
                  alt="Une personne consulte sur son ordinateur un e-mail annonçant un cadeau gagné."
                  sizes="(min-width: 1024px) 16vw, (min-width: 768px) 36vw, calc(100vw - 40px)"
                  className={styles.da05IllustrationImage}
                  data-how-it-works-illustration="prize-email"
                />
              </div>
              <figcaption className={styles.da05Caption}>
                E-mail de gain et QR individuel de retrait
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
                Le gagnant reçoit l’e-mail avec son QR individuel. Votre équipe
                vérifie les conditions et valide la remise avec son PIN.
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
      image: beautySectorDesktop,
      mobileImageProps: beautySectorMobileImageProps,
      alt: "Intérieur illustratif d’un institut de beauté avec table de soin et serviettes.",
      variant: "beauty",
    },
    {
      title: "Restaurants & cafés",
      text: "Un dessert, un café ou un avantage à savourer lors d’une prochaine visite.",
      href: "/restaurants",
      action: "Explorer la restauration",
      image: restaurantSectorDesktop,
      mobileImageProps: restaurantSectorMobileImageProps,
      alt: "Intérieur illustratif d’un café lumineux avec tables, chaises et comptoir.",
      variant: "restaurant",
    },
    {
      title: "Boutiques & commerces",
      text: "Un produit découverte ou un petit cadeau pour accompagner un prochain achat.",
      href: "#demo-retail",
      action: "Essayer le ticket boutique",
      image: retailSectorDesktop,
      mobileImageProps: retailSectorMobileImageProps,
      alt: "Intérieur illustratif d’une boutique de prêt-à-porter.",
      variant: "retail",
    },
  ];

  return (
    <section
      id="cas-usage"
      aria-labelledby="sectors-title"
      className={styles.section + " " + styles.container}
    >
      <header className={styles.sectorsHeader}>
        <div>
          <p className={styles.eyebrow}>Pour les commerces locaux</p>
          <h2 id="sectors-title" className={`${styles.heading} ${styles.sectorsHeading}`}>
            Pensé pour votre activité.
          </h2>
        </div>
        <p className={styles.intro}>
          Des animations et des récompenses à adapter à chaque établissement.
        </p>
      </header>
      <div className={styles.sectorGrid}>
        {sectors.map((sector) => (
          <article key={sector.title} className={styles.sectorCard}>
            <div className={styles.sectorArt}>
              <picture>
                <source media="(max-width: 700px)" srcSet={sector.mobileImageProps.srcSet} sizes={sector.mobileImageProps.sizes} />
                <Image src={sector.image} alt={sector.alt} sizes="(min-width: 1200px) 370px, (min-width: 768px) 33vw, 36vw" />
              </picture>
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
      <aside className={styles.sectorVisibilityCard} aria-labelledby="local-visibility-title">
        <span className={styles.sectorVisibilityIcon} aria-hidden="true"><MapPin /><span><Check /></span></span>
        <div>
          <p className={styles.sectorVisibilityEyebrow}>Visibilité locale</p>
          <h3 id="local-visibility-title">Renforcez votre visibilité locale sur Google.</h3>
          <p className={styles.sectorVisibilityCopy}>
            Proposez un lien vers votre fiche Google pour aider vos clients à
            retrouver votre établissement et à partager librement leur
            expérience. Les avis peuvent soutenir votre visibilité locale.
          </p>
          <p className={styles.sectorVisibilityNote}>
            Les avis restent facultatifs. Ils ne conditionnent ni la participation
            au jeu ni l’obtention d’un cadeau.
          </p>
        </div>
      </aside>
    </section>
  );
}

export function CompactTracking() {
  return (
    <section
      id="suivi"
      aria-labelledby="tracking-title"
      className={styles.section + " " + styles.tracking + " " + styles.merchantEditorial}
    >
      <div className={styles.container}>
        <header className={styles.trackingHeader}>
          <div>
          <p className={styles.eyebrow}>Votre espace marchand</p>
          <h2 id="tracking-title" className={`${styles.heading} ${styles.dplusHeading} mt-4`}>
            Toute votre opération, sous contrôle.
          </h2>
          </div>
          <p className={styles.trackingIntro}>
            Retrouvez vos jeux et leurs participations. Consultez les gains
            attribués et les retraits validés, puis ajustez vos lots pour les
            prochaines parties.
          </p>
        </header>
        <div className={styles.merchantBento} data-testid="merchant-bento">
          <article className={`${styles.merchantCard} ${styles.merchantDashboardCard}`}>
            <div className={styles.merchantDashboardLayout}>
              <header className={styles.merchantDashboardCopy}>
                <p>01 · Vue d’ensemble</p>
                <h3>Vos jeux en un regard</h3>
                <p className={styles.merchantDashboardDescription}>Indicateurs clés, évolution de l’activité et jeux récents.</p>
              </header>
              <figure className={styles.merchantDashboardFigure}>
                <a
                  href="/images/homepage/creative-editorial/dashboard-editorial-premium.svg"
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Agrandir l’illustration du tableau de bord"
                  data-testid="merchant-dashboard-illustration"
                >
                  <Image
                    src="/images/homepage/creative-editorial/dashboard-editorial-premium.svg"
                    alt=""
                    width={760}
                    height={480}
                    sizes="(min-width: 1200px) 65vw, 100vw"
                  />
                </a>
              </figure>
            </div>
          </article>

          <article className={`${styles.merchantCard} ${styles.merchantEditorCard}`}>
            <header className={styles.merchantCardHeader}>
              <div><p>02 · Personnalisation</p><h3>Choisissez votre univers</h3></div>
            </header>
            <figure className={styles.merchantEditorComposition}>
              <picture className={styles.merchantEditorPicture} data-testid="merchant-editor-preview">
                <source media="(max-width: 600px)" srcSet={merchantEditorMobile.src} />
                <Image
                  src={merchantEditor}
                  alt="Écran réel de l’éditeur Okado : modèles de jeux, réglages d’apparence et aperçu du jeu personnalisé."
                  sizes="(min-width: 1200px) 1120px, (min-width: 768px) calc(100vw - 64px), calc(100vw - 40px)"
                />
              </picture>
              <ul className={styles.merchantAppearanceList} aria-label="Options d’apparence disponibles dans l’éditeur Okado">
                <li>Modèles</li>
                <li>Logo</li>
                <li>Couleurs</li>
                <li>Texte</li>
                <li>Fond</li>
                <li>Autres réglages</li>
              </ul>
              <figcaption>Les réglages visuels s’appliquent à l’aperçu du jeu.</figcaption>
            </figure>
          </article>

          <article className={`${styles.merchantCard} ${styles.merchantOfferingsCard}`} data-testid="merchant-offerings">
            <div className={styles.merchantOfferingsGrid}>
              <section className={styles.merchantRewardsCard} aria-labelledby="merchant-rewards-title">
                <header className={styles.merchantCardHeader}>
                  <div><p>03 · Récompenses</p><h3 id="merchant-rewards-title">Vos lots, vos règles</h3></div>
                </header>
                <div className={styles.merchantPrizeComposition}>
                  <figure className={styles.merchantPrizeIllustration} data-testid="merchant-prize-illustration">
                    <Image src="/images/homepage/creative-editorial/reward-discovery-editorial.svg" alt="" width={480} height={300} sizes="(min-width: 1200px) 28vw, (min-width: 768px) 34vw, 84vw" />
                  </figure>
                  <div className={styles.merchantPrizeDetails}>
                    <div className={styles.merchantPrizeName} data-testid="merchant-prize-name">
                      <span>Exemple de lot</span>
                      <strong>Produit de soin découverte</strong>
                      <p>Choisi par l’institut, dans la limite du stock prévu.</p>
                    </div>
                    <dl className={styles.merchantPrizeValues} data-testid="merchant-prize-values" aria-label="Exemple de réglages du lot dans l’éditeur">
                      <div><dt>Probabilité</dt><dd>10 %</dd></div>
                      <div><dt>Stock</dt><dd>20</dd></div>
                      <div><dt>Coût estimé</dt><dd>4,00 €</dd></div>
                    </dl>
                    <p className={styles.merchantPrizeConditions} data-testid="merchant-prize-conditions">Conditions de retrait définies par l’établissement.</p>
                  </div>
                </div>
                <p className={styles.merchantCardCaption}>Vous choisissez les lots réellement proposés et leurs conditions.</p>
              </section>

              <section className={styles.merchantPostersCard} aria-labelledby="merchant-posters-title">
                <header className={styles.merchantCardHeader}>
                  <div><p>04 · Supports</p><h3 id="merchant-posters-title">Affichez votre jeu</h3></div>
                </header>
                <div className={styles.merchantPosterComposition} role="group" aria-label="Affiche et jeu de la campagne Maison Sépia">
                  <figure className={styles.merchantPosterSheet}>
                    <Image src={maisonSepiaPoster} alt="Affiche Maison Sépia avec QR code pour participer à la roue et tenter de gagner une réduction à la prochaine visite." sizes="(min-width: 1200px) 20vw, (min-width: 768px) 28vw, 58vw" />
                    <figcaption>Affiche de la campagne</figcaption>
                  </figure>
                  <figure className={styles.merchantPosterPhone}>
                    <Image src={maisonSepiaGame} alt="Roue de jeu Maison Sépia assortie à l’affiche." sizes="(min-width: 1200px) 10vw, (min-width: 768px) 16vw, 42vw" />
                    <figcaption>Jeu mobile</figcaption>
                  </figure>
                </div>
                <p className={styles.merchantPosterCaption}>Formats disponibles : A4, A5 et QR code seul.</p>
                <p className={styles.merchantCardCaption}>Le support et le jeu reprennent le même univers Maison Sépia.</p>
              </section>
            </div>
          </article>

          <article className={`${styles.merchantCard} ${styles.merchantGainsCard}`} data-testid="merchant-gains">
            <header className={styles.merchantCardHeader}>
              <div><p>05 · Gains</p><h3>Scannez le QR du gagnant</h3></div>
            </header>
            <div className={styles.merchantGainsLayout}>
              <div className={styles.merchantGainScene} role="group" aria-label="Écran du gagnant relié à une preuve réelle du suivi marchand">
                <figure className={styles.merchantGainPlayer}>
                  <Image src="/images/homepage/da-04-05/retail-gain-email.png" alt="E-mail de gain sur téléphone avec le QR individuel à présenter lors d’une visite." width={310} height={685} sizes="(min-width: 1200px) 220px, (min-width: 768px) 26vw, 62vw" />
                  <figcaption>Côté gagnant</figcaption>
                </figure>
                <span className={styles.merchantGainHandoff} aria-hidden="true"><ArrowRight /></span>
                <figure className={styles.merchantGainMerchant}>
                  <a href={merchantGainsResults.src} target="_blank" rel="noreferrer" aria-label="Agrandir la capture du suivi des gains">
                    <picture>
                      <source media="(max-width: 600px)" srcSet={merchantGainsResultsMobile.src} />
                      <Image src={merchantGainsResults} alt="Capture du suivi marchand avec un gain au statut Retiré, ainsi que des statuts À retirer, Expiré et Perdu." sizes="(min-width: 1200px) 42vw, (min-width: 768px) 44vw, calc(100vw - 64px)" />
                    </picture>
                  </a>
                  <figcaption>Suivi marchand · statut du gain</figcaption>
                </figure>
              </div>
              <ol className={styles.merchantRedemptionFlow} aria-label="Étapes réelles du retrait d’un gain">
                <li><span className={styles.merchantRedemptionIcon}><QrCode aria-hidden="true" /></span><span className={styles.merchantRedemptionNumber}>01 · Côté gagnant</span><strong>Le client présente son QR individuel</strong></li>
                <li><span className={styles.merchantRedemptionIcon}><ScanLine aria-hidden="true" /></span><span className={styles.merchantRedemptionNumber}>02 · En boutique</span><strong>Scannez ou saisissez son code</strong></li>
                <li><span className={styles.merchantRedemptionIcon}><LockKeyhole aria-hidden="true" /></span><span className={styles.merchantRedemptionNumber}>03 · Vérification</span><strong>Contrôlez les conditions avec le PIN</strong></li>
                <li><span className={styles.merchantRedemptionIcon}><Check aria-hidden="true" /></span><span className={styles.merchantRedemptionNumber}>04 · Confirmation</span><strong>Le retrait est enregistré et le suivi actualisé</strong></li>
              </ol>
            </div>
            <p className={styles.merchantCardCaption}>Validez la remise avec le PIN de l’établissement. Le statut du gain s’actualise dans le suivi.</p>
          </article>

          <article className={`${styles.merchantCard} ${styles.merchantContactsCard}`}>
            <div className={styles.merchantContactsCopy}>
              <header className={styles.merchantCardHeader}>
                <div><p>06 · Contacts et consentements</p><h3>Retrouvez les contacts de vos jeux</h3></div>
              </header>
              <p>Le consentement à recevoir des offres reste facultatif et indépendant du jeu et des gains.</p>
            </div>
            <figure className={styles.merchantContactsFigure}>
              <a href={merchantContactList.src} target="_blank" rel="noreferrer" aria-label="Agrandir la liste des contacts et gains">
                <picture>
                  <source media="(max-width: 600px)" srcSet={merchantContactListMobile.src} />
                  <Image src={merchantContactList} alt="Liste Okado des contacts et gains avec le lot retiré et le consentement enregistré." sizes="(min-width: 1200px) 1120px, 100vw" />
                </picture>
              </a>
              <figcaption>Le suivi réunit le contact, le lot et l’état du consentement.</figcaption>
            </figure>
            <div className={styles.merchantConsentStates} role="group" aria-label="États de consentement marketing">
              <div><span className={styles.merchantConsentIcon}><Check aria-hidden="true" /></span><span><strong>Accord enregistré</strong><small>Offres marketing acceptées</small></span></div>
              <div><span className={styles.merchantConsentIcon}><Minus aria-hidden="true" /></span><span><strong>Sans accord</strong><small>Pas d’envoi d’offres marketing</small></span></div>
            </div>
          </article>
        </div>
        <div className={styles.trackingAction}>
          <Link href="/comment-ca-marche" className={styles.link}>
            Découvrir le suivi des gains{" "}
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>
      <p className={styles.container + " " + styles.merchantDisclosure}>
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
