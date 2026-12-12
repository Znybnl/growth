# OKADO
# Spécification détaillée de la refonte graphique de la page d'accueil

**Version : 2.0 — Direction artistique et expérience visuelle**

**Base fonctionnelle :** PR #909  
**Périmètre :** page d'accueil marketing d'Okado  
**Statut :** spécification proposée pour validation  
**Objectif :** atteindre un niveau de finition graphique comparable aux grands logiciels SaaS.

---

# 1. Contexte et objectifs

## 1.1. Constat

La précédente refonte a permis d'améliorer :

- La proposition de valeur.
- La navigation.
- L'organisation des contenus.
- La démonstration interactive.
- La présentation des modèles.
- L'argumentation économique.
- Les parcours de conversion.
- Les performances techniques.
- L'instrumentation analytique.

Toutefois, la page reste principalement constituée d'une succession de composants relativement conventionnels.

Les principales insuffisances graphiques concernent :

- L'absence d'une direction artistique immédiatement reconnaissable.
- La répétition des compositions.
- La faible différenciation des sections.
- La multiplication des cartes bordées.
- La présence insuffisante des visuels produit.
- La réutilisation excessive des photographies.
- Les déséquilibres de certaines grilles.
- La hiérarchie typographique des sections secondaires.
- L'exploitation insuffisante de la largeur disponible.
- Le manque de mise en scène des bénéfices commerciaux.

La nouvelle intervention doit traiter ces problèmes comme un ensemble cohérent.

## 1.2. Positionnement recherché

Okado doit être perçu comme :

- Un logiciel professionnel.
- Une plateforme créative.
- Un outil simple à utiliser.
- Une solution accessible aux commerces indépendants.
- Une marque moderne, chaleureuse et identifiable.
- Un véritable outil de marketing et de fidélisation.

Okado ne doit pas être perçu comme :

- Un simple générateur de roues de la fortune.
- Une application de jeux d'argent.
- Un logiciel de casino.
- Un outil technique réservé aux spécialistes.
- Un site constitué de composants génériques.
- Une plateforme excessivement enfantine.

## 1.3. Références de conception

Les références sont utilisées pour leurs principes graphiques et non pour reproduire leur identité :

- **Typeform :** compositions éditoriales et mise en scène des interfaces.
- **Canva :** valorisation de la créativité et des modèles.
- **Shopify :** projection dans les usages commerciaux et photographie humaine.
- **Square :** simplicité, lisibilité et présentation des bénéfices marchands.

## 1.4. Périmètre à préserver

Conserver les acquis fonctionnels de la PR #909 :

- Navigation desktop et mobile.
- Moteur de démonstration.
- Six combinaisons secteur et mécanique.
- Galerie filtrable.
- Aperçu des modèles.
- Simulateur de rentabilité.
- Tarification localisée.
- Parcours d'inscription.
- Événements analytiques et attribution.
- Gestion du consentement.
- Métadonnées SEO.
- Données structurées.
- URLs et ancres existantes.
- Accessibilité des composants interactifs.

Ne pas reconstruire l'application ni modifier le moteur de jeu.

---

# 2. Découpage des chantiers

| Identifiant | Chantier | Priorité |
|---|---|---|
| DA-00 | Audit visuel et préparation des maquettes | P0 |
| DA-01 | Système de design et identité graphique | P0 |
| DA-02 | Header et réassurance | P1 |
| DA-03 | Hero et illustration signature | P0 |
| DA-04 | Bénéfices commerciaux | P1 |
| DA-05 | Fonctionnement illustré | P1 |
| DA-06 | Démonstration immersive | P0 |
| DA-07 | Galerie des modèles | P1 |
| DA-08 | Présentation de l'espace marchand | P0 |
| DA-09 | Bibliothèque des récompenses | P1 |
| DA-10 | Secteurs d'activité | P1 |
| DA-11 | Rentabilité et tarification | P1 |
| DA-12 | FAQ, CTA final et footer | P1 |
| DA-13 | Responsive et cohérence des transitions | P0 |
| DA-14 | Recette graphique et technique finale | P0 |

Les chantiers DA-00 et DA-01 doivent être validés avant d'engager les modifications des sections.

---

# 3. DA-00 — Audit visuel et préparation des maquettes

## 3.1. Objectif

Établir une référence visuelle précise de la page existante, puis définir la composition cible avant toute intervention importante dans le code.

## 3.2. Captures initiales

Produire des captures pleine page sans redimensionnement préalable aux largeurs suivantes :

- 1 920 px.
- 1 440 px.
- 1 280 px.
- 1 024 px.
- 768 px.
- 390 px.
- 320 px.

Produire également des captures individuelles de chaque section à 1 440 et 390 px.

Les captures doivent être réalisées après :

- Chargement des polices.
- Chargement et décodage des images.
- Stabilisation de la page.
- Gestion explicite de la bannière de consentement.

Conserver séparément les captures avec et sans bannière de consentement.

## 3.3. Maquettes cibles

Réaliser une maquette haute fidélité de la page entière :

- Desktop : 1 440 px.
- Tablette : 768 px.
- Mobile : 390 px.

La maquette doit présenter les véritables textes, les véritables ressources Okado et les compositions graphiques prévues.

Les visuels encore indisponibles doivent être clairement identifiés comme provisoires.

## 3.4. Livrables

- Captures de référence.
- Maquette desktop.
- Maquette mobile.
- Maquette tablette.
- Inventaire des ressources graphiques.
- Liste des ressources manquantes.
- Plan des compositions par section.

## 3.5. Critère de validation

La direction artistique de l'ensemble de la page doit être approuvée avant de lancer les développements graphiques majeurs.

---

# 4. DA-01 — Système de design et identité graphique

## 4.1. Concept artistique

### Le jeu au service du commerce

La direction artistique doit associer deux univers :

**L'univers professionnel :**

- Clarté.
- Organisation.
- Maîtrise.
- Confiance.
- Simplicité.

**L'univers ludique :**

- Surprise.
- Créativité.
- Mouvement.
- Récompense.
- Couleurs.

L'équilibre doit rester celui d'un logiciel professionnel proposant des expériences ludiques.

Le site marketing doit être élégant et relativement sobre. Les jeux présentés peuvent être davantage expressifs.

## 4.2. Palette principale

Conserver le violet historique d'Okado.

| Token proposé | Couleur | Utilisation |
|---|---|---|
| `brand-primary` | #6C00F6 | CTA, liens, accents |
| `brand-primary-hover` | #5700CE | Survol des actions |
| `brand-ink` | #24142A | Titres et texte principal |
| `brand-dark` | #302039 | Sections immersives |
| `brand-lavender` | #F4ECFF | Fonds de mise en scène |
| `brand-lavender-strong` | #E9D8F9 | Motifs et compositions |
| `brand-cream` | #FFFCF9 | Fond principal |
| `brand-white` | #FFFFFF | Interfaces et respiration |
| `text-secondary` | #645D69 | Textes secondaires |
| `border-subtle` | #E8DFEA | Séparations nécessaires |
| `accent-gold` | #D8B875 | Surprise et récompense |
| `status-success` | #28765B | Confirmation et succès |

Les couleurs secondaires doivent rester minoritaires.

Ne pas utiliser systématiquement des fonds dégradés, des halos lumineux ou des effets de transparence.

Les contrastes doivent être vérifiés pour chaque association de texte et de fond.

## 4.3. Typographie

Conserver initialement la police actuelle afin de limiter les régressions et les chargements supplémentaires.

Étudier Manrope comme éventuelle police de titre, uniquement si les maquettes démontrent une amélioration réelle.

| Élément | Desktop | Tablette | Mobile |
|---|---|---|---|
| H1 | 64–80 px | 48–56 px | 36–42 px |
| H2 majeur | 48–56 px | 38–46 px | 30–36 px |
| H2 secondaire | 36–44 px | 32–38 px | 28–32 px |
| H3 principal | 24–28 px | 22–26 px | 20–24 px |
| H3 de carte | 20–24 px | 20–22 px | 18–22 px |
| Introduction | 18–20 px | 17–19 px | 16–18 px |
| Texte courant | 16–18 px | 16 px | 16 px |
| Texte secondaire | 14–15 px | 14 px | 14 px |
| Surtitre | 12–13 px | 12 px | 11–12 px |
| CTA | 16 px | 16 px | 16 px |

