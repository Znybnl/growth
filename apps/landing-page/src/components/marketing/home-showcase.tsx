import Link from "next/link";
import Image, { getImageProps } from "next/image";
import { ArrowRight, Check } from "lucide-react";
import merchantDashboard from "../../../public/images/homepage/da-08-09/merchant/dashboard-overview.webp";
import merchantDashboardMobile from "../../../public/images/homepage/da-08-09/merchant/dashboard-mobile.webp";
import merchantGamePreview from "../../../public/images/homepage/catalog/catalog-beauty-pop.webp";
import merchantGainStatus from "../../../public/images/homepage/da-08-09/merchant/gain-status.webp";
import merchantGainAction from "../../../public/images/homepage/da-08-09/merchant/gain-action.webp";
import vis10Desktop from "../../../public/images/homepage/da-04-05/vis-10-desktop.webp";
import vis11Desktop from "../../../public/images/homepage/da-04-05/vis-11-desktop.webp";
import vis11Mobile from "../../../public/images/homepage/da-04-05/vis-11-mobile-optimized.webp";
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
import beautySectorDesktop from "../../../public/images/homepage/da-10-11/sectors/vis-34-beauty-desktop.webp";
import beautySectorMobile from "../../../public/images/homepage/da-10-11/sectors/vis-34-beauty-mobile.webp";
import restaurantSectorDesktop from "../../../public/images/homepage/da-10-11/sectors/vis-33-restaurant-desktop.webp";
import restaurantSectorMobile from "../../../public/images/homepage/da-10-11/sectors/vis-33-restaurant-mobile.webp";
import retailSectorDesktop from "../../../public/images/homepage/da-10-11/sectors/vis-35-retail-desktop.webp";
import retailSectorMobile from "../../../public/images/homepage/da-10-11/sectors/vis-35-retail-mobile.webp";
import { APP_URL } from "@/lib/site";
import { PrimaryButton } from "./primary-button";
import styles from "./showcase.module.css";

