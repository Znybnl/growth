import Link from "next/link";
import Image, { getImageProps } from "next/image";
import { ArrowRight, Check, CreditCard, Gift, Handshake, LockKeyhole, Minus, QrCode, ScanLine } from "lucide-react";
import maisonSepiaPoster from "../../../public/images/homepage/hero/maison-sepia-poster-elegance.webp";
import vis11Desktop from "../../../public/images/homepage/da-04-05/vis-11-desktop.webp";
import vis11Mobile from "../../../public/images/homepage/da-04-05/vis-11-mobile-optimized.webp";
import benefitLoyalty from "../../../public/images/homepage/da-04-05/benefit-loyalty-v3.webp";
import benefitRelationship from "../../../public/images/homepage/da-04-05/benefit-relationship-v3.webp";
import step01CreateGame from "../../../public/images/homepage/how-it-works/step-01-create-game.webp";
import step02DisplayQr from "../../../public/images/homepage/how-it-works/step-02-display-qr.webp";
import step03CustomerPlays from "../../../public/images/homepage/how-it-works/step-03-customer-plays.webp";
import step04PrizeEmail from "../../../public/images/homepage/how-it-works/step-04-prize-email.webp";
import heroHeaderPhoto from "../../../public/images/homepage/hero/hero-header-2.webp";
import heroHeaderPhotoMobile from "../../../public/images/homepage/hero/hero-header-2-mobile-768.webp";
import heroHeaderPhotoMobile480 from "../../../public/images/homepage/hero/hero-header-2-mobile-480.webp";
import beautySectorDesktop from "../../../public/images/homepage/da-10-11/sectors/vis-34-beauty-desktop.webp";
import beautySectorMobile from "../../../public/images/homepage/da-10-11/sectors/vis-34-beauty-mobile.webp";
import restaurantSectorDesktop from "../../../public/images/homepage/da-10-11/sectors/vis-33-restaurant-desktop.webp";
import restaurantSectorMobile from "../../../public/images/homepage/da-10-11/sectors/vis-33-restaurant-mobile.webp";
import retailSectorDesktop from "../../../public/images/homepage/da-10-11/sectors/vis-35-retail-desktop.webp";
import retailSectorMobile from "../../../public/images/homepage/da-10-11/sectors/vis-35-retail-mobile.webp";
import { APP_URL } from "@/lib/site";
import { PrimaryButton } from "./primary-button";
import styles from "./showcase.module.css";

const benefitImageSizes = "(min-width: 1280px) 600px, (min-width: 1024px) calc(50vw - 40px), (min-width: 768px) calc(50vw - 28px), calc(100vw - 40px)";
const vis11MobileImageProps = getImageProps({ src: vis11Mobile, alt: "", sizes: benefitImageSizes, quality: 84 }).props;