Interlignes recommandés :

- H1 : 1,02 à 1,12.
- H2 : 1,10 à 1,20.
- H3 : 1,20 à 1,35.
- Texte : 1,55 à 1,75.

Les titres doivent présenter des coupures de ligne maîtrisées.

Éviter les mots isolés sur la dernière ligne lorsque cela nuit à la composition.

## 4.4. Grille et largeur des contenus

Créer trois types de conteneurs.

| Conteneur | Largeur maximale |
|---|---|
| Immersif | 1 440 px |
| Standard | 1 280 px |
| Éditorial | 800–860 px |

Grille :

- Desktop : 12 colonnes.
- Tablette : 8 colonnes.
- Mobile : 4 colonnes.

Espacement entre colonnes :

- Desktop : 24 à 32 px.
- Tablette : 20 à 24 px.
- Mobile : 12 à 16 px.

Marges latérales :

- Grands écrans : 64 à 80 px.
- Tablettes : 24 à 40 px.
- Mobiles : 16 à 20 px.

## 4.5. Espacements verticaux

Définir une échelle commune :

4, 8, 12, 16, 24, 32, 48, 64, 80, 96, 120 et 144 px.

Espacements recommandés :

- Chapitre majeur : 96 à 120 px sur desktop.
- Section secondaire : 64 à 80 px.
- Transition entre deux compositions liées : 32 à 48 px.
- Section mobile : 48 à 64 px.

Ne pas appliquer mécaniquement le même espacement à toutes les sections.

## 4.6. Bordures et arrondis

| Composant | Arrondi recommandé |
|---|---|
| Bouton | 10–14 px |
| Contrôle interactif | 8–12 px |
| Carte standard | 16–20 px |
| Composition majeure | 24–32 px |
| Smartphone | Selon le mockup réel |
| Badge | Arrondi complet si pertinent |

Supprimer les bordures autour des contenus qui n'en ont pas besoin.

Éviter les cartes imbriquées dans d'autres cartes sans justification.

Les ombres doivent servir à représenter une profondeur réelle et non à décorer systématiquement les composants.

## 4.7. Signature graphique

Créer quatre motifs vectoriels propres à Okado.

### VIS-01 — Motif de roue

Composition de cercles concentriques et de segments rappelant la roue de la fortune.

- Format : SVG.
- Déclinaisons : violet, lavande, blanc.
- Usage : Hero, démonstration et transitions.
- Style : géométrique, sobre, sans effet casino.

### VIS-02 — Motif de surprise

Étoile graphique à quatre branches, inspirée de la révélation d'un cadeau.

- Format : SVG.
- Déclinaisons : violet et champagne.
- Usage : Hero, récompenses, CTA final.
- Nombre d'occurrences limité.

### VIS-03 — Motif de parcours

Courbe ou trajectoire évoquant le passage du QR code au cadeau.

- Format : SVG.
- Trait fin.
- Usage : fonctionnement et démonstration.
- Peut relier plusieurs éléments visuels.

### VIS-04 — Collection d'icônes

Créer ou sélectionner un ensemble cohérent d'icônes :

- Jeu.
- Personnalisation.
- QR code.
- Récompense.
- Contact.
- Statistiques.
- Validation.
- Commerce.

Utiliser une épaisseur de trait et un style homogènes.

Privilégier la bibliothèque d'icônes existante.

## 4.8. Motion design

Les animations doivent être discrètes et intentionnelles.

Autorisées :

- Apparition douce d'un élément.
- Transition de modèle.
- Animation de la roue.
- Confirmation de gain.
- État de survol.
- Transition entre deux mécaniques.

Durée habituelle : 150 à 350 ms.

Éviter :

- Défilement forcé.
- Parallaxe systématique.
- Animations infinies.
- Confettis permanents.
- Effets de zoom importants.

Respecter `prefers-reduced-motion`.

---

# 5. DA-02 — Header et réassurance

## 5.1. Objectif

Alléger la partie supérieure de la page et laisser au Hero suffisamment d'espace pour produire une première impression forte.

## 5.2. Header desktop

Composition sur une ligne :

- Logo à gauche.
- Navigation principale au centre.
- Connexion et CTA à droite.

Hauteur cible : 72 à 80 px.

Largeur : conteneur standard ou alignement avec le Hero.

Fond blanc ou crème.

La séparation inférieure doit être discrète.

Conserver les fonctionnalités de navigation existantes.

## 5.3. Contenus

Navigation recommandée :

- Fonctionnalités.
- Comment ça marche.
- Votre métier.
- Tarifs.

Actions secondaires :

- Connexion.
- Essai gratuit.

Ne pas supprimer les destinations existantes : les regrouper dans les menus si nécessaire.

## 5.4. Bandeau promotionnel

Le bandeau promotionnel supérieur doit être supprimé lorsqu'il répète uniquement les informations présentes sous le Hero.

Il peut être réactivé lors d'une campagne réelle ou d'une annonce importante.

Ne pas remplacer le bandeau par une nouvelle promotion artificielle.

## 5.5. Header mobile

Afficher :

- Logo.
- CTA Essai gratuit.
- Bouton de menu.

Le menu doit conserver :

- La fermeture par Échap.
- La navigation clavier.
- La gestion du focus.
- Les zones tactiles confortables.

## 5.6. Réassurance sous le Hero

Afficher une ligne compacte :

« 30 jours gratuits · Sans carte bancaire · Sans engagement »

Les informations suivantes doivent être présentes à proximité, sans créer un second grand bloc vertical :

- Aucune application à installer pour les joueurs.
- Récompenses et conditions définies par le commerçant.

Sur mobile, utiliser deux lignes compactes plutôt que trois cartes empilées.

## 5.7. Recette

- Header visuellement léger.
- Aucun CTA masqué.
- Pas de répétition excessive des conditions de l'essai.
- Menus entièrement fonctionnels.
- Absence de débordement à 320 px.

---

# 6. DA-03 — Hero et illustration signature

## 6.1. Objectif

Créer une première impression immédiatement identifiable comme Okado.

Le visiteur doit comprendre en quelques secondes :

- Ce que propose Okado.
- À qui le logiciel s'adresse.
- Comment les clients jouent.
- Pourquoi le commerçant pourrait l'utiliser.

## 6.2. Contenus

Surtitre :

Le marketing ludique des commerces de proximité.

H1 à conserver :

**Faites jouer vos clients. Donnez-leur envie de revenir.**

Sous-titre recommandé :

Créez des roues de la fortune et des tickets à gratter à votre image. Transformez un simple QR code en expérience ludique pour vos clients.

CTA principal :

Créer mon premier jeu.

CTA secondaire :

Tester un jeu.

Réassurance :

30 jours gratuits · Sans carte bancaire · Sans engagement.

## 6.3. Composition desktop

Utiliser une composition asymétrique :

- Colonne éditoriale : environ 45 %.
- Composition visuelle : environ 55 %.

Largeur maximale : 1 280 à 1 440 px.

Hauteur cible du Hero : environ 560 à 680 px hors navigation, à adapter aux textes et aux écrans.

Ne pas imposer une hauteur fixe qui pourrait provoquer un recadrage des contenus.

Le texte doit être aligné verticalement avec le centre optique du visuel.

Le CTA principal et le CTA secondaire doivent rester proches.

La composition visuelle ne doit pas être enfermée dans une simple photographie rectangulaire.

Elle doit associer plusieurs éléments dans une scène cohérente.

## 6.4. Visuels à produire

### VIS-05 — Composition principale du Hero

**Concept :** du QR code au cadeau.

La composition doit comporter :

1. Une affiche QR code.
2. Un smartphone affichant un véritable jeu Okado.
3. Une confirmation de gain.
4. Un motif graphique de roue ou de surprise.
5. Éventuellement un détail photographique de commerce.

Hiérarchie :

- Smartphone : élément dominant.
- Affiche : élément secondaire.
- Confirmation : élément de résultat.
- Motif graphique : arrière-plan.

