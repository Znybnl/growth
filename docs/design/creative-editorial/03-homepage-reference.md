# OKADO — Référence homepage

**Creative Editorial · V2.0 — 16 décembre 2026**  
**Point d’entrée :** [design_pongo.md](design_pongo.md)

## 0. Référence actuelle

**CONSTATÉ MAIN le 16/12/2026 :** `apps/landing-page/src/app/page.tsx` ; voir le relevé des blobs dans 08. Les PR #909 et #1006 sont fusionnées. Ce chapitre décrit le socle à préserver, non un programme de travaux. Les captures historiques et versions proposées restent distinctes du rendu effectivement livré.

| Ordre | Chapitre / ancre | Composant | Base graphique |
|---|---|---|---|
| 0 | Navigation | Header partagé | Logo et navigation existants |
| 1 | Hero `#hero` | `HomeHero` | Photo humaine, clipPath, halo, accent acidulé |
| 2 | Démo `#demo` | `DemoExplorer compact`, `LandingDemo homepage`, `TrustBar` | Fond violet profond, vraie interaction |
| 3 | Bénéfices `#benefices` | `ValueBenefits` | Trois scènes carrées alternées |
| 4 | Fonctionnement `#fonctionnement` | `HowItWorks` | Quatre SVG premium |
| 5 | Modèles `#modeles` | `TemplateGallery multisector` | Rail unique de smartphones, fond prune continu |
| 6 | Marchand `#suivi` | `CompactTracking` | Six familles de preuves, cinq compositions |
| 7 | Récompenses `#fonctionnalites` | `GiftSuggestions` | Trois natures mortes + bibliothèque interactive |
| 8 | Secteurs `#cas-usage` | `SectorExamples` | Triptyque architectural ; encart visibilité Google inclus |
| 9 | Rentabilité / prix | `BreakEven` | Simulateur et tarification réelle |
| 10 | FAQ `#faq` | `page.tsx` | Titre et accordéons |
| 11 | CTA final | `page.tsx` | Deux actions, réassurance |
| 12 | Footer | Composant partagé | Navigation, informations et paramètres existants |

Ne pas réintroduire le chapitre statique « Découverte produit » de la V1 entre le Hero et la démo. Les ancres sont des contrats : ne pas les réattribuer sans analyse des liens existants.

## 1. Hero — socle validé

Conserver le H1 « Faites jouer vos clients. Donnez-leur envie de revenir. », le véritable header, la description et les CTA actuels, les conditions commerciales réelles, les destinations et le suivi. Aucune exclamation décorative à réintroduire. Aucun jeu promotionnel ou affiche dans le Hero ; photo humaine originale conservée. Le H1 est un vrai texte Manrope, unique, avec l'accent acidulé « envie de revenir. ». Le contenu doit rester sélectionnable ; la décoration n'est pas interactive.

**CONSTATÉ MAIN :** la photo principale est `hero-header-2.webp`, variantes mobiles `hero-header-2-mobile-768.webp` et `hero-header-2-mobile-480.webp` ; le composant utilise `<picture>` et un clipPath `okado-hero-photo-clip` en `objectBoundingBox`. Tracé constaté :

```svg
<clipPath id="okado-hero-photo-clip" clipPathUnits="objectBoundingBox">
  <path d="M1 0 C.80 .025 .58 .08 .43 .14 C.24 .22 .11 .31 .08 .43 C.04 .58 .12 .70 .19 .80 C.27 .92 .19 .97 .42 1 C.62 1 .82 .96 1 .93 L1 0 Z" />
</clipPath>
```

**IMPÉRATIF :** préserver la courbe haute, le halo lilas arrondi derrière la photo, la vraie découpe (pas de masque opaque par-dessus), la courbe basse continue remontant à droite, le bord droit aligné sur l'écran en desktop et les angles droits sans rayon du côté droit. Le segment inférieur ne doit pas revenir à `C.62 1 .82 1 1 1` (droite horizontale). Ne pas régénérer la photo. Vérifier la chevelure, le visage et le geste, les changements de `object-position`, l'absence de débordement et la transition vers le violet de la démo. La vague reste un motif ponctuel, pas un séparateur universel. Conserver les CTA et les réassurances tels que livrés ; la cible historique de la V1 ne remplace pas les styles réels.