const vis11MobileImageProps = getImageProps({ src: vis11Mobile, alt: "", sizes: "43vw", quality: 82 }).props;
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
          fetchPriority="high"
          loading="eager"
        />
        <div className={styles.heroPhoneDplus}>
          <Image
            src={heroGame}
            alt="Jeu Beauty Pop de Maison Botanique : roue de fortune rose et or avec un lot de réduction pour une prochaine visite."
            sizes="(min-width: 1024px) 248px, 40vw"
            className={styles.heroGameDplus}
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
              <source media="(max-width: 700px)" srcSet={vis11MobileImageProps.srcSet} sizes={vis11MobileImageProps.sizes} />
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
                Animez votre établissement avec un jeu à vos couleurs.
                Encouragez vos clients à découvrir votre fiche Google et à
                partager leur expérience.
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
          <li className={`${styles.da05Card} ${styles.da05CardEditor}`}>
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

          <li className={`${styles.da05Card} ${styles.da05CardPosters}`}>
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
                Le gagnant reçoit la confirmation par e-mail, puis présente son
                QR individuel. Votre équipe vérifie les conditions et valide la
                remise avec son PIN.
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
      <p className={styles.note + " mt-5"}>
        Illustrations de commerces. Les établissements représentés ne sont pas présentés comme des clients Okado.
      </p>
      <p className={styles.sectorVisibility}>
        Renforcez votre visibilité locale en facilitant l’accès à votre fiche Google. Un lien vers Google peut être proposé en option ; la publication d’un avis ne conditionne ni la participation au jeu ni l’obtention d’un gain.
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
            <header className={styles.merchantCardHeader}>
              <div><p>01 · Vue d’ensemble</p><h3>Vos jeux en un regard</h3></div>
              <span>INDICATEURS ILLUSTRATIFS</span>
            </header>
            <figure className={styles.merchantDashboardFigure}>
              <a href={merchantDashboard.src} target="_blank" rel="noreferrer" aria-label="Agrandir le tableau de bord marchand">
                <picture>
                  <source media="(max-width: 600px)" srcSet={merchantDashboardMobile.src} />
                  <Image src={merchantDashboard} alt="Tableau de bord Okado : indicateurs d’activité et liste des jeux avec leurs participations et retraits." sizes="(min-width: 1200px) 740px, (min-width: 768px) 58vw, 100vw" />
                </picture>
              </a>
              <figcaption>Indicateurs d’activité et liste des jeux actifs.</figcaption>
            </figure>
          </article>

          <article className={`${styles.merchantCard} ${styles.merchantEditorCard}`}>
            <header className={styles.merchantCardHeader}>
              <div><p>02 · Personnalisation</p><h3>Choisissez votre univers</h3></div>
            </header>
            <figure className={styles.merchantEditorComposition}>
              <div className={styles.merchantEditorPreview}>
                <div className={styles.merchantPhoneFrame} data-testid="merchant-phone-preview">
                  <Image
                    src={merchantGamePreview}
                    alt="Jeu Okado Maison Botanique, modèle Beauty Pop, présenté sur smartphone."
                    sizes="(max-width: 359px) 94px, (max-width: 1023px) 128px, 160px"
                  />
                </div>
                <div className={styles.merchantAppearancePanel} aria-label="Options d’apparence disponibles dans l’éditeur Okado">
                  <p>Étape 03</p>
                  <strong>L’apparence</strong>
                  <ul>
                    <li>Modèles</li>
                    <li>Couleurs et texte</li>
                    <li>Logo</li>
                    <li>Fond et autres réglages</li>
                  </ul>
                </div>
              </div>
              <figcaption>Un jeu reconnaissable et les réglages visuels de l’éditeur.</figcaption>
            </figure>
          </article>

          <article className={`${styles.merchantCard} ${styles.merchantRewardsCard}`}>
            <header className={styles.merchantCardHeader}>
              <div><p>03 · Récompenses</p><h3>Vos lots, vos règles</h3></div>
            </header>
            <div className={styles.merchantPrizeComposition}>
              <div className={styles.merchantPrizeName} data-testid="merchant-prize-name">
                <span>Lot configuré</span>
                <strong>Produit de soin découverte</strong>
                <p>Sélectionné par l’institut, dans la limite du stock.</p>
              </div>
              <dl className={styles.merchantPrizeValues} data-testid="merchant-prize-values" aria-label="Exemple de réglages du lot dans l’éditeur">
                <div><dt>Probabilité</dt><dd>10 %</dd></div>
                <div><dt>Stock</dt><dd>20</dd></div>
                <div><dt>Coût estimé</dt><dd>4,00 €</dd></div>
              </dl>
            </div>
            <p className={styles.merchantCardCaption}>Une chance, un stock et un coût clairement identifiés.</p>
          </article>

          <article className={`${styles.merchantCard} ${styles.merchantPostersCard}`}>
            <header className={styles.merchantCardHeader}>
              <div><p>04 · Supports</p><h3>Affichez votre jeu</h3></div>
            </header>
            <figure className={styles.merchantPosterComposition} aria-label="Affiches Okado disponibles en formats A4 et A5">
              <div className={styles.merchantPosterPrints}>
                <figure className={styles.merchantPosterSheet}>
                  <Image src={posterMaisonBotanique} alt="Affiche de jeu A4 de Maison Botanique, avec le QR code de participation." sizes="(min-width: 768px) 160px, 40vw" />
                  <figcaption>Maison Botanique · A4</figcaption>
                </figure>
                <figure className={`${styles.merchantPosterSheet} ${styles.merchantPosterSheetSmall}`}>
                  <Image src={posterAgenceVoyage} alt="Affiche de jeu A5 de l’Agence Voyage, avec le QR code de participation." sizes="(min-width: 768px) 128px, 34vw" />
                  <figcaption>Agence Voyage · A5</figcaption>
                </figure>
              </div>
              <span className={styles.merchantPosterCaption}>Supports imprimables avec le QR code du jeu</span>
            </figure>
            <p className={styles.merchantCardCaption}>Téléchargez une affiche ou le QR code de votre jeu.</p>
          </article>

          <article className={`${styles.merchantCard} ${styles.merchantGainsCard}`}>
            <header className={styles.merchantCardHeader}>
              <div><p>05 · Gains</p><h3>Suivez les retraits</h3></div>
            </header>
            <div className={styles.merchantGainComposition} aria-label="Exemple de suivi d’un gain à retirer">
              <div className={styles.merchantGainLot}>
                <span>LOT</span>
                <p className={styles.merchantGainLabel} data-testid="merchant-gain-label">
                  Massage éclat visage — 30 minutes
                </p>
              </div>
              <div className={styles.merchantGainStep}><span>STATUT</span><Image src={merchantGainStatus} alt="Gain à retirer" /></div>
              <div className={styles.merchantGainStep}><span>RETRAIT</span><Image src={merchantGainAction} alt="Action : Marquer récupéré" /></div>
            </div>
            <p className={styles.merchantCardCaption}>Repérez le gain à remettre et validez son retrait.</p>
          </article>

          <article className={`${styles.merchantCard} ${styles.merchantContactsCard}`}>
            <div className={styles.merchantContactsCopy}>
              <header className={styles.merchantCardHeader}>
                <div><p>06 · Contacts et consentements</p><h3>Retrouvez les contacts de vos jeux</h3></div>
              </header>
              <p>Le consentement à recevoir des offres reste facultatif et indépendant du jeu et des gains.</p>
            </div>
            <div className={styles.merchantConsentStates} aria-label="Le consentement marketing est facultatif">
              <div><span aria-hidden="true">✓</span><strong>Accord enregistré</strong><small>Offres marketing acceptées</small></div>
              <div><span aria-hidden="true">—</span><strong>Sans accord</strong><small>Pas d’envoi d’offres marketing</small></div>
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