L'ensemble doit raconter une seule histoire.

Style :

- Premium.
- Chaleureux.
- Contemporain.
- Décor relativement épuré.
- Ombres légères et cohérentes.
- Éclairage doux.

Format source : environ 1 600 × 1 400 px si une composition bitmap est nécessaire.

Préférer une composition HTML/CSS utilisant plusieurs ressources optimisées lorsque cela permet un meilleur responsive.

### VIS-06 — Affiche QR code

Utiliser une véritable affiche générée par Okado.

Exemple de commerce fictif : Le Bistro.

Caractéristiques :

- Format A5.
- Impression de qualité.
- Typographie lisible.
- Véritable rendu du produit.
- Perspective légère.
- Position stable.

Ne pas demander à une IA générative de recréer un QR code fonctionnel.

Si le QR code est visible et scannable, il doit pointer vers une destination de démonstration contrôlée, jamais vers un véritable jeu d'un commerçant sans autorisation.

### VIS-07 — Smartphone roue de la fortune

Utiliser une véritable capture de jeu Okado.

Présenter :

- Logo fictif du commerce.
- Titre du jeu.
- Roue lisible.
- Bouton Jouer.

Format source : résolution native du mobile.

Le smartphone doit être suffisamment grand pour que la mécanique soit identifiable sans agrandissement.

Largeur visuelle indicative : 230 à 280 px sur desktop.

### VIS-08 — Smartphone ticket à gratter

Préparer un second état de la composition principale.

Utiliser un véritable ticket Okado.

Le ticket peut remplacer la roue dans le même emplacement, via une transition ou un choix explicite.

Ne pas afficher systématiquement deux petits smartphones superposés.

Le visuel statique initial peut privilégier la roue, tout en laissant découvrir le ticket.

### VIS-09 — Confirmation de gain

Utiliser une véritable capture recadrée de l'interface de confirmation.

Exemple fictif :

« Bravo ! Vous avez gagné un café offert. »

Le gain et le modèle doivent correspondre à la roue ou au ticket présenté.

Dimensions indicatives : 200 à 280 px de largeur.

Ne pas inventer d'interface ou de fonctionnalité.

Cette carte doit rester suffisamment lisible sur mobile.

## 6.5. Direction photographique éventuelle

Si une photographie est conservée dans le Hero :

- Éviter les arrière-plans trop détaillés.
- Utiliser un comptoir en lumière naturelle.
- Prévoir un espace libre autour de l'affiche.
- Limiter le nombre d'objets décoratifs.
- Éviter toute confusion entre les interfaces physiques et numériques.

## 6.6. Mobile

Ordre :

1. Surtitre.
2. H1.
3. Sous-titre.
4. CTA principal.
5. CTA secondaire.
6. Réassurance.
7. Composition visuelle.

Le visuel doit être recomposé spécifiquement pour le mobile.

Ne pas simplement réduire l'intégralité de la composition desktop.

Prévoir :

- Un smartphone principal.
- Une affiche secondaire partiellement visible.
- Une confirmation de gain compacte.
- Un fond graphique simple.

## 6.7. Critères de recette

- Produit identifiable immédiatement.
- Aucune superposition gênante.
- H1 correctement réparti.
- CTA visible sans défilement excessif.
- Visuel distinct de ceux des sections suivantes.
- Aucun texte marketing important intégré dans une image.
- Aucun faux QR fonctionnel.
- Aucune régression significative du LCP.

---

# 7. DA-04 — Bénéfices commerciaux

## 7.1. Objectif

Faire comprendre les bénéfices concrets d'Okado, plutôt que présenter une succession de fonctionnalités.

## 7.2. Titre

**Bien plus qu'un jeu. Un atout pour votre commerce.**

Introduction :

Créez des expériences qui donnent envie de revenir, animent votre établissement et renforcent votre relation client.

## 7.3. Composition desktop

Créer une grille éditoriale asymétrique.

- Carte principale : fidélisation, environ 55 à 60 % de la largeur.
- Deux compositions secondaires superposées : animation et relation client.

La carte fidélisation doit être visuellement dominante.

Les compositions ne doivent pas toutes reprendre la structure photographie, titre et paragraphe sur fond blanc.

Prévoir un fond propre à chaque bénéfice :

- Fidélisation : lavande.
- Animation : crème chaleureuse.
- Relation client : blanc ou lavande léger.

## 7.4. Bénéfice 1 — Fidélisez vos clients

Titre :

Donnez-leur envie de revenir.

Texte :

Offrez des récompenses à utiliser lors d'une prochaine visite, selon les conditions que vous choisissez.

### VIS-10 — Remise d'une récompense

Photographie éditoriale.

Scène :

Un commerçant remet un café, un produit ou une récompense à un client.

Direction :

- Interaction naturelle.
- Client et commerçant visibles.
- Expressions spontanées.
- Lumière chaude et naturelle.
- Récompense clairement identifiable.
- Aucun personnage regardant artificiellement l'objectif.

Format : 4:3 ou 4:5.

Résolution source recommandée : 1 200 × 1 500 px.

Cette photographie doit être différente de la scène du Hero.

## 7.5. Bénéfice 2 — Animez votre commerce

Titre :

Transformez une visite en expérience.

Texte :

Proposez une animation personnalisée, directement accessible depuis le téléphone de vos clients.

### VIS-11 — Client en train de jouer

Scène :

Une personne utilise son smartphone dans un commerce.

Composition :

- Téléphone visible au premier plan.
- Véritable jeu Okado intégré à l'écran.
- Environnement de boutique en arrière-plan.
- Profondeur de champ naturelle.

Format : 16:10.

Résolution source recommandée : 1 200 × 750 px.

Éviter les photomontages dans lesquels l'écran est orienté de manière irréaliste.

## 7.6. Bénéfice 3 — Développez votre relation client

Titre :

Gardez le lien avec vos clients.

Texte :

Recueillez les contacts des personnes qui souhaitent recevoir vos offres.

Mention secondaire :

Le consentement marketing est facultatif et ne conditionne ni le jeu ni le gain.

### VIS-12 — Relation client

Créer une composition utilisant un véritable extrait de l'interface Okado.

Présenter :

- Liste de contacts anonymisés ou fictifs.
- Informations effectivement disponibles.
- État de consentement, si présent dans l'interface.

Format : 16:10.

Ne pas illustrer une fonctionnalité d'envoi de campagne marketing si celle-ci n'est pas proposée par Okado.

## 7.7. Responsive

Tablette :

- Carte principale pleine largeur.
- Deux cartes secondaires côte à côte.

Mobile :

- Trois compositions empilées.
- Visuels de hauteur maîtrisée.
- Titres clairement lisibles.
- Descriptions courtes.

## 7.8. Recette

- Hiérarchie visuelle évidente.
- Trois bénéfices reconnaissables.
- Aucun visuel dupliqué avec le Hero.
- Aucun faux témoignage.
- Consentement clairement expliqué.

---

# 8. DA-05 — Fonctionnement illustré

## 8.1. Objectif

Expliquer le fonctionnement d'Okado principalement par le visuel.

Remplacer la grande photographie accompagnée d'une liste textuelle par un véritable parcours produit.

## 8.2. Titre

**Votre premier jeu en quatre étapes.**

Introduction :

Créez votre jeu, affichez votre QR code et proposez une nouvelle expérience à vos clients.

## 8.3. Composition desktop

Quatre étapes alignées horizontalement.

Chaque étape comporte :

- Un numéro.
- Un visuel.
- Un titre.
- Une description courte.

Un motif de parcours peut relier discrètement les quatre étapes.

Les visuels doivent disposer d'une hauteur optique comparable.

Ne pas enfermer systématiquement les quatre étapes dans des cartes blanches bordées.

## 8.4. Étape 1 — Créez votre jeu

Texte :

Choisissez un modèle, personnalisez-le et définissez vos récompenses.

### VIS-13 — Éditeur de jeu

Capture authentique de l'éditeur Okado.

Recadrer autour :

- Du modèle sélectionné.
- Des paramètres de personnalisation.
- De l'aperçu du jeu.

Ne pas montrer l'intégralité d'un écran si les informations deviennent illisibles.