### Recette Hero si modifié

Navigation intacte, aucun autre chapitre modifié, H1 unique et lisible, absence d'éléments décoratifs sur le texte, cadrage correct. Vérifier l'asset effectivement chargé (`currentSrc`) et les valeurs calculées, les CTA et ancres, le zoom, le contraste et la performance. Matrice 07 ; à 320 px privilégier l'empilement naturel, à 1440 × 900 le vrai cadrage, et à 1280 × 600 l'utilisabilité sans hauteur fixe.

## 2. Démonstration interactive — immédiatement sous le Hero

**VALIDÉ :** chapitre immersif `#49128C`, sélecteurs de secteur et de mécanique, cadre frontal stable, expérience de jeu réellement interactive et exclusivement simulée. Conserver les six combinaisons principales Restaurant / Beauté / Boutique × Roue / Ticket ainsi que les variantes et présélections effectivement disponibles. Ne pas supprimer les scénarios spéciaux ou modifier les probabilités. Conserver les gestes, l'alternative accessible au grattage, les états, transitions, le redémarrage, la preuve côté marchand telle que présente et la réassurance. Ne pas inventer un panneau marchand si la composition compacte ne l'affiche pas. Les ancres `#demo`, `#demo-retail` et les autres variantes existantes restent opérationnelles.

### Écrans de la démo marketing

| Écran | Règle à préserver |
|---|---|
| Avant de jouer | Bouton gris `ÉCRIRE UN AVIS` réellement désactivé, même gabarit que le CTA principal ; au-dessous, vrai CTA coloré `JOUER` |
| Indépendance des avis | Texte exact « Publier un avis reste facultatif et indépendant du jeu. » ; aucun lien externe ni conditionnement dans la simulation |
| Jeu | Rendu natif, roue circulaire ou ticket lisible ; aucune perspective qui fausse les gestes |
| Réception du gain | Titre et véritable nom du lot, pas le bloc « Vos informations sont nécessaires pour valider et envoyer votre gain. » |
| Champs | Prénom `Camille`, e-mail `camille@domaine.com`, `readOnly` (pas une collecte), rendu naturel |
| CTA gain | `Recevoir mon gain` sur une ligne, typographie localement réduite ; poursuite immédiate sans saisie |
| E-mail | Écran autonome, fond opaque, toute largeur et hauteur utile du téléphone ; aucun fond de jeu visible ; scroll remis à zéro si nécessaire |
| Fin / redémarrage | Conserver les actions et destinations existantes. Nouveau CTA éditorial post-démo = PROPOSITION (08), non autorisé automatiquement |

**IMPÉRATIF :** pas de défilement horizontal à l'intérieur du téléphone ; corriger la cause (min-width, box-sizing, padding, contenu) et non cacher un débordement. Autoriser le scroll vertical si nécessaire ; le cadre extérieur reste constant entre étapes. Le contenu marketing simplifié ne doit pas se propager aux vrais formulaires ni au moteur, ni modifier consentement, collecte, analytics ou PostHog. Mention de simulation sans lot réel, avis ni e-mail envoyé conservée. Les libellés, champs et `readOnly` sont constatés dans `landing-demo.tsx` ; les tailles, débordements et transitions nécessitent une recette navigateur si ce chapitre est touché.

## 3. Les bénéfices pour votre commerce

**Socle validé / constaté :** trois grandes photos carrées, un rythme texte/image alterné, des textes et arguments mieux répartis, pas de séparateurs entre chaque sous-chapitre. Conserver le design system, les largeurs de page et les tailles de titres existants. `ValueBenefits`, `.da04Feature`, `.da04FeatureMedia`.