const beautySectorMobileImageProps = getImageProps({ src: beautySectorMobile, alt: "", sizes: "(max-width: 767px) calc(100vw - 40px), (max-width: 900px) calc(50vw - 26px), 34vw", quality: 82 }).props;
const restaurantSectorMobileImageProps = getImageProps({ src: restaurantSectorMobile, alt: "", sizes: "(max-width: 767px) calc(100vw - 40px), (max-width: 900px) calc(50vw - 26px), 34vw", quality: 82 }).props;
const retailSectorMobileImageProps = getImageProps({ src: retailSectorMobile, alt: "", sizes: "(max-width: 767px) calc(100vw - 40px), (max-width: 900px) calc(50vw - 26px), 34vw", quality: 82 }).props;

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
          <source
            media="(max-width: 767px)"
            srcSet="/images/homepage/hero/hero-header-2-mobile-480.avif 480w, /images/homepage/hero/hero-header-2-mobile-768.avif 768w"
            sizes="100vw"
            type="image/avif"
          />
          <source
            media="(max-width: 767px)"
            srcSet={`${heroHeaderPhotoMobile480.src} 480w, ${heroHeaderPhotoMobile.src} 768w`}
            sizes="100vw"
            type="image/webp"
          />
          <Image
            src={heroHeaderPhoto}
            alt="Commerçante souriante qui consulte son téléphone dans un café chaleureux."
            fill
            sizes="(min-width: 1024px) 48vw, 100vw"
            className={styles.heroPhotoDplus}
            fetchPriority="high"
            loading="eager"
            quality={84}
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
          <article className={styles.da04Feature} data-benefit="loyalty">
            <figure className={styles.da04FeatureMedia} data-benefit-visual="loyalty">
              <Image
                src={benefitLoyalty}
                alt="Un restaurateur et une cliente sourient en découvrant une commande dans leur commerce."
                sizes={benefitImageSizes}
                quality={84}
                loading="lazy"
                className={styles.da04FeatureImage}
              />
            </figure>
            <div className={styles.da04FeatureCopy} data-benefit-copy="loyalty">
              <p className={styles.da04CardEyebrow} data-benefit-eyebrow>01 · Fidélisation</p>
              <h3>Fidélisez vos clients.</h3>
              <p className={styles.da04BenefitDescription} data-benefit-description>
                Une visite peut en préparer une autre. Offrez à vos clients une
                raison supplémentaire de revenir grâce à des récompenses adaptées
                à votre activité, à vos produits et à votre budget.
              </p>
              <ul className={styles.da04BenefitPoints} data-benefit-points>
                <li><ArrowRight aria-hidden="true" /><span>Encouragez les prochaines visites.</span></li>
                <li><Gift aria-hidden="true" /><span>Faites découvrir vos produits et services.</span></li>
                <li><Check aria-hidden="true" /><span>Choisissez vos propres récompenses.</span></li>
              </ul>
            </div>
          </article>

          <article className={`${styles.da04Feature} ${styles.da04BenefitAnimation}`} data-benefit="animation">
            <figure className={styles.da04FeatureMedia} data-benefit-visual="animation">
              <picture className={styles.da04FeaturePicture}>
                <source media="(max-width: 700px)" srcSet={vis11MobileImageProps.srcSet} sizes={benefitImageSizes} />
                <Image
                  src={vis11Desktop}
                  alt="Une cliente consulte une roue Okado sur son téléphone dans une boutique."
                  sizes={benefitImageSizes}
                  quality={84}
                  loading="lazy"
                  className={styles.da04FeatureImage}
                />
              </picture>
            </figure>
            <div className={styles.da04FeatureCopy} data-benefit-copy="animation">
              <p className={styles.da04CardEyebrow} data-benefit-eyebrow>02 · Animation commerciale</p>
              <h3>Animez votre commerce.</h3>
              <p className={styles.da04BenefitDescription} data-benefit-description>
                Surprenez vos clients avec une expérience ludique à votre image.
                En quelques secondes, un QR code transforme un passage en boutique
                ou un repas au restaurant en occasion de jouer.
              </p>
              <ul className={styles.da04BenefitPoints} data-benefit-points>
                <li><Gift aria-hidden="true" /><span>Roue de la fortune et ticket à gratter.</span></li>
                <li><ScanLine aria-hidden="true" /><span>Participation directement sur smartphone.</span></li>
                <li><QrCode aria-hidden="true" /><span>Affiches et QR codes personnalisés.</span></li>
              </ul>
            </div>
          </article>

          <article className={`${styles.da04Feature} ${styles.da04BenefitRelationship}`} data-benefit="relationship">
            <figure className={styles.da04FeatureMedia} data-benefit-visual="relationship">
              <Image
                src={benefitRelationship}
                alt="Un commerçant utilise un ordinateur dans son commerce."
                sizes={benefitImageSizes}
                quality={84}
                loading="lazy"
                className={styles.da04FeatureImage}
              />
            </figure>
            <div className={styles.da04FeatureCopy} data-benefit-copy="relationship">
              <p className={styles.da04CardEyebrow} data-benefit-eyebrow>03 · Relation client</p>
              <h3>Développez votre relation client.</h3>
              <p className={styles.da04BenefitDescription} data-benefit-description>
                Prolongez la relation au-delà du jeu. Retrouvez les contacts de vos
                participants et gardez le lien avec ceux qui souhaitent recevoir
                vos prochaines offres.
              </p>
              <ul className={styles.da04BenefitPoints} data-benefit-points>
                <li><Handshake aria-hidden="true" /><span>Retrouvez les contacts de vos jeux.</span></li>
                <li><LockKeyhole aria-hidden="true" /><span>Identifiez les consentements marketing.</span></li>
                <li><ArrowRight aria-hidden="true" /><span>Exportez vos contacts.</span></li>
              </ul>
              <p className={styles.da04ConsentNote}>
                Le consentement marketing est facultatif et ne conditionne ni le
                jeu ni le gain.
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
      alt: "Table de soin aménagée dans un institut de beauté.",
      variant: "beauty",
    },
    {
      title: "Restaurants & cafés",
      text: "Un dessert, un café ou un avantage à savourer lors d’une prochaine visite.",
      href: "/restaurants",
      action: "Explorer la restauration",
      image: restaurantSectorDesktop,
      mobileImageProps: restaurantSectorMobileImageProps,
      alt: "Salle lumineuse avec tables dressées dans un café.",
      variant: "restaurant",
    },
    {
      title: "Boutiques & commerces",
      text: "Un produit découverte ou un petit cadeau pour accompagner un prochain achat.",
      href: "#demo-retail",
      action: "Essayer le ticket boutique",
      image: retailSectorDesktop,
      mobileImageProps: retailSectorMobileImageProps,
      alt: "Allée et présentoirs d’une boutique indépendante.",
      variant: "retail",
    },
  ];

  return (
    <section
      id="cas-usage"
      aria-labelledby="sectors-title"
      className={`${styles.section} ${styles.sectorsSection}`}
    >
      <div className={styles.container}>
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
                  <source media="(max-width: 900px)" srcSet={sector.mobileImageProps.srcSet} sizes={sector.mobileImageProps.sizes} />
                  <Image src={sector.image} alt={sector.alt} sizes="(min-width: 1200px) 370px, (min-width: 901px) 30vw, calc(100vw - 40px)" />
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
      </div>
      <aside className={styles.sectorVisibilityCard} aria-labelledby="local-visibility-title">
        <div className={styles.localVisibilityContent}>
          <div className={styles.localVisibilityCopy} data-testid="local-visibility-copy">
            <p className={styles.sectorVisibilityEyebrow}>Visibilité locale</p>
            <h3 id="local-visibility-title">Renforcez votre visibilité locale sur Google.</h3>
            <p className={styles.sectorVisibilityCopy}>
              Proposez un lien vers votre fiche Google pour aider vos clients à
              retrouver votre établissement et à partager librement leur
              expérience. Les avis peuvent soutenir votre visibilité locale.
            </p>
          </div>
          <figure className={styles.localVisibilityIllustration} aria-hidden="true" data-testid="local-visibility-art">
            <Image
              src="/images/homepage/creative-editorial/local-visibility-editorial.svg"
              alt=""
              width={820}
              height={600}
              sizes="(min-width: 1200px) 520px, (min-width: 768px) 45vw, calc(100vw - 40px)"
              data-testid="local-visibility-illustration"
            />
          </figure>
          <p className={styles.sectorVisibilityNote} data-testid="local-visibility-note">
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
                <Image src="/images/homepage/creative-editorial/dashboard-editorial-premium.svg" alt="" width={760} height={480} sizes="(min-width: 1200px) 65vw, 100vw" data-testid="merchant-dashboard-illustration" />
              </figure>
            </div>
          </article>

          <article className={`${styles.merchantCard} ${styles.merchantEditorCard}`}>
            <div className={styles.merchantEditorLayout}>
              <figure className={styles.merchantEditorScene} data-testid="merchant-editor-preview" aria-label="Aperçu du jeu L’Institut, institut de beauté, avec des réglages de personnalisation">
                <div className={styles.merchantEditorPanel} aria-hidden="true"><i /><div><b /><b /><b /><b /><b /></div><i /><span /></div>
                <div className={styles.merchantEditorPhone}><Image src="/images/homepage/creative-editorial/l-institut-game.webp" width={813} height={1683} unoptimized alt="Jeu L’Institut — Institut de beauté, avec la roue prête à jouer." sizes="(min-width: 768px) 210px, 42vw" data-testid="merchant-linstitut-editor" /></div>
              </figure>
              <div><header className={styles.merchantCardHeader}><div><p>02 · Personnalisation</p><h3>Choisissez votre univers</h3></div></header>
                <p>Personnalisez votre jeu à l’image de votre commerce.</p>
                <ul className={styles.merchantAppearanceList} aria-label="Options d’apparence disponibles dans l’éditeur Okado"><li>Modèles</li><li>Logo</li><li>Couleurs</li><li>Texte</li><li>Fond</li><li>Autres réglages</li></ul>
              </div>
            </div>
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
                <div className={styles.merchantPosterComposition} data-testid="merchant-poster-composition" role="group" aria-label="Exemples de supports personnalisés : affiche Maison Sépia et jeu L’Institut">
                  <figure className={styles.merchantPosterSheet}>
                    <Image src={maisonSepiaPoster} alt="Affiche Maison Sépia avec QR code pour participer à la roue et tenter de gagner une réduction à la prochaine visite." sizes="(min-width: 1200px) 20vw, (min-width: 768px) 28vw, 58vw" />
                    <figcaption>Affiche de la campagne</figcaption>
                  </figure>
                  <figure className={styles.merchantPosterPhone}>
                    <Image src="/images/homepage/creative-editorial/l-institut-game.webp" width={813} height={1683} unoptimized alt="Jeu L’Institut, institut de beauté, affiché sur smartphone." sizes="(min-width: 1200px) 10vw, (min-width: 768px) 16vw, 42vw" data-testid="merchant-linstitut-poster" />
                    <figcaption>Jeu mobile · L’Institut</figcaption>
                  </figure>
                </div>
                <p className={styles.merchantPosterCaption}>Formats disponibles : A4, A5 et QR code seul.</p>
                <p className={styles.merchantCardCaption}>Deux exemples de supports de communication et de jeux personnalisés.</p>
              </section>
            </div>
          </article>

          <article className={`${styles.merchantCard} ${styles.merchantGainsCard}`} data-testid="merchant-gains">
            <header className={styles.merchantCardHeader}>
              <div><p>05 · Gains</p><h3>Scannez le QR du gagnant</h3></div>
            </header>
            <div className={styles.merchantGainsLayout}>
              <div className={styles.merchantGainIllustration} aria-hidden="true">
                <svg viewBox="0 0 680 350" xmlns="http://www.w3.org/2000/svg"><path d="M96 48 C235 -23 418 9 530 111 C622 196 562 324 405 336 C260 347 55 254 62 146Z" fill="#49128C"/><rect x="70" y="24" width="144" height="296" rx="25" fill="#100D13" stroke="#CBB5FA" strokeWidth="2"/><rect x="76" y="30" width="132" height="284" rx="20" fill="#FAF7F2"/><rect x="92" y="104" width="100" height="133" rx="12" fill="#fff"/><rect x="113" y="119" width="58" height="58" rx="6" fill="#F0E9FC"/><path d="M121 138 V127 H132 M152 127 H163 V138 M121 158 V169 H132 M152 169 H163 V158" stroke="#211326" strokeWidth="3" fill="none"/><path d="M116 149 H168" stroke="#6C00F6" strokeWidth="3"/><rect x="108" y="194" width="68" height="5" rx="2.5" fill="#211326"/><path d="M237 176 H314 M302 164 L314 176 L302 188" stroke="#DFFF65" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill="none"/><rect x="347" y="97" width="270" height="185" rx="18" fill="#120D14" opacity=".25"/><rect x="339" y="87" width="270" height="185" rx="18" fill="#fff"/><rect x="361" y="110" width="102" height="7" rx="3.5" fill="#211326"/><circle cx="474" cy="170" r="33" fill="#D9EF98"/><path d="M459 170 L470 181 L491 157" stroke="#52783A" strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round"/><text x="474" y="226" fontFamily="sans-serif" fontWeight="bold" fontSize="17" fill="#211326" textAnchor="middle">Gain validé</text><rect x="418" y="239" width="112" height="5" rx="2.5" fill="#CBB5FA"/></svg>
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
            <figure className={styles.merchantContactsFigure} data-testid="merchant-contacts-composition">
              <Image src="/images/homepage/creative-editorial/contacts-consent-editorial.svg" alt="" width={760} height={440} unoptimized sizes="(min-width: 1200px) 55vw, (min-width: 768px) 52vw, calc(100vw - 72px)" data-testid="merchant-contacts-illustration" />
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