Format : 4:3.

## 8.5. Étape 2 — Affichez votre QR code

Texte :

Téléchargez votre affiche ou votre QR code et installez-le dans votre établissement.

### VIS-14 — Affiche et supports

Composition graphique présentant :

- Affiche A4.
- Affiche A5.
- QR code seul.

Utiliser les véritables exports disponibles.

Fond crème ou lavande.

Format : 4:3.

Cette composition doit être différente de la photographie utilisée dans le Hero.

## 8.6. Étape 3 — Vos clients jouent

Texte :

Ils scannent votre QR code et jouent directement depuis leur téléphone, sans application.

### VIS-15 — Jeu sur téléphone

Mockup d'un smartphone avec un véritable ticket à gratter ou une roue.

Présenter une mécanique différente de celle utilisée par défaut dans le Hero.

Format : 4:3 pour la composition globale.

Le smartphone doit rester vertical et conserver ses proportions natives.

## 8.7. Étape 4 — Donnez-leur envie de revenir

Texte :

Vos gagnants découvrent leur récompense et peuvent la récupérer selon vos conditions.

### VIS-16 — Gain et récupération

Composition réunissant :

- Une confirmation de gain.
- Un extrait de l'e-mail de gain.
- Un élément de récupération par QR code.

Utiliser des données fictives.

Ne pas présenter un retrait comme une preuve de vente additionnelle.

Format : 4:3.

## 8.8. CTA

Sous les quatre étapes :

Créer mon premier jeu.

Conserver l'accès vers les explications détaillées concernant les affiches et la validation des gains.

## 8.9. Responsive

- Desktop : quatre colonnes.
- Tablette : deux colonnes.
- Mobile : parcours vertical compact.

Sur mobile, les visuels peuvent être placés alternativement à côté des textes lorsque la largeur le permet.

## 8.10. Recette

Le fonctionnement doit pouvoir être compris par un visiteur qui regarde uniquement les quatre illustrations et leurs titres.

---

# 9. DA-06 — Démonstration immersive

## 9.1. Objectif

Faire de la démonstration interactive un moment fort de la page.

Corriger le déséquilibre actuel entre le smartphone et le panneau d'explication insuffisamment occupé.

## 9.2. Titre

**À vous de jouer !**

Introduction :

Découvrez l'expérience que vous pourriez proposer à vos clients.

## 9.3. Composition desktop

Créer une grande section immersive sur fond lavande ou sur un fond de marque plus affirmé.

Largeur : 1 280 px environ.

Organisation en deux zones :

**Zone de sélection : 35 à 40 %.**

Contient :

- Titre.
- Introduction.
- Sélection du secteur.
- Sélection de la mécanique.
- Explications contextuelles.

**Zone de jeu : 60 à 65 %.**

Contient :

- Smartphone interactif.
- Fond graphique.
- Éventuelle confirmation de gain.
- CTA après finalisation.

Ne plus conserver un panneau blanc occupant plus de la moitié de la surface sans contenu suffisant.

## 9.4. Sélecteur de secteur

Trois choix :

- Restaurants & cafés.
- Beauté & bien-être.
- Boutiques & commerces.

Chaque choix peut utiliser :

- Une petite icône.
- Un nom.
- Un état actif clairement identifiable.

Les choix doivent être alignés et présenter une hauteur cohérente.

## 9.5. Sélecteur de mécanique

Deux choix :

- Roue de la fortune.
- Ticket à gratter.

Utiliser un contrôle segmenté cohérent avec le système de design.

Conserver le comportement indépendant du secteur.

## 9.6. VIS-17 — Fond graphique de démonstration

Créer une composition vectorielle utilisant :

- Le motif de roue.
- Des cercles concentriques.
- Une étoile de surprise.
- Un fond uni ou légèrement nuancé.

Le fond doit mettre en valeur le smartphone sans gêner sa lisibilité.

Ne pas utiliser une photographie derrière le téléphone dans cette section.

Déclinaisons possibles selon le secteur :

- Restaurant : crème et champagne.
- Beauté : rose poudré.
- Commerce : lavande et prune.

Les déclinaisons sectorielles doivent rester compatibles avec l'identité Okado.

## 9.7. VIS-18 — Smartphone interactif

Conserver le véritable composant de démonstration.

Largeur desktop cible : 300 à 340 px.

Préserver :

- Les six combinaisons.
- Les lots spécifiques aux secteurs.
- Le jeu accessible au clavier.
- L'alternative au grattage.
- La confirmation.
- L'aperçu de l'e-mail.
- Le redémarrage.
- Les événements analytiques.
- Les mentions de simulation.

Ne pas remplacer le composant par une vidéo ou une image.

## 9.8. VIS-19 — Carte de conversion après le gain

Lorsque la démonstration est terminée, afficher une composition contextuelle.

Titre :

Imaginez cette expérience avec votre propre marque.

Texte :

Personnalisez votre jeu, choisissez vos cadeaux et préparez votre affiche QR code.

CTA :

Créer un jeu comme celui-ci.

La carte peut apparaître à côté du smartphone sans masquer le jeu.

Réserver son espace ou gérer la transition de façon à éviter un déplacement brutal de la page.

## 9.9. Mobile

Ordre :

1. Titre.
2. Introduction.
3. Sélecteur du secteur.
4. Sélecteur de mécanique.
5. Jeu interactif.
6. CTA contextuel après le gain.
7. Redémarrage et mentions.

Le smartphone ne doit pas nécessiter de défilement horizontal.

Ne pas imbriquer inutilement plusieurs conteneurs scrollables.

## 9.10. Recette

Tester intégralement les six combinaisons.

Vérifier :

- Cohérence des thèmes.
- Taille du jeu.
- Lisibilité des commandes.
- Absence de vide disproportionné.
- Apparition du CTA.
- Absence de déplacement gênant.
- Navigation clavier.
- Conservation de l'instrumentation.

---

# 10. DA-07 — Galerie des modèles

## 10.1. Objectif

Faire de la galerie une véritable vitrine créative, comparable à l'approche utilisée par les plateformes de création graphique.

## 10.2. Titre

**Un jeu aussi unique que votre commerce.**

Introduction :

Choisissez votre univers graphique, ajoutez votre logo et personnalisez vos récompenses.

## 10.3. Composition

Conserver quatre modèles permanents.

- Nude Élégance.
- Classique.
- Beauty Pop.
- Confetti.

Conserver les filtres.

Sur desktop, afficher quatre cartes suffisamment larges.

Augmenter la largeur visuelle des jeux par rapport à la version actuelle.

Cible indicative : 180 à 210 px pour un aperçu complet sur grand écran, à ajuster selon la taille de la carte.

Ne pas conserver les règles de dimensionnement héritées de l'ancienne galerie à six colonnes.

## 10.4. VIS-20 — Nude Élégance

Utiliser la véritable ressource Okado.

Type : ticket à gratter.

Direction de présentation :

- Fond beige rosé.
- Contraste doux.
- Univers élégant.
- Aucun élément décoratif superflu.

## 10.5. VIS-21 — Classique

Type : roue de la fortune.

Direction :

- Fond crème et champagne.
- Univers chaleureux de restauration.
- Roue immédiatement reconnaissable.

## 10.6. VIS-22 — Beauty Pop

Type : roue de la fortune.

Direction :

- Fond rose poudré.
- Présentation plus expressive.
- Mise en valeur des couleurs du jeu.

## 10.7. VIS-23 — Confetti

Type : ticket à gratter.

Direction :

- Fond lavande.
- Univers commerce et cadeaux.
- Composition dynamique, mais maîtrisée.

## 10.8. Traitement commun des modèles

Tous les aperçus doivent présenter :

- Une taille optique cohérente.
- Un cadrage maîtrisé.
- Des proportions respectées.
- Une profondeur graphique comparable.

Deux traitements possibles :

1. Smartphone complet agrandi.
2. Aperçu éditorial recadré sur la mécanique, associé à un agrandissement complet accessible.

Le second traitement ne doit pas masquer les éléments nécessaires à la compréhension du modèle.

Ne pas créer de nouvelles interfaces fictives à la place des modèles existants.

## 10.9. Informations et interactions