| Bénéfice | Ressource de référence | Composition |
|---|---|---|
| Fidélisez vos clients | VIS-10, restaurateur et cliente, boîte de récompense, orange/cobalt | Émotion spontanée et geste visible |
| Animez votre commerce | VIS-11, affiche L’Institut et smartphone sur fond framboise | Produit immédiatement identifiable |
| Développez votre relation client | VIS-12, commerçant dans une boutique vert profond, ordinateur | Projection professionnelle, pas de faux CRM |

Sur desktop deux colonnes de poids comparable ; images 1:1, rayon actuel, copie structurée en surtitre, H3, description et arguments. Sur mobile l'ordre actuel peut intercaler le visuel entre titre et description ; respecter la lecture et le focus, éviter les longs espaces vides. Les photos ne sont pas des témoignages clients. Maintenir les arguments existants, notamment la facultativité des actions marketing. La nouvelle formulation de H2 « Un moment de jeu. Des opportunités qui durent. » reste une proposition non arbitrée. Ne pas reprendre le titre du Hero.

## 4. Comment ça marche — Votre premier jeu en quatre étapes.

**CONSTATÉ MAIN :** quatre SVG de `how-it-works/creative-editorial/` (voir VIS-13–16). Conserver le récit : Créez votre jeu → Affichez votre QR code → Vos clients jouent → Donnez-leur envie de revenir. Quatre visuels de même échelle optique ; vrais titres, textes et CTA en HTML, pas de vignette infantile, pas de régénération. La quatrième étape explique le gain, son QR individuel et le retrait dans les conditions définies par le commerçant. Ne pas transformer le retrait en achat garanti.

Desktop : quatre colonnes ; tablette : grille intermédiaire si nécessaire ; mobile : une rangée par étape ou disposition compacte éprouvée. Préserver les légendes/numéros tels que livrés tant que la finition n'est pas autorisée. Leur suppression ou intégration graphique et la condensation des descriptions sont **PROPOSITIONS** (08), pas un état déjà validé. Préserver le CTA et ses destinations.

## 5. Les modèles Okado — une seule galerie

**IMPÉRATIF :** aucune galerie secondaire d'inspirations, même si certaines entrées sont marketing-only. La source de la homepage est `apps/landing-page/src/lib/homepage-template-catalog.json` ; `TemplateGallery multisector` applique les filtres à la même liste. Le 16/12/2026, 46 entrées sont constatées : 40 sans `kind: marketing` et 6 avec cette marque. Vérifier le catalogue fonctionnel indépendamment ; ne pas annoncer que 46 modèles sont publiables sur la seule foi de la liste marketing. Conserver l'information sur la nature illustrative dans les aperçus concernés. Le total est calculé dynamiquement.

- Fond prune continu. `.homepageGallery` sans background, ne pas réintroduire `#faf7f2` ; `.homeModelArt` transparente, pseudo-élément désactivé. Aucun pastel individuel derrière les téléphones. Préserver le SVG de vitrine existant.
- Cadres extérieurs homogènes en miniatures et dans les modales ; proportions réelles, frontal, jeux natifs et roue non déformée. Ratio CSS constaté 780 / 1631. Les variantes HD se chargent à l'agrandissement si disponibles.
- Aucun étirement ni bande blanche parasite, notamment Ivoire et Champagne. Identifier si la bande est native au jeu ou introduite par l'asset, le ratio ou le fond du conteneur. Corriger le pipeline ou l'asset ; l'actuel `object-fit: cover` n'est acceptable que si aucun titre, roue, ticket, bouton ou information pertinente n'est coupé.
- Un rail horizontal intentionnel et accessible, quatre modèles visibles selon largeur ; noms, filtres activité/mécanique, compteur, flèches, gestes tactiles, focus, modales et CTA communs. Pas de débordement global du document.
- À 390 px : filtres côte à côte ; à 320 px : empilés. Vérifier les seuils intermédiaires et le zoom. Ordre déterministe, diversifié, pas de randomisation à chaque rendu.
- Ajouter/remplacer via l'identifiant correspondant, pas par simple ressemblance ; conserver les variantes distinctes (roue/ticket). Ne pas remplacer Road trip par Au café ; ne pas supprimer un modèle réel ni inventer un modèle fonctionnel. Compter, contrôler les doublons et inspecter toutes les miniatures et modales.