Sous chaque modèle :

- Nom.
- Type de jeu.
- Action Voir le modèle.

Au survol :

- Variation discrète de profondeur ou de position.
- Aucun zoom important.

Conserver l'agrandissement et le CTA « Créer mon jeu ».

Utiliser « Utiliser ce modèle » uniquement si le modèle est effectivement transmis au parcours de création.

Conserver l'attribution analytique.

## 10.10. Sélection saisonnière

L'issue #913 peut être traitée après la mise en place de la nouvelle composition.

Les modèles saisonniers doivent remplacer des modèles existants sans déséquilibrer la galerie.

Éviter de mélanger des campagnes saisonnières incohérentes avec la période.

## 10.11. Responsive

- Desktop : quatre colonnes.
- Tablette : deux à quatre selon la largeur disponible.
- Mobile : deux colonnes.
- À 320 px : adapter les aperçus sans rendre les jeux illisibles.

## 10.12. Recette

- Les jeux dominent visuellement les cartes.
- Les quatre univers sont différenciés.
- Les filtres fonctionnent.
- Les modales restent accessibles.
- Les CTA restent instrumentés.
- Aucun effet de galerie vide ou sous-dimensionnée.

---

# 11. DA-08 — Présentation de l'espace marchand

## 11.1. Objectif

Présenter Okado comme une plateforme logicielle complète.

Cette section constitue le principal chantier de mise en scène du produit.

Elle doit intégrer les ressources authentiques prévues dans l'issue #910.

## 11.2. Titre

**Toute votre opération, sous contrôle.**

Introduction :

Créez, personnalisez, publiez et suivez vos jeux depuis un seul espace.

## 11.3. Composition générale

Créer une section immersive sur fond prune #302039.

Concevoir une Bento Grid à dimensions explicites.

Ne pas utiliser une grille automatique de cinq cartes identiques susceptible de produire une dernière carte isolée.

La section doit présenter six fonctionnalités dans des compositions de tailles différentes.

## 11.4. Organisation desktop

Grille de 12 colonnes.

Première rangée :

- Tableau de bord : 8 colonnes.
- Éditeur : 4 colonnes.

Deuxième rangée :

- Récompenses : 4 colonnes.
- Affiches : 4 colonnes.
- Suivi des gains : 4 colonnes.

Troisième rangée :

- Contacts et consentements : 12 colonnes.

Adapter les hauteurs aux captures réelles.

Les cartes doivent présenter une cohérence de composition sans être strictement identiques.

## 11.5. Carte 1 — Tableau de bord

Titre :

Suivez vos performances.

Texte :

Retrouvez les scans, participations et gains de vos jeux.

### VIS-24 — Capture du tableau de bord

Utiliser la véritable capture existante ou produire une version actualisée.

Sélectionner un écran lisible présentant :

- Les principaux indicateurs.
- Les jeux.
- Leurs résultats.

Recadrer les marges inutiles.

Format : 16:10.

Résolution source recommandée : au moins 1 600 px de largeur.

Ne pas ajouter de courbes ou de statistiques inexistantes.

Identifier les données fictives.

La capture doit constituer le visuel dominant de toute la section.

## 11.6. Carte 2 — Personnalisation

Titre :

Créez un jeu à votre image.

Texte :

Personnalisez votre modèle avec les options réellement disponibles.

### VIS-25 — Éditeur et personnalisation

Capture recadrée de l'éditeur.

Faire apparaître :

- Aperçu du jeu.
- Logo.
- Paramètres visuels.
- Couleurs ou fonds, selon le modèle.

Format : 4:5 ou 4:3.

Fond de carte lavande.

Il ne faut pas réutiliser exactement le même recadrage que dans l'étape de fonctionnement.

## 11.7. Carte 3 — Récompenses

Titre :

Maîtrisez vos cadeaux.

Texte :

Définissez vos lots, leurs probabilités, leurs coûts estimés et leurs stocks.

### VIS-26 — Configuration des lots

Capture authentique d'une configuration de récompenses.

Préparer un exemple fictif cohérent :

- Café offert.
- Dessert offert.
- Réduction.
- Probabilités réellement configurées.
- Conditions et quantités compatibles avec le moteur.

Ne pas inventer de champs ou de règles.

Format : 4:3.

Mettre l'accent sur les éléments de configuration les plus compréhensibles.

## 11.8. Carte 4 — Affiches et QR codes

Titre :

Prêt à afficher.

Texte :

Téléchargez vos supports personnalisés en A4, A5 ou au format QR code.

### VIS-27 — Générateur d'affiches

Utiliser une véritable capture de l'interface de génération ou d'export des affiches.

Associer éventuellement un aperçu de l'affiche produite.

Format : 4:3.

Ne pas afficher uniquement une photographie d'un comptoir.

Cette carte doit présenter la fonctionnalité du logiciel.

## 11.9. Carte 5 — Suivi des gains

Titre :

Gardez le contrôle sur les retraits.

Texte :

Consultez les gains attribués et vérifiez les récompenses déjà récupérées.

### VIS-28 — Gestion des gains

Capture authentique de l'interface correspondante.

Présenter :

- Des gains fictifs.
- Les statuts réellement disponibles.
- Les éléments de validation.
- Éventuellement le parcours de récupération.

Format : 4:3.

Ne pas inventer un statut ou un système de validation différent de celui d'Okado.

## 11.10. Carte 6 — Contacts et consentements

Titre :

Gardez le lien avec vos clients.

Texte :

Consultez les contacts recueillis selon vos réglages et leurs consentements.

### VIS-29 — Liste des contacts

Utiliser une véritable interface Okado.

Les données doivent être anonymisées ou entièrement fictives.

Présenter les informations réellement disponibles.

Format : 16:7 ou 16:9.

Composition horizontale.

À gauche : contenu éditorial.

À droite : interface.

Ne pas suggérer l'existence d'un CRM ou d'un outil de campagne marketing si ces capacités ne sont pas proposées.

## 11.11. Style des cartes

Utiliser une alternance maîtrisée :

- Blanc.
- Crème.
- Lavande.
- Variantes de prune.

Les interfaces doivent rester visuellement distinctes de leur fond.

Prévoir :

- Padding de 24 à 32 px.
- Titres de 22 à 28 px.
- Descriptions de 15 à 16 px.
- Recadrages précis.
- Ombres légères.
- Arrondis de 20 à 24 px.

## 11.12. Responsive

Tablette :

- Tableau de bord pleine largeur.
- Deux cartes par rangée lorsque possible.

Mobile :

- Une carte par rangée.
- Captures recadrées spécifiquement pour la lisibilité.
- Pas de réduction excessive des interfaces complètes.

## 11.13. Recette

- Aucune carte orpheline.
- Chaque carte dispose d'un visuel significatif.
- Toutes les interfaces sont authentiques.
- Les données personnelles sont absentes.
- Les données fictives sont identifiées.
- Les fonctionnalités sont correctement représentées.
- Les textes restent lisibles sur fond sombre.

---

# 12. DA-09 — Récompenses

## 12.1. Objectif

Présenter les récompenses comme un bénéfice commercial et non uniquement comme des paramètres de configuration.

## 12.2. Titre

**Votre budget, vos règles.**

Introduction :

Offrez des cadeaux qui ont du sens pour vos clients et dont vous maîtrisez les conditions.

## 12.3. Composition

Prévoir deux niveaux de lecture.

Premier niveau :

- Trois exemples de récompenses.
- Photographies attractives.
- Bénéfice commercial associé.

Second niveau :

- Bibliothèque interactive existante.
- Probabilités.
- Coûts estimés.
- Stocks.
- Conditions.

Conserver l'intégralité de la fonctionnalité.

Les détails peuvent être présentés dans un panneau secondaire ou un accordéon explicite, sans les rendre difficilement accessibles.

## 12.4. VIS-30 — Récompense restauration

Photographie d'un café ou d'un dessert.

Style :

- Vaisselle contemporaine.
- Lumière naturelle.
- Fond épuré.
- Produit identifiable.

Format : 4:3 ou carré.

Exemple de texte :

Un café offert lors d'une prochaine visite.

## 12.5. VIS-31 — Récompense beauté

Photographie d'une prestation, d'un soin ou d'un complément de manucure.

Style :

- Professionnel.
- Élégant.
- Lumière douce.
- Couleurs naturelles.

Format : 4:3 ou carré.

Exemple :

Un complément de prestation offert selon vos conditions.

## 12.6. VIS-32 — Récompense commerce

Photographie d'un petit produit découverte ou d'un cadeau soigneusement présenté.

Style :

- Produit réel.
- Décor sobre.
- Palette harmonisée.
- Pas de rubans ou d'accessoires excessifs.

Format : 4:3 ou carré.

Exemple :

Un produit découverte lors d'un prochain achat.

## 12.7. Bibliothèque interactive

Conserver les données existantes.

Revoir la présentation :

- Libellés plus lisibles.
- Coûts et probabilités correctement hiérarchisés.
- Sélecteur de métier cohérent.
- Conditions visibles.
- États actifs harmonisés.

Préciser que les exemples sont indicatifs et modifiables.

## 12.8. Recette

Le visiteur doit d'abord comprendre ce qu'il peut offrir, puis comment il peut maîtriser les coûts.

---

# 13. DA-10 — Secteurs d'activité

## 13.1. Objectif

Permettre à chaque commerçant de se reconnaître immédiatement.

## 13.2. Titre

**Pensé pour votre activité.**

## 13.3. Composition

Trois compositions éditoriales.

Abandonner, lorsque cela est possible, les cartes blanches entièrement bordées.

Préférer :

- Grande photographie.
- Titre placé sous la photographie.
- Description courte.
- Lien vers le métier.

Les photographies doivent partager la même direction artistique.

## 13.4. VIS-33 — Restaurants et cafés

Scène :

Un café ou restaurant indépendant en activité.

Éléments possibles :

- Comptoir.
- Barista ou restaurateur.
- Quelques clients.
- Mobilier contemporain.

Éviter une photographie trop luxueuse qui ne représenterait pas les commerces de proximité.

Format : 4:5.

Titre :

Restaurants & cafés.

Lien :

Découvrir les usages en restauration.

Conserver la destination existante.

## 13.5. VIS-34 — Beauté et bien-être

Scène :

Un institut de beauté, salon ou espace de soin.

Éléments :

- Professionnel en activité.
- Matériel discret.
- Décor lumineux.
- Ambiance accueillante.

Format : 4:5.

Titre :

Beauté & bien-être.

Lien :

Découvrir les usages en institut.

## 13.6. VIS-35 — Boutiques et commerces

Scène :

Une boutique indépendante.

Éléments :

- Commerçant.
- Produits.
- Comptoir ou espace de vente.
- Ambiance réaliste.

Format : 4:5.

Titre :

Boutiques & commerces.

Lien :

Découvrir les usages en boutique.

Conserver la destination actuelle si aucune page métier spécifique n'existe.

## 13.7. Direction photographique commune

Les trois photographies doivent utiliser :

- Une lumière naturelle.
- Des couleurs légèrement chaleureuses.
- Des cadrages similaires.
- Une profondeur de champ cohérente.
- Des scènes professionnelles crédibles.

Ne pas utiliser les mêmes photographies que dans les bénéfices.

Ne pas présenter les personnes ou établissements comme des clients réels d'Okado sans autorisation.

## 13.8. Responsive

Desktop :

Trois photographies alignées.

Tablette :

Deux compositions suivies d'une troisième adaptée à la largeur.

Mobile :

Compositions verticales compactes avec photographies recadrées.

Éviter trois grandes photographies successives occupant chacune presque un écran entier.

---

# 14. DA-11 — Rentabilité et tarification

## 14.1. Objectif

Créer un chapitre commercial cohérent réunissant la valeur économique et le prix de l'abonnement.

Les deux fonctionnalités doivent rester distinctes techniquement, mais liées graphiquement.

## 14.2. Titre général

**Un petit investissement. De nouvelles occasions de vente.**

Éviter toute promesse de rentabilité garantie.

## 14.3. Composition desktop

Fond lavande clair.

Deux compositions côte à côte :

- Simulateur : environ 55 %.
- Offre tarifaire : environ 45 %.

Le titre général doit être placé au-dessus.

Les cartes doivent être visuellement équilibrées.

## 14.4. Simulateur

Titre :

Combien d'achats supplémentaires pour couvrir vos coûts ?

Conserver les quatre champs numériques :

- Panier moyen HT.
- Taux de marge sur les ventes.
- Coût du cadeau par achat supplémentaire.
- Autres coûts mensuels.

Conserver les valeurs initiales et la logique actuelle.

Des curseurs peuvent être ajoutés en complément, mais ne doivent pas remplacer la saisie précise.

## 14.5. VIS-36 — Présentation du résultat

Ce visuel doit être réalisé en HTML/CSS et non sous forme d'image.

Afficher clairement :

- Le nombre d'achats supplémentaires.
- La marge par achat supplémentaire.
- Le total des coûts mensuels.

Le résultat doit être l'élément dominant.

Taille indicative : 44 à 56 px sur desktop.

Afficher les erreurs de saisie et les marges non positives.

Conserver la mise à jour accessible du résultat.

## 14.6. Offre tarifaire

Créer une carte premium sur fond prune ou blanc contrasté.

Afficher :

- Okado Pro.
- Prix localisé.
- Périodicité.
- Précision HT/TTC lorsque nécessaire.
- Fonctionnalités comprises.
- Conditions de l'essai.
- Absence d'engagement.
- Coût des lots et impressions à la charge du commerçant.

Ne pas coder en dur une nouvelle valeur tarifaire.

Conserver le mécanisme de localisation et les distinctions entre les pays.

Le simulateur doit rester explicitement identifié comme une simulation pour l'offre France si son prix de référence reste celui de la France.

## 14.7. VIS-37 — Composition tarifaire

Réaliser une composition native HTML/CSS.

Hiérarchie :

1. Nom de l'offre.
2. Prix.
3. Conditions de l'essai.
4. Liste des fonctionnalités.
5. CTA.
6. Précisions sur les coûts supplémentaires.

Le prix doit être visible sans être accompagné d'effets promotionnels artificiels.

CTA :

Essayer Okado gratuitement.

## 14.8. Responsive

Mobile :

- Simulateur.
- Résultat.
- Offre tarifaire.

Limiter les espaces entre les deux blocs.

Conserver les ancres existantes, notamment `#tarifs`.

## 14.9. Recette

- Simulateur fonctionnel.
- Résultats inchangés.
- Prix cohérents.
- Conditions lisibles.
- Aucune promesse de résultat.
- Aucun changement des offres.
- Événements analytiques préservés.

---

# 15. DA-12 — FAQ, CTA final et footer

## 15.1. FAQ

Titre :

Tout savoir avant de vous lancer.

Composition desktop :

- Colonne gauche avec titre, courte introduction et éventuel accès à l'assistance.
- Colonne droite avec les questions.

La FAQ doit bénéficier d'une présentation plus éditoriale.

Conserver :

- Les questions existantes.
- Les réponses validées.
- Les précisions juridiques.
- Les informations relatives au consentement.
- Les données structurées cohérentes.

Ajouter une icône d'ouverture et de fermeture clairement identifiable si nécessaire.

Ne pas transformer chaque question en grande carte indépendante.

## 15.2. CTA final

Créer un véritable point culminant graphique.

Titre :

**Quel jeu allez-vous proposer à vos clients ?**

Description :

Créez votre premier jeu personnalisé et imaginez les prochaines expériences de vos clients.

CTA principal :

Créer mon premier jeu.

CTA secondaire :

Tester un jeu.

Réassurance :

30 jours gratuits · Sans carte bancaire · Sans engagement.

## 15.3. Composition du CTA final

Fond violet ou prune.

Titre centré ou composition asymétrique selon la maquette approuvée.

Hauteur cible desktop : 300 à 420 px, adaptable au contenu.

Ne pas conserver le traitement d'une petite carte secondaire.

## 15.4. VIS-38 — Illustration finale

Créer une composition vectorielle à partir :

- Du motif de roue.
- Du motif de surprise.
- De quelques formes graphiques.
- Éventuellement de détails de modèles de jeu.