Les premiers modèles visibles pourraient être sélectionnés pour leur diversité visuelle (PROPOSITION, 08). Ne pas réordonner sans arbitrage.

## 6. Votre espace marchand — six familles, cinq compositions

**Socle :** grandes compositions éditoriales et Bento asymétrique. `CompactTracking` et les assets de `creative-editorial/`. Les interfaces stylisées sont autorisées à condition de démontrer fidèlement les capacités réelles ; la légende et les informations essentielles restent en HTML. Les données décoratives sont synthétiques, non attribuées à des clients ni présentées comme de vrais résultats.

| Famille | Rendu de référence | Invariants |
|---|---|---|
| 01 · Dashboard / Vos jeux en un regard | VIS-24, SVG 760×480 sur `#D9EF98` | Menu latéral, graphique sans quadrillage, fenêtre superposée, peu de détails, pas de pastilles de campagne, pas de mention « Indicateurs illustratifs » dans l'image ; aucune statistique commerciale affirmée |
| 02 · Personnalisation | VIS-25, `l-institut-game.webp` et réglages | Jeu L’Institut réel, catégories et champs authentiques ; aucune fausse interactivité |
| 03 · Récompenses / Vos lots, vos règles | VIS-26, SVG cadeau V3, ivoire et ruban violet | Contraste net cadeau/fond ; probabilité, stock, coût estimé et conditions en HTML, valeurs de l'exemple existant |
| 04 · Supports | VIS-27, affiche Maison Sépia + même vrai aperçu L’Institut | Composition mixte validée explicitement ; A4, A5 et QR seul ; ne pas changer l'affiche en prétendant unifier la campagne |
| 05 · Gains | VIS-28, SVG intégré au composant | Scan du QR individuel et validation du retrait, conserver vrai rôle du PIN et lien de suivi |
| 06 · Contacts et consentements | VIS-29, SVG premium | Contacts et états de consentement fidèles ; pas de SMS/CRM fictifs ; garder les textes existants |

Dashboard pleine largeur, 35/65 texte/visuel desktop ; tablette et mobile adaptées. Conserver la lisibilité et la composition, sans ajouter des cartes imbriquées. Un visuel statique peut être éditorial et simplifié ; une fausse interface fonctionnelle ou un faux témoignage reste interdit. Les screenshots authentiques historiques restent archivés, pas nécessairement affichés. Renforcer l'échelle et la profondeur des autres blocs est une piste de finition, pas une réorganisation validée.

## 7. Des lots adaptés à votre activité — Votre budget, vos règles.

**VALIDÉ / CONSTATÉ MAIN :** les trois photographies sont désormais des natures mortes publicitaires, sans ambiance de salon de thé : brownie/glace sur fond orange avec textile cobalt, produits cosmétiques sur fond violet avec accent vert, bougie cobalt et emballage graphique sur fond vert. Voir VIS-30–32. Garder les images en paysage, trois colonnes desktop, disposition responsive existante, texte en dessous, sans carte décorative inutile. Ne pas réutiliser les photos d'architecture des secteurs.
- VIS-32 : produit découverte ou cadeau commerce identifiable.
- Les photos ont une intention propre, différente des photos d'intérieur des secteurs.
- Pour les trois secteurs, conserver les exemples, probabilités indicatives, coûts estimés et conditions actuellement validés. Si le coût d'une remise dépend d'un panier de référence, conserver l'hypothèse explicite (par exemple 10 % d'un panier hypothétique de 50 € correspond à 5 € de remise, uniquement lorsque c'est bien l'exemple réel affiché).
- Ne pas inventer de probabilités, stocks ou coûts pour rendre les colonnes symétriques. Si une donnée manque, demander un arbitrage ou afficher une indication honnête ; les exemples ne sont pas des réglages imposés ni des résultats constatés.
- Conserver les trois sélecteurs et les liens « Essayer cet univers » / « Choisir les lots et leurs conditions ». Sur mobile : trois sélecteurs homogènes si les textes le permettent, ou trois pleine largeur. Ne pas inventer un guide manquant pour obtenir une symétrie.
- Préserver le vrai `GiftSuggestions`, ses événements, ses destinations et ses conditions. Un panneau de résultat sombre peut servir l'éditorial, sans grand vide de remplissage.