Les éléments décoratifs doivent rester périphériques.

Ne pas gêner la lecture du titre ou du CTA.

Format : SVG responsive.

Cette illustration doit faire écho au Hero afin de clôturer visuellement la page.

## 15.5. Footer

Conserver les liens existants.

Regrouper les destinations par catégories cohérentes :

- Produit.
- Métiers.
- Ressources.
- Informations légales.
- Assistance, si disponible.

Prévoir un traitement graphique sobre.

Éviter la multiplication des CTA promotionnels.

Conserver les informations légales et les paramètres de confidentialité.

Ne pas créer de liens vers des pages inexistantes.

---

# 16. DA-13 — Responsive et cohérence globale

## 16.1. Architecture graphique cible

La page doit présenter plusieurs chapitres visuellement distincts :

1. Navigation et Hero signature.
2. Bénéfices commerciaux.
3. Fonctionnement illustré.
4. Démonstration immersive.
5. Galerie créative.
6. Espace marchand.
7. Récompenses.
8. Secteurs d'activité.
9. Rentabilité et prix.
10. FAQ.
11. CTA final et footer.

Les sections fonctionnelles restent présentes.

Certaines peuvent partager un fond ou une composition commune afin de réduire le nombre de ruptures visuelles.

## 16.2. Rythme graphique

Alterner :

- Compositions asymétriques.
- Sections éditoriales.
- Présentations horizontales.
- Visuels immersifs.
- Grilles de modèles.
- Interfaces produit.
- Sections sombres.
- Espaces de respiration.

Éviter de reproduire la même structure sur trois sections consécutives.

## 16.3. Points de rupture

Prévoir une adaptation spécifique aux plages suivantes :

- 320–359 px.
- 360–479 px.
- 480–767 px.
- 768–1 023 px.
- 1 024–1 279 px.
- 1 280–1 439 px.
- 1 440 px et plus.

Adapter ces seuils aux besoins réels des composants plutôt que simplement appliquer des règles globales.

## 16.4. Exigences mobiles

- CTA principal visible rapidement.
- Paragraphes courts.
- Cartes de hauteur maîtrisée.
- Visuels spécifiques au cadrage mobile.
- Filtres accessibles sans débordement.
- Navigation clavier et tactile.
- Taille des textes suffisante.
- Zones tactiles confortables, idéalement 44 × 44 px.
- Absence de défilement horizontal accidentel.

## 16.5. Exigences tablettes

La tablette doit faire l'objet d'une véritable composition intermédiaire.

Éviter :

- Trois cartes trop étroites.
- Démonstration sur deux colonnes lorsqu'elle devient illisible.
- Textes excessivement fragmentés.
- Visuels miniaturisés.
- Grilles déséquilibrées.

## 16.6. Cohérence des styles

Créer des tokens partagés.

Éviter les règles CSS contradictoires accumulées au fil des développements.

Créer si nécessaire une couche de styles spécifique à la page d'accueil.

Ne pas introduire de régression dans les pages métiers utilisant les mêmes composants.

---

# 17. Inventaire de production des visuels

| ID | Ressource | Nature | Source |
|---|---|---|---|
| VIS-01 | Motif roue | SVG | Création graphique |
| VIS-02 | Motif surprise | SVG | Création graphique |
| VIS-03 | Motif parcours | SVG | Création graphique |
| VIS-04 | Iconographie | SVG | Bibliothèque existante |
| VIS-05 | Composition Hero | Composition | Création et ressources Okado |
| VIS-06 | Affiche QR | Export produit | Okado |
| VIS-07 | Smartphone roue | Capture | Okado |
| VIS-08 | Smartphone ticket | Capture | Okado |
| VIS-09 | Confirmation de gain | Capture | Okado |
| VIS-10 | Remise de récompense | Photographie | À produire |
| VIS-11 | Client jouant | Photographie et écran réel | À produire |
| VIS-12 | Relation client | Capture | Okado |
| VIS-13 | Éditeur de jeu | Capture | Okado |
| VIS-14 | Supports QR et affiches | Exports produit | Okado |
| VIS-15 | Jeu sur téléphone | Capture | Okado |
| VIS-16 | Gain et récupération | Composition de captures | Okado |
| VIS-17 | Fond de démonstration | SVG/CSS | Création graphique |
| VIS-18 | Démonstration | Composant interactif | Existant |
| VIS-19 | Carte de conversion | HTML/CSS | Existant à recomposer |
| VIS-20 | Nude Élégance | Modèle | Existant |
| VIS-21 | Classique | Modèle | Existant |
| VIS-22 | Beauty Pop | Modèle | Existant |
| VIS-23 | Confetti | Modèle | Existant |
| VIS-24 | Tableau de bord | Capture | Existant ou actualisé |
| VIS-25 | Personnalisation | Capture | Okado |
| VIS-26 | Configuration des lots | Capture | Okado |
| VIS-27 | Générateur d'affiches | Capture | Okado |
| VIS-28 | Gestion des gains | Capture | Okado |
| VIS-29 | Contacts et consentements | Capture | Okado |
| VIS-30 | Cadeau restauration | Photographie | À produire |
| VIS-31 | Cadeau beauté | Photographie | À produire |
| VIS-32 | Cadeau commerce | Photographie | À produire |
| VIS-33 | Restaurant ou café | Photographie | À produire |
| VIS-34 | Institut de beauté | Photographie | À produire |
| VIS-35 | Boutique | Photographie | À produire |
| VIS-36 | Résultat économique | HTML/CSS | Existant à recomposer |
| VIS-37 | Carte tarifaire | HTML/CSS | Existant à recomposer |
| VIS-38 | Illustration finale | SVG | Création graphique |

Les 38 références correspondent à des éléments visuels ou compositions, et non à 38 nouvelles images bitmap.

Plusieurs ressources peuvent être produites à partir des mêmes interfaces Okado, avec des cadrages et des compositions différents.

---

# 18. Règles de production des photographies

## 18.1. Style commun

Toutes les photographies doivent appartenir au même univers artistique.

Caractéristiques :

- Lumière naturelle.
- Couleurs chaleureuses et maîtrisées.
- Commerces indépendants.
- Décors contemporains.
- Personnes naturelles.
- Mise en scène crédible.
- Contrastes doux.

Éviter :

- Banques d'images trop conventionnelles.
- Sourires artificiels.
- Décors luxueux déconnectés de la cible.
- Saturation excessive.
- Effets de profondeur irréalistes.
- Logos de marques tierces visibles sans justification.

## 18.2. Photographies générées ou composites

Les photographies illustratives peuvent être générées si nécessaire.

Dans ce cas :

- Ne pas inventer de clients réels.
- Ne pas inventer de témoignages.
- Vérifier les mains, écrans et objets.
- Contrôler les perspectives.
- Intégrer les véritables interfaces Okado après génération de la scène lorsque nécessaire.
- Ne pas laisser un générateur recréer approximativement l'interface.

## 18.3. Captures du logiciel

Toutes les captures produit doivent provenir d'un environnement de démonstration.

Préparer un commerce fictif cohérent.

Supprimer :

- Données personnelles.
- Adresses électroniques réelles.
- Identifiants.
- Secrets.
- Informations administratives inutiles.

Utiliser les mêmes données fictives dans les compositions appartenant à un même scénario.

## 18.4. Cohérence narrative

Éviter les incohérences entre :

- Enseigne de l'affiche.
- Nom du commerce dans le jeu.
- Récompenses de la roue.
- Gain annoncé.
- E-mail de confirmation.
- Conditions de récupération.

---

# 19. Optimisation des ressources

## 19.1. Formats

- SVG pour les motifs et illustrations vectorielles.
- WebP ou AVIF pour les photographies.
- WebP ou PNG selon la lisibilité des interfaces.
- HTML/CSS pour les résultats, tarifs et composants dynamiques.

Conserver les fichiers sources haute définition dans un emplacement approprié, distinct des versions optimisées si nécessaire.

## 19.2. Nommage

Utiliser des noms explicites, par exemple :