La bibliothèque `GiftSuggestions` conserve ses données, interactions, liens, sélecteurs, événements et explications réels. Ne pas imposer de lot, inventer de coût ou de probabilité ni faire disparaître les paramètres. Réduire leur dominance visuelle seulement dans un lot autorisé. L'ancre effective de cette section est `#fonctionnalites`.

## 8. Pour les commerces locaux — Pensé pour votre activité.

**VALIDÉ / CONSTATÉ MAIN :** institut contemporain lilas/chrome, restaurant rouge tomate et inox, concept store cobalt/jaune beurre (VIS-34, 33, 35 dans l'ordre affiché). Trois grandes photos d'architecture crédible, paysage, textes et liens hors image. Personnes secondaires possibles ; pas de faux témoignages ni ambiance bohème ou mercerie. Conserver les destinations réelles : beauté et restauration vers leurs pages, boutique vers sa démo tant qu'aucune page métier n'a été validée. La cohérence future des trois liens est une proposition. Préserver `#cas-usage`, la présélection et les événements. Ne pas réintroduire la mention générique des commerces illustrés supprimée par arbitrage propriétaire.

## 9. Visibilité locale sur Google

Encart dans `SectorExamples`, titre « Renforcez votre visibilité locale sur Google. », visuel actuel `local-visibility-editorial.svg` constaté dans le code. Préserver le fonctionnement et le texte de précaution existant. Une fiche stylisée et une fenêtre flottante plus publicitaires sont une **PROPOSITION** ; ne pas supposer qu'elles ont déjà été intégrées. Aucun classement, note, nombre d'avis, avis client ou gain commercial inventé. Pas de promesse de référencement automatique. Publication d'avis facultative et indépendante du jeu/gain.

## 10. Rentabilité et tarification

**Objectif :** aider le commerçant à comprendre le coût de son animation et le nombre d'achats additionnels nécessaires pour le couvrir.

Conserver la vraie composition fonctionnelle `BreakEven` + tarification localisée (`LocalizedPrice` ou leurs successeurs réels). L'introduction et le résultat doivent être commercialement explicites. Le design ne modifie pas le modèle économique.

**Composition de référence / cible à confronter au rendu :** un chapitre clair, titre de grande taille, simulateur et offre côte à côte (environ 55/45 ou proportions adaptées). Le résultat peut être un grand bloc contrasté prune ou violet à l'intérieur du simulateur. La carte tarifaire ne doit pas devenir une petite note marginale.

**Paramètres à préserver :**

1. Panier moyen HT.
2. Taux de marge sur les ventes.
3. Coût du cadeau par achat supplémentaire.
4. Autres coûts mensuels.

Conserver les quatre champs numériques et leurs quatre curseurs synchronisés, les valeurs initiales et la formule du produit. Le prix de référence et le montant d'abonnement proviennent des véritables sources, non des maquettes générées. Lorsque le simulateur reste une référence France, l'indiquer explicitement. Les prix de l'offre sont localisés selon les règles actuelles, y compris les informations HT/TTC applicables.

Le résultat doit expliquer « Votre seuil de rentabilité estimé », puis « X achats supplémentaires par mois pour couvrir vos coûts », en tenant compte du singulier/pluriel. Montrer la marge par achat supplémentaire après coût du cadeau, le montant mensuel à couvrir et l'explication dynamique déjà validée. Ne pas afficher un chiffre d'affaires garanti ni une estimation de revenu fondée sur un nombre de joueurs ou un taux de participation inventé.

**Exemple pédagogique, non source tarifaire :** avec un panier moyen de 35 €, un taux de marge de 60 %, un coût de cadeau par achat de 4 €, des autres coûts de 0 € et une hypothèse historique d'abonnement France de 20 € HT, la contribution par achat est de 17 € et le seuil d'achats entiers est de 2. Vérifier la formule actuelle et le prix réellement applicable avant de s'appuyer sur ce cas dans les tests. Conserver l'ensemble des cas limites, y compris saisie vide, marge non positive, décimales et valeurs hors plage du curseur.

**Tarification :** nom d'offre, prix, périodicité, prestations comprises, conditions de l'essai, absence d'engagement si applicable, coût des lots et impressions à la charge du commerçant, vrais liens et CTA. Aucune invention de tarif, remise, prix barré ou nouvelle offre. Conserver `#tarifs`, les destinations et le tracking.

**Mobile :** simulateur et résultat puis offre ; champs et curseurs accessibles, chiffres lisibles, absence de débordement et de confusion entre coût et revenu.

## 11. FAQ

**Objectif :** lever les freins avant l'inscription ; créer une pause graphique.

- Conserver les dix questions/réponses validées lors de la dernière recette, sous réserve d'évolutions réellement approuvées. L'état du contenu dans le code est la source de vérité.
- Titre éditorial du type « Tout savoir avant de vous lancer. » et courte introduction à gauche ; questions à droite sur desktop.
- Fond clair, séparateurs horizontaux simples, icônes plus/moins. Pas de dix cartes hautes indépendantes ni de fonds colorés inutiles.
- Conserver les éléments natifs `details`/`summary` lorsqu'ils sont la solution actuelle ; conserver le comportement d'ouverture et l'accessibilité.
- Ne pas raccourcir les précisions juridiques ou commerciales pour faire tenir la maquette.
- Conserver `#faq`, les vrais liens et la cohérence entre le contenu visible et le JSON-LD `FAQPage`. Ne pas créer un doublon de schéma.

## 12. CTA final

**Objectif :** créer un véritable point culminant, sans ajouter un nouveau concept commercial.

Conserver les textes validés du CTA final, notamment « Quel jeu allez-vous proposer à vos clients ? », ses deux CTA et la réassurance applicable. Préserver le traitement actuel et les motifs existants. Un nouveau traitement de VIS-38 doit faire l’objet d’un arbitrage et ne pas altérer les ressources historiques sans traçabilité.

Les dimensions déjà livrées priment ; un nouveau cadrage doit rester adaptable au contenu. Le bouton primaire se distingue par un contraste net. Pas de texte sur une zone trop texturée, pas d'illustration concurrente du CTA, pas de nouveaux chiffres ou promesses. Conserver l'inscription, le lien `#demo` et les attributions existantes, notamment celle du CTA final si elle est associée au footer.

## 13. Footer

Conserver le vrai logo, le texte de présentation, le contact, l'ensemble des liens et informations légales, les paramètres de confidentialité et la connexion. Le composant peut être partagé avec d'autres routes ; ne pas les modifier accidentellement. Privilégier un fond clair ou un contraste sobre après le chapitre final, quatre colonnes sur desktop si l'inventaire le permet, grille adaptée sur tablette/mobile. Aucun CTA promotionnel supplémentaire n'est nécessaire.

---


## 14. Finitions non autorisées automatiquement

Voir [08 — Décisions et traçabilité](08-design-decisions.md) pour la liste de propositions priorisées : CTA de conversion après la démo, finition des étapes, mise en scène de la visibilité locale, présentation des prix, hiérarchie marchande, choix des premiers modèles et preuves clients authentiques. Les propositions ne remplacent pas le rendu actuel.