- `home-hero-poster.webp`
- `home-hero-wheel.webp`
- `home-hero-reward.webp`
- `home-benefit-loyalty.webp`
- `home-benefit-animation.webp`
- `home-feature-dashboard.webp`
- `home-feature-editor.webp`
- `home-feature-rewards.webp`
- `home-industry-restaurant.webp`
- `home-industry-beauty.webp`
- `home-industry-retail.webp`

## 19.3. Chargement

- Priorité au visuel principal du Hero.
- Chargement différé des ressources hors écran.
- Dimensions réservées.
- Utilisation de `srcset` et `sizes`.
- Recadrages adaptés au mobile.

Budgets indicatifs :

- Visuel principal mobile : 250 à 350 Ko.
- Composition principale desktop : 350 à 500 Ko pour ses ressources essentielles.
- Photographie secondaire : 80 à 180 Ko.
- Motif SVG : idéalement moins de 20 Ko.

Ces budgets sont des objectifs à adapter selon la qualité d'image et les mesures réelles.

## 19.4. Accessibilité des images

- Texte alternatif pertinent pour les images informatives.
- Attribut alternatif vide pour les éléments purement décoratifs.
- Aucun texte essentiel uniquement intégré à une image.
- Aucun motif graphique annoncé inutilement par un lecteur d'écran.

---

# 20. DA-14 — Recette graphique et technique

## 20.1. Recette graphique

Comparer chaque section développée à la maquette approuvée.

Contrôler :

- Alignements.
- Marges.
- Espacements.
- Hiérarchie.
- Proportions.
- Recadrages.
- Taille optique des visuels.
- Cohérence des couleurs.
- Répartition des textes.
- Rythme vertical.
- Qualité des transitions.
- Lisibilité des interfaces.
- Absence de répétitions inutiles.

La présence des composants ne constitue pas, à elle seule, une validation graphique.

## 20.2. Captures attendues

Produire :

- Capture pleine page desktop à 1 440 px.
- Capture pleine page tablette à 768 px.
- Capture pleine page mobile à 390 px.
- Capture de contrôle à 320 px.
- Captures individuelles de chaque section.
- Captures des états interactifs.

Les captures doivent être fournies dans des artefacts réellement accessibles aux personnes chargées de la validation, et non uniquement sous forme de chemins locaux.

## 20.3. Recette fonctionnelle

Relancer les tests existants de la PR #909.

Vérifier notamment :

- Menus.
- CTA.
- Ancres.
- Six combinaisons de démonstration.
- Alternative au grattage.
- Redémarrage.
- Galerie et filtres.
- Fenêtre d'aperçu.
- Simulateur.
- Tarification.
- Analytics.
- Attribution.
- Consentement.

## 20.4. Accessibilité

Objectif : WCAG 2.2 niveau AA.

Contrôler :

- Contrastes.
- Navigation clavier.
- Focus.
- Modales.
- Lecture des formulaires.
- États interactifs.
- Réduction des animations.
- Redimensionnement des textes.
- Reflow à 320 px.

Un score Lighthouse de 100 ne dispense pas de ces vérifications manuelles.

## 20.5. Performances

Comparer les mesures avant et après intervention.

Préserver autant que possible les performances obtenues par la PR #909.

Objectifs :

- Lighthouse Performance mobile : au moins 90.
- Accessibilité automatisée : au moins 95.
- Bonnes pratiques : au moins 95.
- SEO : au moins 95 en production.

Objectifs Core Web Vitals en conditions réelles au 75e percentile, lorsque suffisamment de données sont disponibles :

- LCP ≤ 2,5 s.
- INP ≤ 200 ms.
- CLS ≤ 0,1.

Documenter les écarts et les éventuelles régressions.

## 20.6. SEO

Conserver :

- H1 unique.
- Structure sémantique.
- Métadonnées.
- Canonicals.
- Sitemap.
- Liens internes.
- Données structurées.

Préserver le noindex de préproduction.

Vérifier l'indexabilité de production.

## 20.7. Definition of Done

Un chantier est considéré comme terminé si :

1. La maquette correspondante a été validée.
2. Les ressources graphiques définitives sont disponibles.
3. La composition respecte le système de design.
4. Les versions desktop, tablette et mobile ont été vérifiées.
5. Les fonctionnalités existantes restent opérationnelles.
6. Les contrôles d'accessibilité sont satisfaisants.
7. Les performances ne présentent pas de régression significative.
8. Les captures sont accessibles.
9. Les écarts éventuels sont documentés.
10. La recette graphique est approuvée.

---

# 21. Organisation des développements

## Lot A — Fondations artistiques

Chantiers DA-00 et DA-01.

Livrables :

- Maquettes haute fidélité.
- Palette.
- Typographie.
- Grilles.
- Motifs.
- Règles de photographie.
- Inventaire des ressources.

Ne pas engager les autres lots avant validation des fondations.

## Lot B — Première impression

Chantiers DA-02 et DA-03.

Livrables :

- Nouveau header.
- Réassurance compacte.
- Hero signature.
- Composition desktop et mobile.
- Visuels VIS-05 à VIS-09.

## Lot C — Présentation des bénéfices

Chantiers DA-04 et DA-05.

Livrables :

- Bénéfices asymétriques.
- Photographies d'usage.
- Parcours en quatre étapes illustrées.

## Lot D — Expérience interactive et créativité

Chantiers DA-06 et DA-07.

Livrables :

- Nouvelle composition de démonstration.
- Sélecteurs harmonisés.
- CTA contextuel.
- Galerie de modèles agrandis.

## Lot E — Mise en scène du logiciel

Chantier DA-08.

Livrables :

- Bento Grid.
- Six compositions produit.
- Captures authentiques.
- Déclinaisons responsive.

Coordonner ce lot avec l'issue #910.

## Lot F — Projection commerciale

Chantiers DA-09 et DA-10.

Livrables :

- Photographies des récompenses.
- Bibliothèque recomposée.
- Photographies des secteurs.

Coordonner ce lot avec l'issue #912.

## Lot G — Conversion et fin de page

Chantiers DA-11 et DA-12.

Livrables :

- Chapitre rentabilité et prix.
- FAQ éditoriale.
- CTA final immersif.
- Footer harmonisé.

## Lot H — Validation générale

Chantiers DA-13 et DA-14.

Livrables :

- Recette responsive.
- Recette graphique.
- Recette fonctionnelle.
- Rapports de performances.
- Captures finales.
- Liste des écarts résiduels.

---

# 22. Instructions générales à l'agent de développement

Chaque chantier doit faire l'objet d'une intervention limitée et identifiable.

Avant de modifier une section :

1. Examiner les composants et styles existants.
2. Identifier les dépendances partagées avec les pages secondaires.
3. Vérifier les ressources graphiques disponibles.
4. Préparer ou appliquer la maquette validée.
5. Réutiliser les fonctionnalités existantes.
6. Implémenter les modifications.
7. Exécuter les tests ciblés.
8. Produire les captures.
9. Documenter les écarts.
10. Soumettre le chantier à validation.

Ne pas ajouter de fonctionnalités non demandées.

Ne pas inventer d'interfaces.

Ne pas produire de faux témoignages.

Ne pas utiliser de statistiques fictives comme preuves de performance.

Ne pas modifier les prix.

Ne pas dégrader les parcours analytiques ou la confidentialité.

Ne pas considérer un chantier comme terminé uniquement parce que le lint, le build et les tests passent.

Le résultat doit également atteindre la qualité graphique attendue.

---

# 23. Résultat attendu

La page d'accueil finale doit présenter :

- Une identité de marque forte.
- Un Hero distinctif.
- Une hiérarchie typographique affirmée.
- Des compositions graphiques variées.
- Des visuels produits authentiques.
- Une photographie humaine et cohérente.
- Une démonstration immersive.
- Une galerie créative.
- Une présentation premium de l'espace marchand.
- Un parcours commercial lisible.
- Une expérience mobile spécialement conçue.
- Des performances techniques préservées.

L'objectif est de faire évoluer Okado d'un site marketing correctement développé vers un véritable site SaaS bénéficiant d'une direction artistique professionnelle.

La réussite du projet doit être évaluée autant par la qualité visuelle de l'ensemble que par la conformité fonctionnelle de chaque composant.