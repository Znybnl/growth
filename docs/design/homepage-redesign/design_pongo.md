# OKADO — Référentiel de design « Creative Editorial »

**Fichier :** `design_pongo.md`  
**Version :** 1.0 — 11 décembre 2026  
**Destinataires :** Codex, designers, développeurs front-end et propriétaire d'Okado.  
**Périmètre :** identité graphique de la page d'accueil marketing d'Okado.  
**Référence créative externe :** le site actuel de Pongo (heypongo.com), en particulier sa page Jeux concours.  
**Statut :** référentiel de direction artistique ; le Hero est la première composition à réaliser et à réceptionner. Les déclinaisons des autres chapitres constituent des prescriptions de conception à appliquer lorsque leur lot est autorisé, et non une autorisation de modifier toute la page immédiatement.

---

## Sommaire de consultation rapide

| Besoin | Sections |
|---|---|
| Comprendre l’intention et le périmètre autorisé | 0–2 |
| Appliquer les tokens, la typographie, les grilles et les motifs | 3–6 |
| Créer les photographies et les compositions produit | 7–8 |
| Implémenter le Hero cible | 9 |
| Préparer les autres chapitres et inventorier les ressources | 10–12 |
| Contrôler responsive, accessibilité et performances | 13–15 |
| Suivre le processus Codex et réceptionner une livraison | 16–17 |
| Éviter les erreurs et consulter les sources | 18–19 |

---

## 0. Lecture impérative pour Codex

Ce document décrit **comment Okado doit se présenter**, et non un nouveau cahier des charges fonctionnel. Il complète la SFD de refonte et remplace les anciennes prescriptions de style D+ uniquement lorsqu'elles sont incompatibles avec la nouvelle orientation validée. Il ne remplace ni les règles produit ni les procédures de développement du dépôt.

### 0.1. Résumé de la direction artistique en une minute

- Concevoir un site de marque contemporain, pas une juxtaposition de composants SaaS.
- Manrope comme typographie de la landing ; de grands titres sans empattement, compacts, affirmés et lisibles.
- Une promesse commerciale immédiatement compréhensible, avec une personne et une émotion au premier écran. Le produit est montré juste après, dans un vrai chapitre de découverte.
- Violet Okado `#6C00F6` comme fil conducteur, textes prune presque noir, fond blanc chaud, lilas et vert acidulé en accents. Des ambiances chromatiques variées dans les illustrations, pas un site intégralement beige/violet.
- Grandes photographies publicitaires originales, compositions produit en profondeur, asymétrie, espaces négatifs généreux, alternance de chapitres.
- Quelques formes organiques et motifs expressifs reconnaissables, employés avec retenue.
- Les jeux restent personnalisables et diversifiés : leur identité n'est pas celle du site Okado.
- Conserver le vrai logo, la navigation actuelle, les contenus commerciaux, les interactions, les règles métier, les prix et les parcours déjà validés.
- Ne pas produire de fausses interfaces, statistiques, références clients, avis, fonctionnalités ou promesses de résultat.
- Le résultat doit être jugé à l'échelle d'un vrai écran de navigateur, pas sur une planche miniature de toute la page.

### 0.2. Vocabulaire normatif

| Marqueur | Signification |
|---|---|
| **IMPÉRATIF** | Décision validée, contrainte produit, sécurité, accessibilité ou exigence de recette. Ne pas s'en écarter sans arbitrage. |
| **CIBLE** | Valeur ou composition recommandée. Ajustable dans une plage raisonnable pour la qualité du rendu, avec justification si l'écart est important. |
| **OPTION** | Possibilité de création, à retenir seulement si elle sert le chapitre. Ne pas cumuler toutes les options. |
| **À VÉRIFIER** | Dépend de l'état réel du code, des ressources ou de la configuration du produit. Inspecter le dépôt avant de décider. |

Les valeurs dimensionnelles, couleurs complémentaires et exemples CSS de ce document sont des **prescriptions proposées pour Okado**. Ils ne sont pas un relevé des CSS, des polices ou des breakpoints de Pongo.

### 0.3. Ordre de priorité des références

1. Les instructions explicites du propriétaire et les arbitrages les plus récents, dont la conservation de la navigation et la validation de Manrope.
2. Les règles produit, la sécurité, les conditions commerciales réelles, les obligations de confidentialité, l'accessibilité et le fonctionnement existant.
3. Le présent référentiel et les maquettes haute fidélité les plus récemment approuvées, pour l'aspect visuel.
4. Les SFD de refonte, les critères d'acceptation DA-00 à DA-14 et les rapports de recette antérieurs, pour les exigences non remplacées.
5. Les anciennes maquettes D+, comme base fonctionnelle, inventaire de ressources et historique des décisions.
6. Pongo, comme inspiration de conception, jamais comme source de vérité fonctionnelle ou comme kit à copier.

En cas de conflit, préserver la fonctionnalité et expliciter l'arbitrage graphique. Ne pas interpréter une erreur d'une image générée comme une décision produit. Ne pas inventer une validation du propriétaire.

### 0.4. Décisions déjà prises et périmètre de la prochaine intervention

**IMPÉRATIF — validé :**

- La direction « Creative Editorial », plus moderne, humaine et affirmée, remplace progressivement le caractère institutionnel de D+.
- Manrope est retenue.
- Le Hero cible est la maquette `Faites jouer vos clients avec Okado.webp` (1448 × 1086 px). Le Hero de référence avant intervention est `image(6).webp` (1387 × 824 px).
- La navigation supérieure actuelle est conservée ; ne pas recopier le faux logo ni la navigation redessinée de la maquette générée.
- Pas de mockup de jeu, d'affiche ou de démonstration produit au premier écran : la photographie humaine porte la promesse. Un téléphone naturellement tenu en main reste possible.
- Le contenu et les acquis fonctionnels de la refonte sont conservés en grande partie.
- La prochaine étape est l'intégration et la réception du Hero, avec sa transition immédiate. Les autres chapitres ne doivent pas être modifiés dans ce lot sauf instruction explicite.

**CIBLE — à décliner après réception du Hero :** nouvelle typographie éditoriale de la landing, compositions par bénéfice, découverte produit sous le Hero, rythme de la page entière, présentation des modèles et interfaces. Les spécifications des chapitres ci-après servent à préparer cette cohérence future.

**À VÉRIFIER :** lire `AGENTS.md`, les instructions locales Next.js, l'état Git et les ressources déjà présentes. Identifier le véritable head de la PR #909 et la version de production avant tout travail. Ne pas utiliser un ancien SHA de rapport comme s'il était encore le head actuel.

---

## 1. Intention de marque

### 1.1. Positionnement

Okado aide les commerces de proximité à créer des jeux personnalisés, animer leur établissement, proposer des récompenses et donner aux clients des raisons de revenir. Le produit doit paraître à la fois créatif, fiable et simple à prendre en main. Le design s'adresse aux restaurants et cafés, instituts de beauté, boutiques, autres commerces et activités représentées dans le catalogue, sans privilégier une esthétique sectorielle unique.

### 1.2. Personnalité visuelle

| Attribut | À rechercher | À éviter |
|---|---|---|
| Humain | Une réaction authentique, une interaction, un moment de vie | Visages figés, poses corporate, photos purement décoratives |
| Moderne | Typographie contemporaine, échelle, rythme, asymétrie | Accumulation de cartes, uniformité, effets à la mode gratuits |
| Ludique | Surprise, mouvement, couleur, générosité | Enfantin, casino, jeux d'argent, mascottes systématiques |
| Professionnel | Hiérarchie claire, composants fiables, authenticité | Fantaisie au détriment de la compréhension ou de la confiance |
| Accessible | Ton direct, prix explicites, prise en main autonome | Jargon, fausses promesses, interfaces intimidantes |
| Créatif | Diversité des jeux et des univers commerciaux | Monochromie imposée à toutes les campagnes |

### 1.3. Modèle mental de conception

Pour chaque chapitre, répondre à ces questions avant de dessiner :

1. Quel bénéfice le commerçant doit-il comprendre ?
2. Quelle émotion ou quelle situation concrète le rend mémorable ?
3. Quelle preuve visuelle authentique peut démontrer ce bénéfice ?
4. Quel élément doit dominer le premier regard ?
5. Quel contenu ou contrôle doit être accessible sans interaction supplémentaire ?
6. Quelle action est pertinente ensuite ?

La composition résulte de ces réponses. Ne pas commencer par choisir un type de carte.

### 1.4. Règle de lecture en cinq secondes

Au premier écran, un visiteur doit comprendre : Okado propose des jeux à destination de ses clients ; ces jeux servent son commerce ; il peut les créer simplement ; il existe une action claire pour commencer. Il n'est pas nécessaire de lui montrer tous les mécanismes immédiatement. Le chapitre qui suit doit rendre le produit concret et confirmer cette promesse sans obliger à rechercher la démonstration.

---

## 2. Ce que nous retenons de Pongo

### 2.1. Sources directement examinées

Consultation du 11 décembre 2026 :

- [Page Jeux concours](https://www.heypongo.com/jeu-concours-restaurant).
- [Page d'accueil](https://www.heypongo.com/).
- [Photographie du Hero Jeux concours](https://www.heypongo.com/images/concours/hero@2x.webp).
- [Composition support physique et jeu](https://www.heypongo.com/images/concours/contest-offline-01@2x.webp).
- [Composition interface d'engagement](https://www.heypongo.com/images/concours/engagement@2x.webp).
- [Photographie de la page d'accueil](https://www.heypongo.com/images/home-v2/hero-bg@2x.webp).

Ces pages et images ont été consultées comme références d'intention. Le rendu complet du site dans un navigateur et ses styles calculés n'ont pas été relevés. Les indications de style, couleurs et dimensions ci-dessous sont donc des choix originaux pour Okado, pas une reproduction pixel à pixel de Pongo.

### 2.2. Principes observés et transposition

| Observation sur la référence | Principe à retenir | Transposition Okado |
|---|---|---|
| Le Hero Jeux concours repose sur une photo de personne souriante qui regarde son téléphone, avec du mouvement dans le décor. | L'émotion humaine peut précéder l'explication du logiciel. | Photographie d'une commerçante ou d'un client en contexte réel ; produit détaillé au chapitre suivant. |
| Le Hero de la page d'accueil montre une scène de convivialité aux couleurs franches. | Le marketing peut être incarné et vivant. | Des situations de commerce variées, avec de vraies interactions humaines. |
| Une composition associe un téléphone et une affiche verts sur fond rose texturé. | L'identité du jeu peut contraster avec le décor ; le support et le jeu racontent une seule campagne. | Maison Sépia sur fond lilas, ou autre véritable univers sur un aplat complémentaire ; ne pas recolorer toutes les campagnes en violet. |
| Un visuel d'interface sur fond vert comporte une fenêtre superposée à un grand dashboard. | Isoler les informations essentielles par la profondeur et le cadrage. | Dashboard Okado authentique et extrait de personnalisation, confirmation ou retrait, à une taille lisible. |
| Les contenus s'organisent autour de bénéfices et de modes d'utilisation, puis de preuves et d'une action finale. | Un chapitre = une idée forte, rythme varié et narration commerciale. | Conserver les fonctionnalités d'Okado, mais les hiérarchiser par bénéfice plutôt que par inventaire de capacités. |
| Les preuves commerciales sont explicites sur le site concurrent. | Une preuve authentique est plus convaincante qu'une affirmation générique. | N'utiliser que des témoignages et résultats vérifiés d'Okado, lorsqu'ils sont disponibles et autorisés. |

### 2.3. Ce que nous ne reprenons pas

- Le nom, le logo, les éléments d'identité spécifiques, les photographies, les illustrations et les textes publicitaires de Pongo.
- Les chiffres, références clients, avis et résultats commerciaux de Pongo.
- Son parcours de prise de rendez-vous ou d'audit express à la place de l'essai autonome Okado.
- Ses fonctionnalités non disponibles dans Okado (par exemple CRM omnicanal, envoi de campagnes SMS, gestion de présence, cartes de fidélité Wallet, intégrations de caisse, mécaniques de jeu non proposées).
- Les formulations qui pourraient faire dépendre la participation ou le gain de la publication d'un avis Google ou d'une autre action marketing.
- Une nouvelle identité générique fondée uniquement sur des confettis, du fluo ou des formes ondulées.

L'inspiration est une **méthode de création** : échelle, contraste, photographie, hiérarchie, profondeur, rythme. La marque finale doit rester identifiable comme Okado sans ambiguïté.

---

## 3. Système de couleurs

### 3.1. Palette de base

| Token proposé | Hex | Rôle |
|---|---|---|
| `brand` | `#6C00F6` | Violet officiel ; CTA principal, liens et sélection active, repères identitaires |
| `ink` | `#211326` | Prune presque noir ; titres, textes structurants, contrastes |
| `paper` | `#FAF7F2` | Blanc chaud ; fond éditorial principal et respiration |
| `surface` | `#FFFFFF` | Surfaces de formulaires, extraits d'interface et zones fonctionnelles |
| `lilac` | `#CBB5FA` | Formes organiques, composition produit claire, fonds secondaires |
| `acid` | `#DFFF65` | Surlignage du Hero, accent ludique ponctuel |
| `violet-deep` | `#49128C` | Chapitres immersifs, transition ou contraste fort |

Le violet officiel reste stable. Les autres valeurs sont les cibles précédemment proposées pour rapprocher le Hero de la maquette et peuvent être affinées après inspection visuelle. Ne pas déduire une autre couleur de marque d'une illustration générée.

### 3.2. Couleurs secondaires proposées

| Token | Hex indicatif | Usage |
|---|---|---|
| `muted-ink` | `#5D5064` | Descriptions et légendes sur fond clair |
| `line` | `#DCD3DF` | Séparateurs discrets non interactifs |
| `lilac-soft` | `#F0E9FC` | Surfaces de contrôle ou composition secondaire |
| `pink-editorial` | `#EAA2CD` | Décor de composition produit, si un contraste coloré le justifie |
| `green-editorial` | `#D9EF98` | Aplat de contraste ponctuel, visuels de récompenses ou secteurs |
| `dark-surface` | `#302039` | Surface sombre alternative, notamment tarif ou extraits |
| `success-ink` | `#166534` | État de confirmation sur fond adapté |
| `error-ink` | `#B42318` | Erreur fonctionnelle sur fond adapté |

Les couleurs secondaires sont une boîte à outils, pas une obligation de toutes les employer. Préserver les couleurs sémantiques existantes des vrais composants lorsque leur changement n'est pas nécessaire.

### 3.3. Règles d'emploi

- Une composition doit disposer d'une couleur dominante, d'une couleur de support et au maximum d'un accent fort hors couleurs intrinsèques des photographies et jeux.
- Sur fond `paper`, les titres sont en `ink`. Sur fond `violet-deep`, utiliser des textes clairs et tester le contraste.
- CTA principal sur fond clair : violet officiel et texte blanc. Sur un fond violet sombre, choisir un contraste explicite (surface claire, texte violet/noir) plutôt qu'un violet presque invisible.
- `acid` accompagne un mot ou groupe de mots significatif, un petit trait ou une forme. Il n'est pas la couleur de texte courant et ne sert pas de fond à tous les boutons.
- Ne pas mettre du texte blanc sur le vert acidulé ou le lilas clair. Utiliser `ink`.
- Les photographies doivent conserver leurs couleurs naturelles. Pas de filtre violet global.
- Le site n'est pas une collection de fonds pastel. Alterner clair, sombre, neutre et couleur ; conserver des zones de respiration.
- Ne pas utiliser de dégradés sur chaque surface. Un dégradé peut servir une composition immersive précise ou une transition.
- Une couleur d'état doit être complétée par un libellé et/ou une icône ; ne pas dépendre exclusivement de la teinte.

### 3.4. Associations de référence

| Association | Usage possible |
|---|---|
| `paper` + `ink` + `brand` + `acid` | Hero éditorial (accent limité) |
| `lilac` + `ink` + `brand` | Découverte du produit ou une illustration de bénéfice |
| `violet-deep` + blanc + `acid` ponctuel | Démo immersive, finale |
| `pink-editorial` + interface verte ou prune authentique | Composition publicitaire de campagne |
| `paper` + visuels aux couleurs réelles des commerces | Galerie, secteurs, récompenses |
| `dark-surface` + blanc + chiffres en clair | Résultat du simulateur ou carte tarifaire |

### 3.5. Exemple de tokens CSS (à intégrer au système existant)

```css
/* Exemple de namespace : adapter au code réel, ne pas dupliquer les tokens existants. */
.creative-editorial {
  --ce-brand: #6c00f6;
  --ce-ink: #211326;
  --ce-paper: #faf7f2;
  --ce-surface: #fff;
  --ce-lilac: #cbb5fa;
  --ce-lilac-soft: #f0e9fc;
  --ce-acid: #dfff65;
  --ce-violet-deep: #49128c;
  --ce-muted: #5d5064;
  --ce-line: #dcd3df;
  --ce-radius-control: 999px;
  --ce-radius-visual: 24px;
  --ce-content-max: 1320px;
  --ce-gutter: clamp(20px, 4.5vw, 72px);
  --ce-section-space: clamp(56px, 8vw, 144px);
}
```

Ce snippet ne doit pas être copié tel quel dans `:root` s'il risque de modifier les autres pages, la navigation ou l'application. Isoler les changements à la landing et, dans le premier lot, au Hero. Réutiliser les primitives existantes lorsque cela préserve le périmètre.

---

## 4. Typographie — Manrope

### 4.1. Famille et chargement

**IMPÉRATIF :** Manrope pour les nouveaux titres et textes marketing de la landing. La navigation actuellement validée ne doit pas être modifiée par effet de cascade. La typographie des jeux et des véritables captures produit conserve son identité propre.

Préférer une version variable WOFF2 locale si elle est disponible et appropriée ; réutiliser l'intégration de Manrope du dépôt si elle existe. Conserver les accents, caractères français, espaces insécables, pourcentages, monnaies et ponctuation typographique. Ne pas ajouter un appel vers un service externe de polices sans nécessité. Examiner les fichiers existants, leur licence et les poids chargés avant d'ajouter une ressource. Ne pas fournir une nouvelle graisse séparée pour chaque taille.

### 4.2. Échelle typographique proposée

Les tailles sont exprimées en pixels CSS indicatifs et doivent rester compatibles avec le zoom et les préférences utilisateur. Utiliser des `rem` et des valeurs fluides lorsque pertinent.

| Rôle | Grand desktop ≥ 1440 | Desktop 1024–1439 | Tablette | Mobile 360–479 | Graisse | Interligne |
|---|---:|---:|---:|---:|---:|---:|
| H1 Hero | 80–96 | 64–80 | 50–66 | 38–46 | 800 | 1,00–1,08 |
| H2 éditorial majeur | 52–64 | 44–56 | 38–48 | 32–40 | 750–800 | 1,05–1,16 |
| H2 fonctionnel | 42–52 | 38–48 | 34–42 | 28–34 | 700–800 | 1,10–1,20 |
| H3 de bénéfice | 30–40 | 26–34 | 24–30 | 22–28 | 700–800 | 1,12–1,25 |
| H3 de composant | 22–26 | 20–24 | 20–24 | 19–22 | 650–750 | 1,20–1,30 |
| Introduction Hero | 20–24 | 18–22 | 18–20 | 16–18 | 400–500 | 1,45–1,60 |
| Introduction chapitre | 19–22 | 18–20 | 17–19 | 17–18 | 400–500 | 1,45–1,60 |
| Texte courant | 16–18 | 16–18 | 16–17 | 16 | 400–500 | 1,50–1,65 |
| CTA / contrôle | 16–17 | 15–17 | 15–16 | 15–16 | 650–750 | 1,25–1,40 |
| Surtitre (si utile) | 12–13 | 12–13 | 12 | 12 | 700 | 1,35–1,50 |
| Légende / note | 13–14 | 13–14 | 13–14 | 13–14 | 400–500 | 1,45–1,60 |
| Résultat chiffré majeur | 52–72 | 44–64 | 40–56 | 36–48 | 750–800 | 1,00–1,10 |

À 320 px, un H1 autour de 34–38 px peut être nécessaire ; décider sur les retours à la ligne et la lisibilité, non sur un besoin de reproduire quatre lignes à tout prix. Les textes essentiels ne doivent pas être réduits à une taille de légende. Les captures UI statiques peuvent comporter de petites annotations non essentielles, mais les informations qui fondent la promesse doivent exister en HTML lisible.

### 4.3. Hiérarchie et rythme

- H1 unique. Titres H2 de chapitres réellement distincts. H3 pour les sous-idées et fonctionnalités.
- Le H1 doit donner un caractère de marque, sans ressembler à un bloc de texte marketing étroit. H2 courts, une à trois lignes en général.
- Interlettrage légèrement négatif sur les grands titres (environ `-0.045em` à `-0.025em`), plus neutre sur le corps. Tester la lisibilité de Manrope, ne pas comprimer au point de faire toucher les glyphes.
- Éviter la graisse maximale sur chaque texte. Le contraste entre un titre 800 et un paragraphe 400/500 fait partie du design.
- Limiter les capitales aux repères utiles. Ne pas ajouter un surtitre à chaque bloc de façon mécanique.
- Paragraphes : environ 45–70 caractères par ligne lorsque l'espace le permet. Ne pas étendre le texte à toute la largeur d'un grand écran.
- Utiliser une ponctuation française correcte, empêcher les signes `? ! : ;` d'être isolés et les montants/symboles monétaires de se séparer lorsqu'il faut les lire ensemble.
- Préserver les vrais libellés, les textes juridiques et les précisions métier. Les titres proposés plus loin peuvent évoluer dans un lot autorisé ; pas de réécriture silencieuse pour rentrer dans une mise en page.

### 4.4. Surlignage graphique

La mise en valeur d'un groupe de mots est un motif de marque dans le Hero. Employer une forme légèrement irrégulière, continue, située derrière les glyphes. Elle ne doit pas ressembler à un badge cliquable, à un rectangle rigide ou à un effet de surlignage répété à chaque titre.

Sur mobile, prévoir soit un surlignage fragmenté par ligne avec `box-decoration-break: clone`, soit un changement de composition validé. Ne jamais provoquer de débordement en forçant tout un groupe de mots à rester insécable. Le texte reste un vrai texte sélectionnable et sémantiquement unique. Les formes sont décoratives et ne doivent pas être annoncées aux lecteurs d'écran.

---

## 5. Grille, espace et composition

### 5.1. Échelle de la page

Le design doit être évalué à partir d'une largeur de navigateur réelle. Référence principale : 1440 px. La largeur d'une composition pleine largeur ne signifie pas que son texte touche les bords.

| Paramètre | Cible |
|---|---|
| Largeur maximale du contenu courant | 1240–1320 px |
| Marge latérale desktop | 56–88 px selon la largeur et le conteneur |
| Marge tablette | 32–48 px |
| Marge mobile | 20–24 px ; 16–20 px à 320 si nécessaire |
| Gouttière desktop | 24–40 px |
| Gouttière mobile | 16–24 px |
| Espacement entre chapitres | 96–144 px desktop ; 56–80 px mobile |
| Espacement titre → description | 16–24 px |
| Description → CTA | 24–40 px |
| CTA → réassurance | 20–32 px |
| Écart entre deux grandes compositions | 32–64 px desktop ; 24–40 px mobile |

Ces espacements sont un système de valeurs, pas des marges à additionner sans discernement. Les chapitres sur un fond continu peuvent partager une transition et réduire l'espacement vertical. Un écran dense 1280 × 600 doit rester utilisable, sans imposer que tous les contenus du Hero tiennent au premier écran.

### 5.2. Grille et asymétrie

- Utiliser une grille de 12 colonnes conceptuelle sur grand écran, 6 à 8 sur tablette, 4 ou une colonne sur mobile. Adapter le CSS réel au composant, pas l'inverse.
- Compositions texte/image de type 5/7, 6/6 ou 7/5. Alterner le côté du visuel selon la narration, sans changer l'ordre sémantique ou le focus clavier.
- Les visuels immersifs peuvent déborder de leur conteneur éditorial jusqu'au bord d'écran, à condition de ne jamais créer de défilement horizontal accidentel.
- Une image de produit importante occupe une part significative de la zone, pas un coin de carte. L'interface doit être lisible à la distance normale d'un écran.
- Les grilles régulières restent appropriées pour les vrais catalogues, comparaisons, champs de formulaire et groupes de paramètres. Elles ne doivent pas structurer toute la narration.
- Sur tablette, préférer une composition intermédiaire dédiée plutôt que trois cartes minuscules dans une grille de douze colonnes.

### 5.3. Rythme éditorial

Alterner au moins trois familles de composition :

1. Scène immersive : image ou fond dominant, texte à côté ou intégré dans une zone claire.
2. Chapitre éditorial : un grand titre, un texte court, un visuel de preuve à grande échelle.
3. Zone fonctionnelle : une interaction, un catalogue, un formulaire, des données de comparaison.
4. Chapitre de respiration : fond clair, contenu centré ou asymétrique sobre.
5. Point culminant : couleur forte, grand titre et une action claire.

Éviter trois chapitres successifs avec exactement le même arrangement titre + paragraphe + trois cartes. La page doit paraître conçue comme un ensemble, pas comme une suite de sections issues d'une bibliothèque de composants.

### 5.4. Règles de densité

- Un élément dominant par composition : un visage, une roue, une grande interface, un titre ou un résultat chiffré.
- Les informations secondaires ne rivalisent pas avec l'élément dominant.
- Limiter les mini-cartes dans une grande illustration à celles qui démontrent réellement un bénéfice ; une ou deux superpositions suffisent souvent.
- Ne pas compacter tous les chapitres pour réduire la hauteur totale. Éliminer plutôt les répétitions et les vides artificiels.
- Ne pas ajouter de contenu inventé pour remplir une carte vide.
- Le contenu utile au SEO et à l'accessibilité ne doit pas disparaître pour alléger visuellement le design.

---

## 6. Formes, textures, profondeur et icônes

### 6.1. Grammaire visuelle Okado

| Motif | Rôle | Usage |
|---|---|---|
| Grande courbe organique | Introduire un mouvement et relier texte/photo | Hero, quelques compositions de bénéfices |
| Surlignage acidulé | Accentuer le mot fort | Hero, éventuellement un autre titre majeur si justifié |
| Trois traits violets | Expression graphique de la surprise | Proximité d'un titre ou résultat |
| Trait manuscrit acidulé | Suggérer le mouvement et la spontanéité | Hero ou composition publicitaire ponctuelle |
| Forme lilas texturée | Installer une profondeur douce | Derrière une photographie ou un mockup |
| Orbite / roue abstraite | Rappeler la mécanique ludique | Démonstration ou CTA final |
| Transition ondulée | Relier deux grandes ambiances | Bas du Hero, exceptionnellement autre rupture majeure |

Les motifs doivent devenir une signature reconnaissable par répétition maîtrisée, pas une décoration omniprésente. Le Hero peut réunir plusieurs motifs car la maquette cible le demande ; ne pas copier ce niveau de décoration dans tous les chapitres.

### 6.2. Arrondis et bordures

- CTA principaux et sélecteurs de courte longueur : capsules si cela sert la nouvelle identité.
- Grandes compositions autonomes : 20–32 px de rayon, 16–24 px sur mobile, ou forme organique si pertinente.
- Surfaces fonctionnelles : 12–16 px indicatifs. Respecter les vrais styles de contrôles existants lorsqu'ils sont partagés.
- Les extraits d'interface doivent garder des proportions cohérentes avec le produit ; pas de déformation gratuite de leur forme.
- Un fond de section peut être sans bordure. Utiliser les traits pour les séparateurs, les limites des vrais champs, les éléments sélectionnables et les contrastes nécessaires.
- Éviter les conteneurs imbriqués (section dans carte dans sous-carte) si la hiérarchie est déjà évidente.
- Une bordure de contrôle doit être visible, même lorsque la bordure de séparation purement décorative est très discrète.

### 6.3. Grain et matières

Rechercher un grain léger, proche d'une impression publicitaire ou d'une photographie argentique, visible essentiellement dans certaines grandes images. Le grain n'est pas un filtre global appliqué à l'ensemble du DOM.

- Intégrer le grain dans une ressource photographique optimisée ou dans une petite texture statique locale ; il doit être discret à l'échelle réelle.
- Éviter `filter: blur()` massif, `backdrop-filter` plein écran, turbulence SVG animée, centaines de nœuds décoratifs et mélange de filtres.
- Les surfaces de formulaire et textes restent propres pour préserver leur contraste.
- Le fond texturé ne doit pas alourdir fortement la compression des images. Vérifier la qualité perçue et le poids transféré.

### 6.4. Ombres et perspectives

Les ombres servent à séparer les plans, non à décorer systématiquement les cartes.

- Ombre légère pour un extrait d'interface au premier plan ; ombre plus diffuse pour un objet posé dans une scène.
- Les ombres doivent partager une direction d'éclairage plausible.
- Inclinaison modérée des mockups statiques, typiquement 4–12° selon le visuel ; ne jamais déformer une roue en ellipse dans une galerie qui doit montrer le véritable jeu frontal.
- Un smartphone **interactif** reste stable, non incliné ou très peu incliné si cela ne gêne jamais les gestes, la lecture ou le focus. Ne pas lui appliquer un transform complexe qui fausse les coordonnées du grattage.
- Une image promotionnelle statique peut cadrer partiellement une interface si la zone pertinente est lisible ; les contenus interactifs, roues, QR et tickets nécessaires à l'usage ne doivent pas être coupés.

### 6.5. Icônes et logo

Réutiliser la bibliothèque d'icônes existante. Choisir un ensemble homogène, plutôt line icons avec un trait cohérent, d'environ 1,75–2 px pour une icône 24 px lorsque le système le permet. Dimensions usuelles : 16–20 px pour les contrôles, 20–28 px pour les arguments. Ne pas ajouter une dépendance uniquement pour quelques pictogrammes.

Le logo officiel Okado (symbole étoile dans son identité actuelle, logotype et mention existante selon le composant) est une ressource produit. Ne pas le redessiner à partir d'une maquette générée, modifier sa géométrie ou créer un nouveau symbole de marque. Conserver la navigation existante lors du lot Hero.

---

## 7. Direction photographique et production de visuels

### 7.1. Charte photographique

Les images doivent ressembler à une campagne éditoriale de marque destinée à des commerces indépendants, non à une banque d'images corporate. Chaque image doit être motivée par le message de son chapitre.

| Dimension | Prescription |
|---|---|
| Sujet | Clients et commerçants adultes, situations plausibles, interactions naturelles |
| Émotion | Joie, curiosité, surprise, attention, convivialité ; jamais caricaturale |
| Cadrage | Rapproché ou plan moyen ; point focal net, composition conçue pour le recadrage |
| Lumière | Naturelle ou mise en scène publicitaire crédible, chaude mais non orange systématique |
| Décor | Vrai commerce, matières et objets reconnaissables, détail de contexte sans surcharge |
| Couleurs | Riches, variées, cohérentes avec le sujet ; pas de teinte violette forcée |
| Texture | Grain discret, relief des matières, contraste maîtrisé |
| Casting | Diversité réaliste d'âges adultes, apparences, métiers et situations ; ne pas reproduire la même personne partout |
| Regard | Dirigé vers le geste, le téléphone ou l'interlocuteur ; regard caméra seulement si pertinent |
| Produit | Intégrer de vrais rendus après génération lorsque l'écran ou le support est informatif |

Les scènes sont des illustrations marketing, pas des témoignages ni des photographies de clients réels. Ne pas créer de faux noms de personnes, fausses citations ou fausses références commerciales.

### 7.2. Photographie du Hero : brief de génération de référence

**CIBLE :** obtenir une photographie indépendante, en haute définition, proche de la scène humaine de `Faites jouer vos clients avec Okado.webp`.

Brief à utiliser pour une génération ou une sélection de photo originale :

> Photographie publicitaire lifestyle contemporaine, prise dans un commerce indépendant chaleureux. Une jeune femme adulte, commerçante ou employée, porte un tablier prune foncé et un pull en maille crème, sourit spontanément en regardant un téléphone qu'elle tient naturellement à deux mains. Visage expressif, regard dirigé vers l'écran, mains anatomiquement plausibles. Lumière chaude et naturelle, profondeur de champ réaliste, arrière-plan de boutique vivant avec plantes, étagères et quelques fleurs, matières authentiques, grain argentique léger, composition éditoriale haut de gamme. Le sujet occupe plutôt la moitié droite ou le centre droit ; prévoir de l'espace autour de la tête, du visage et des mains pour un masque courbe et différents cadrages. Ne pas montrer l'écran du téléphone comme un mockup promotionnel. Aucun texte incrusté, aucun logo ajouté, aucun jeu ni affiche, aucune forme décorative intégrée à l'image, aucun cadre de site internet.

Contraintes supplémentaires : ne pas reproduire l'actrice ou la scène exacte de Pongo ; créer une photographie propre à Okado. Éviter l'impression de site réservé aux fleuristes ou instituts. Un arrière-plan de commerce généraliste convient tant que la chaleur de la scène cible est préservée.

**Livraison de l'asset :** source haute définition avec marge de recadrage ; version desktop orientée portrait ou rectangle vertical selon la zone effectivement occupée ; version mobile recadrée de manière intentionnelle (ou cadrage CSS vérifié). Un master de l'ordre de 1800–2400 px sur son grand côté est une base raisonnable, à adapter à la taille et la netteté souhaitées. Ne pas servir systématiquement le master au navigateur.

### 7.3. Intégrité des visuels produit

Pour une composition produit, privilégier la génération du décor, de la personne ou de la mise en scène, puis intégrer le **vrai rendu Okado**. Ne pas demander à un générateur de recréer librement une interface complexe avec du faux texte, des boutons fictifs et des chiffres inventés.

- Les maquettes IA sont des références de composition, pas des captures produit fiables.
- Les screenshots du logiciel proviennent de l'état actuel du produit, en environnement de démonstration.
- Les indicateurs illustratifs utilisent des données synthétiques cohérentes, non de vrais comptes ou données clients.
- Les maquettes statiques n'imitent pas des boutons fonctionnels sans indication de leur nature illustrative.
- Une campagne représentée sur affiche, téléphone, e-mail et confirmation doit utiliser la même enseigne fictive et des récompenses cohérentes.
- QR imprimés dans une illustration : utiliser un QR de démonstration contrôlé ou non opérationnel, ne pas exposer un QR de gain réel, un jeton de retrait ou une inscription involontaire.
- Les codes d'accès/PIN, identifiants, adresses e-mail et coordonnées affichés doivent être fictifs ou masqués ; aucun secret dans les ressources ni les logs.

### 7.4. Styles de compositions produit

**A — Le produit flottant :** un vrai téléphone et une affiche coordonnés, légèrement décalés en profondeur sur un fond coloré texturé. Le regard identifie immédiatement la roue ou le ticket. Approprié pour la découverte du produit sous le Hero ou les supports de communication.

**B — L'interface en action :** une grande capture réelle et un seul extrait de réglage ou confirmation au premier plan. La composition montre ce qu'il est possible de faire, non le nombre de fonctionnalités disponibles.

**C — Le geste réel :** un client joue, présente un QR ou reçoit un cadeau ; le produit apparaît dans le contexte de la scène. L'écran peut être incrusté après génération pour rester authentique.

**D — Le catalogue frontal :** plusieurs vrais écrans de jeu aux proportions constantes, couleurs natives, fond continu, affichage intégral, sans perspectives qui gênent la comparaison.

**E — La preuve éditoriale :** photographie de récompense ou de commerce, texte placé à côté en HTML, sans faux indicateur de performance.

### 7.5. Briefs réutilisables par scène

| Scène | Sujet et cadrage | À préserver / éviter |
|---|---|---|
| Fidélisation | Client adulte recevant un petit cadeau ou profitant d'une récompense, interaction humaine visible | Pas de remise d'argent ou trophée de casino ; pas de promesse de fréquence de retour |
| Animation commerciale | Affiche QR dans une vitrine ou sur un comptoir, commerce vivant | Utiliser une vraie affiche ou une composition réalisable ; pas de QR réel sensible |
| Relation client | Téléphone tenu naturellement, extrait réel du consentement | Montrer l'option facultative et le refus ; pas de collecte forcée, de CRM fictif ou de campagne envoyée |
| Retrait | Client présentant son QR et commerçant le scannant | Reprendre le vrai parcours, y compris étape de vérification/PIN si requise ; pas de faux statut |
| Restaurant | Café ou restaurant indépendant, scène conviviale et lumière naturelle | Récompenses plausibles et conformes aux exemples existants |
| Beauté | Institut contemporain, activité ou coffret de soins identifiable | Éviter de réduire tout le site à une esthétique cosmétique ; conserver VIS-31 approuvé |
| Commerce | Boutique accueillante, interaction ou produit découverte | Pas de références clients fictives présentées comme réelles |

### 7.6. Contrôle qualité de chaque asset

Avant intégration, vérifier à 100 % : anatomie, cohérence du regard et des mains, perspective, typographie des objets, lisibilité de l'écran, absence de marques parasites, qualité de recadrage, identité du jeu, données synthétiques et droits d'usage. Vérifier le résultat en situation réelle à 320, 390, 768 et 1440 px. Ne pas valider une image à partir de son seul nom de fichier ou du prompt de génération.

---

## 8. Composants d'interaction et détails UI

### 8.1. Boutons

| Variante | Style cible | Usage |
|---|---|---|
| Primaire | Fond violet officiel, texte blanc, forme capsule, flèche facultative | Démarrer l'essai, créer le premier jeu |
| Secondaire | Fond transparent/clair, contour prune, texte prune, capsule | Découvrir le fonctionnement ou tester un jeu selon le contexte réel |
| Primaire sur fond sombre | Surface claire ou accent à fort contraste, texte foncé | CTA dans une section immersive ; vérifier contraste et cohérence |
| Lien éditorial | Texte violet ou encre, flèche si utile, soulignement au focus/hover | Exploration d'un secteur, guide, informations |
| Contrôle d'interface | Style fonctionnel distinct du CTA d'inscription | Sélecteurs, filtres, curseurs, FAQ, navigation de galerie |

Hauteur cible des CTA : 54–60 px, jusqu'à 64 px dans le Hero lorsque l'équilibre le permet ; 52–56 px sur mobile. Padding horizontal 24–32 px desktop, adaptable mobile. Ne pas réduire excessivement la taille d'un texte pour aligner deux boutons. Sur écran étroit, empiler les CTA si nécessaire. Même hauteur pour deux CTA côte à côte. Les états hover, focus visible, pressé et disabled doivent être discernables.

### 8.2. Sélecteurs et filtres

- Employer des contrôles visuellement homogènes, avec états sélectionnés explicites, `aria-pressed` ou sémantique appropriée à l'implémentation réelle.
- Un filtre est différent d'un CTA d'inscription. Ne pas multiplier les boutons violets dominants.
- Les groupes de filtres s'enroulent ou disposent d'un défilement horizontal intentionnel et accessible. Pas de débordement du document.
- Ne pas changer le sens de la sélection, la persistance ou les filtres croisés sous prétexte d'améliorer le style.
- Une information éditoriale telle que « Du QR code au cadeau » n'est pas une carte blanche ressemblant aux boutons du sélecteur.

### 8.3. Formulaires, simulateur et erreurs

- Labels visibles, champs numériques utilisables au clavier et au tactile, unité explicite.
- Contrôles de hauteur confortable (au moins 44 px visés pour les cibles tactiles), états de focus non masqués et erreurs compréhensibles.
- Ne pas remplacer un véritable champ par un texte illustratif ou un curseur non fonctionnel.
- Les résultats dynamiques, prix, périodes et conditions sont en HTML, pas dans une image.
- Les annonces accessibles restent pertinentes et n'inondent pas le lecteur d'écran lors d'un glissement de curseur.
- Conserver les états de saisie invalides, vides, décimaux et hors plage autorisés par la logique existante.

### 8.4. Mouvement

**CIBLE :** micro-interactions brèves, environ 150–250 ms pour les contrôles, 250–400 ms pour les transitions légères si elles sont utiles. Privilégier `opacity` et `transform` localisés sans modifier les dimensions du contenu.

- Pas d'animation d'entrée indispensable pour afficher le H1, l'image LCP ou les CTA.
- Pas de scroll-jacking, de parallaxe globale, de curseur personnalisé ou de boucles décoratives distrayantes.
- Respecter `prefers-reduced-motion` ; réduire les transitions décoratives, préserver les retours fonctionnels.
- Les vraies animations de jeu restent du ressort du moteur existant et doivent conserver leurs alternatives accessibles.
- Ne pas introduire une nouvelle bibliothèque d'animation pour le Hero ou les formes décoratives.

## 9. Hero cible — spécification de composition haute fidélité (DA-02 / DA-03)

### 9.1. Référence et intention

La maquette `Faites jouer vos clients avec Okado.webp` est la référence de ce chapitre. Elle représente un premier écran éditorial de 1448 × 1086 px, avec une personne souriante dans un commerce, des titres sombres très grands, un surlignage acidulé, des formes organiques et une transition violette en bas.

La référence avant évolution, `image(6).webp`, montre le Hero précédent : texte à gauche, surtitre, seconde phrase violette, affiche et jeu Maison Sépia dans un conteneur rectangulaire à bordure, peu de présence humaine. La transformation doit porter sur l'ensemble de la composition, pas seulement sur le remplacement de l'image.

**Important :** le logo et les boutons de navigation dessinés dans la cible ne sont pas la référence à intégrer. La navigation actuellement fonctionnelle reste inchangée.

### 9.2. Contenus du premier écran

| Élément | Contenu / décision |
|---|---|
| Surtitre | Supprimer « LE MARKETING LUDIQUE DES COMMERCES DE PROXIMITÉ » du Hero selon la maquette. Vérifier que les termes utiles restent couverts par le contenu et les métadonnées existants. |
| H1 | « Faites jouer vos clients. Donnez-leur envie de revenir. » |
| Description | « Créez des roues de la fortune et des tickets à gratter à votre image. Vos clients jouent grâce à un simple QR code, sans application. » |
| CTA principal | « Créer mon premier jeu » ; conserver l'inscription et l'attribution existantes. |
| CTA secondaire | « Voir comment ça marche » ; destination : vraie ancre de la section Fonctionnement. Adapter le suivi de ce CTA de manière cohérente, sans modifier les autres liens Tester un jeu. |
| Réassurance | « 30 jours gratuits » · « Sans carte bancaire » · « Sans engagement », sous réserve des conditions commerciales réelles inchangées. |
| Image | Photo humaine de la section 7.2, sans affiche ou page de jeu promotionnelle. |

Le H1 reste sémantiquement unique. Préserver les ponctuations et les mots. Aucun saut de ligne ne doit isoler le trait d'union de « Donnez-leur ». Le surlignage de « envie de revenir. » ne doit pas introduire de duplication du titre pour les lecteurs d'écran.

### 9.3. Composition à 1440 px

Schéma de principe, non une maquette pixelisée :

```text
┌──────────────────── NAVIGATION EXISTANTE ────────────────────┐
│ Logo officiel           Menus existants             Connexion │
├───────────────────────────────────────────────────────────────┤
│                       forme lilas     ╭────── PHOTO ──────────┤
│  Faites jouer                        ╱                        │
│  vos clients.                       ╱    commerçante          │
│                                    ╱     souriante            │
│  Donnez-leur       traits violets │                          │
│  [envie de revenir.]              │       téléphone          │
│                                    ╲      tenu en main        │
│  Description                        ╲                         │
│                                       ╲                       │
│  [CTA principal] [CTA secondaire]       │                     │
│  cadeau • carte bancaire • engagement   ╲                    │
│                              trait acidulé ╲                 │
├────────────── transition organique violet / lilas ────────────┤
│                  CHAPITRE PRODUIT SUIVANT                      │
└───────────────────────────────────────────────────────────────┘
```

Repères de mise en page (estimations de conception dérivées de l'image cible, pas de mesures de CSS Pongo) :

- Le Hero occupe toute la largeur de la fenêtre sous la navigation. Le texte commence environ 4–5 % après le bord gauche (ordre de grandeur : 64–80 px à 1440). La photographie rejoint le bord droit.
- Zone de texte : environ 50–55 % de la largeur. Zone photographique : environ 45–50 %, avec un masque courbe et un recouvrement décoratif maîtrisé. Le point focal ne doit pas être derrière le texte.
- Visuellement, le bloc titre commence vers le premier cinquième de la composition après le header, puis enchaîne description, boutons, réassurance. Ne pas centrer mécaniquement chaque élément si cela nuit à l'équilibre.
- La photo s'étend sur l'essentiel de la hauteur du Hero. Les formes sont positionnées par rapport au Hero lui-même, pas à l'ensemble du document.
- La maquette cible présente un Hero volontairement ample. Cible desktop : environ 750–950 px hors navigation pour les écrans larges/hauts ; réduire la densité verticale sur les écrans plus bas sans contraindre le texte. Utiliser une hauteur minimale adaptative, jamais une hauteur fixe qui coupe le contenu.
- Les marges, tailles du H1 et largeur de texte doivent être ajustées conjointement pour obtenir une composition proche des quatre lignes cibles, sans raccourcir artificiellement le titre.

### 9.4. H1 et surlignage

Composition privilégiée sur grand écran :

```text
Faites jouer
vos clients.
Donnez-leur
envie de revenir.
```

- `Manrope`, graisse 800, autour de 80–96 px sur grand écran et interligne proche de 1,0–1,08.
- Toutes les lignes sont en `ink`, pas de deuxième phrase entièrement violette.
- La dernière ligne est soutenue par une forme acidulée. Sa largeur suit le texte avec un léger débord de quelques pixels ; sa hauteur encadre optiquement les glyphes sans remplir la ligne précédente.
- Le groupe de trois traits violets se trouve à proximité de la troisième ligne, dans un espace disponible, pas devant une lettre. Si aucune place ne subsiste à un point de rupture, déplacer ou masquer cette décoration uniquement.
- Éviter la coupure « Donnez- / leur » ; utiliser un segment insécable à cette échelle, ou des règles de retour à la ligne adaptées. Ne pas rendre tout le H1 insécable.
- Ne pas forcer de `<br>` identiques partout. Autoriser la relecture naturelle à la largeur, au zoom et à la taille de police choisie.

Exemple d'approche CSS indicative, à adapter après audit du composant existant :

```css
.hero-title {
  font-family: var(--font-manrope, Manrope), sans-serif;
  font-size: clamp(2.125rem, 5.6vw, 6rem);
  font-weight: 800;
  line-height: 1.035;
  letter-spacing: -0.042em;
  color: var(--ce-ink);
  overflow-wrap: normal;
}
.hero-title .keep-word {
  white-space: nowrap;
}
.hero-title .highlight {
  color: inherit;
  background: var(--ce-acid);
  border-radius: 0.4em 0.28em 0.42em 0.32em;
  padding-inline: 0.1em;
  box-decoration-break: clone;
  -webkit-box-decoration-break: clone;
}
```

Ce surlignage CSS est une solution de secours simple. Pour atteindre exactement l'aspect organique de la cible, préférer un pseudo-élément ou un SVG léger dont la géométrie suit le groupe de mots, sans perturber le flux. Tester les débords du surlignage à chaque largeur.

### 9.5. Photographie et masque

1. Générer/sélectionner la photo seule selon le brief de la section 7.2.
2. Réserver la zone photographique et son ratio dans le layout. Utiliser un vrai élément image lorsque pertinent pour les performances et la sémantique.
3. Construire la courbe au moyen d'un masque SVG, d'un `clip-path` ou d'une forme de fond superposée. Le choix technique dépend du rendu et de la compatibilité des navigateurs.
4. La courbe doit évoquer une grande forme organique continue : éviter un rectangle arrondi, une forme en S excessivement étroite ou une diagonale rigide.
5. Régler `object-position` et le cadrage par plage de largeurs. Garder tête, visage, sourire et mains visibles. L'arrière-plan donne du contexte sans concurrencer le sujet.
6. Placer derrière la photo une forme lilas texturée, partiellement visible dans sa partie supérieure gauche. Elle ne doit pas ressembler à un deuxième cadre de carte.
7. Ajouter, si le résultat reste proche de la cible, un rappel lilas discret en haut à gauche, strictement dans le Hero ; ne pas recouvrir ou modifier le header.
8. Ajouter le trait manuscrit acidulé au bas du visuel ; s'il recouvre une zone informative ou le visage, le déplacer. Ne pas le rendre interactif.

L'image ne doit contenir ni le texte de la landing, ni les boutons, ni le logo, ni les motifs décoratifs de la page. Les éléments du design restent indépendants et éditables dans le code. L'image de maquette entière n'est jamais un asset de production.

### 9.6. Transition vers le chapitre suivant

La base du Hero est une forme ondulée, associant violet profond, violet de marque et lilas, comparable à la cible. Préférer un SVG simple, pleine largeur, avec hauteur responsive d'environ 56–100 px desktop et 36–64 px mobile selon l'équilibre réel.

- Le bord du SVG doit rejoindre le fond réel de la section suivante, sans trait blanc de rasterisation.
- Pas de succession de vagues entre tous les chapitres. Il s'agit d'une transition signature.
- Ne pas rogner le texte, la photo ou les boutons par le masque de transition.
- Dans le lot Hero seul, la transition doit respecter le fond de la section existante. Ne pas introduire une nouvelle section produit sans validation de son périmètre.

### 9.7. CTA et réassurance

- Deux CTA capsules alignés sur grand écran, de hauteur identique, visuellement distincts du header.
- CTA primaire violet, flèche légère, aucune animation permanente.
- CTA secondaire bordure prune, sans faux état de sélection.
- Réassurance en ligne sans conteneurs séparés, avec pictogrammes cadeau, carte bancaire et poignée de main. Petits séparateurs violets facultatifs.
- Si l'espace manque, la réassurance s'enroule en deux lignes naturelles ou s'empile. Ne pas supprimer un argument sur mobile.
- Vérifier les destinations réelles, l'événement `start_trial` et les propriétés de suivi existantes ; pour le secondaire, recenser l'ancre Fonctionnement et l'événement associé avant de remplacer le lien de la démo. Ne pas inventer un nouveau nom d'événement si une convention de tracking couvre déjà ce cas.

### 9.8. Comportement responsive du Hero

| Largeur / viewport | Composition attendue |
|---|---|
| 1920 × 1080 | Contenu ancré à une grille large, grande photo ; ne pas étirer le titre au-delà d'une largeur confortable ni laisser un vide entre les deux zones. |
| 1440 × 900 | Référence desktop : 50/50 environ, titre à fort impact, photo jusqu'au bord droit. La transition peut apparaître en bas ou après défilement selon la hauteur. |
| 1280 × 720 | Titre légèrement réduit, gouttières contrôlées, CTA principal rapidement visible. Photo et formes adaptées sans gêner le texte. |
| 1280 × 600 | Densité verticale ajustée, header non masquant, aucune découpe due à une hauteur fixe. Défilement normal accepté. |
| 1024 × 900 | Examiner si deux colonnes restent lisibles ; passer à une composition verticale si la largeur du H1 ou le visage deviennent insuffisants. |
| 768 × 1024 | Véritable layout tablette ; texte et visuel confortables, sans titre décentré, photo recadrée indépendamment. |
| 390 × 844 | Titre, description, CTA, réassurance, puis photo. Éviter une photo qui repousse l'inscription hors du parcours logique. Accent acidulé adapté aux lignes. |
| 320 × 844 | Aucun débordement, boutons lisibles, ponctuation correcte, titres et formes non tronqués ; privilégier l'empilement et une marge raisonnable. |

L'ordre de lecture mobile doit rester logique dans le DOM : H1 → description → actions → réassurance → illustration si informative. Ne pas ajouter deux copies de H1 ou deux groupes de CTA pour obtenir des dispositions différentes.

### 9.9. Critères d'acceptation du Hero

- [ ] La navigation réelle est inchangée visuellement et fonctionnellement.
- [ ] Le nouveau Hero est reconnaissable comme la maquette cible à une même largeur d'écran, et pas simplement comme le Hero actuel avec une autre image.
- [ ] Manrope est réellement chargée et utilisée sur le H1 ; la graisse, la taille et l'interligne calculés sont vérifiés.
- [ ] Le H1 est unique, sombre, massif, bien réparti ; « Donnez-leur » n'est pas coupé de manière disgracieuse.
- [ ] Le surlignage est derrière la bonne expression, organique et lisible sur toutes les tailles.
- [ ] La photo est humaine, originale, professionnelle, intégrée jusqu'au bord droit en desktop et conserve son sujet en mobile.
- [ ] Aucun mockup de roue, affiche ou notification de gain n'est ajouté au Hero ; les ressources Maison Sépia sont conservées pour la suite.
- [ ] Les formes lilas, les trois traits, le tracé acidulé et la transition sont cohérents, légers et ne recouvrent aucun contenu essentiel.
- [ ] Les CTA ont le bon texte, la bonne destination, un focus visible et le suivi analytique adapté.
- [ ] Les arguments commerciaux sont exacts et lisibles, avec pictogrammes cohérents.
- [ ] Le rendu reste utilisable à 320 px, au zoom et sur écran dense.
- [ ] Les captures comparatives ont été réellement inspectées ; les dimensions d'image et performances sont mesurées.
- [ ] Aucun changement non autorisé dans les autres chapitres, les jeux ou l'application.

---

## 10. Architecture cible de la landing entière

### 10.1. Séquence proposée après réception du Hero

L'ordre suivant donne une intention narrative. Il ne prescrit pas de déplacer immédiatement les composants existants : toute modification d'ordre ou création de chapitre doit être validée dans son lot, après inventaire des ancres et événements. Les chapitres de la SFD restent tous présents.

| Étape | Message dominant | Famille de composition | Ressources principales |
|---|---|---|---|
| Navigation | Accéder et commencer | Header actuel sobre | Logo réel, liens existants |
| Hero | Donner envie de faire revenir les clients | Scène humaine et promesse éditoriale | Photo originale, formes signature |
| Découverte du produit | Comprendre immédiatement ce qu'Okado permet de créer | Grande composition publicitaire | Affiche Élégance / Maison Sépia, Signature Glossy, éventuel vrai ticket |
| Bénéfices | Fidéliser, animer, développer la relation client | Trois compositions éditoriales distinctes | Photos humaines, support, consentement authentique |
| Fonctionnement | Passer de la création à la récompense | Récit illustré en quatre étapes | VIS-13 à VIS-16 |
| Démonstration | Vivre le parcours client | Chapitre immersif interactif | VIS-17 à VIS-19, six scénarios |
| Modèles | Explorer les possibilités créatives | Exposition de vrais jeux | Catalogue dynamique et aperçus |
| Espace marchand | Piloter l'opération avec simplicité | Grands extraits d'interface en profondeur | VIS-24 à VIS-29 |
| Récompenses | Maîtriser les lots et leurs conditions | Composition éditoriale + bibliothèque interactive | VIS-30 à VIS-32 |
| Secteurs | Se projeter dans son métier | Triptyque photographique | VIS-33 à VIS-35 |
| Visibilité locale | Mieux valoriser son établissement | Encart éditorial identifié | Fiche stylisée sans données inventées |
| Rentabilité et prix | Comprendre le coût et le seuil de rentabilité | Interaction + offre claire | VIS-36, VIS-37 |
| FAQ | Lever les freins | Respiration éditoriale | Vraies questions et réponses |
| CTA final | Passer à l'action | Point culminant violet | VIS-38 |
| Footer | S'orienter et trouver les informations | Fond clair sobre | Liens, mentions, consentement |

Le chapitre de découverte est une proposition explicite issue de la décision de ne plus afficher le produit dans le Hero. Il peut être réalisé en redistribuant les ressources existantes plutôt qu'en créant un nouveau chapitre lourd. La démonstration complète reste distincte. Ne pas créer un doublon de tous les arguments ou des mêmes visuels.

### 10.2. Partition chromatique indicative

- Hero : blanc chaud + photo + lilas + un accent acidulé.
- Découverte produit : grand fond coloré lilas ou autre contraste propre à la campagne ; le jeu conserve sa palette.
- Bénéfices : retour au clair, grandes photographies et une composition avec fond de couleur ponctuel.
- Fonctionnement : clair ou lilas doux, quatre visuels distincts ; pas quatre cartes denses et bordées.
- Démo : violet profond, contraste clair, une zone scénique.
- Galerie : fond calme qui laisse les couleurs des jeux s'exprimer.
- Espace marchand : un ou deux grands fonds éditoriaux colorés, surfaces UI lisibles.
- Récompenses et secteurs : photographies aux palettes naturelles, fonds clairs et accent choisi.
- Visibilité locale : encart distinct, par exemple lilas ou vert pâle avec texte sombre.
- Rentabilité : surface claire et résultat contrasté ; offre tarifaire sobre.
- FAQ : papier, séparateurs.
- Final : violet profond ou encre, quelques motifs de rappel, CTA fort.

**Ne pas appliquer cette partition comme une succession mécanique d'aplats arc-en-ciel.** La couleur sert le rythme et la compréhension. Certains chapitres peuvent partager un fond si cela rend la progression plus fluide.

---

## 11. Spécifications par chapitre (lots futurs)

### 11.1. Découverte produit immédiatement sous le Hero

**Objectif :** après la promesse humaine, rendre le produit tangible sans obliger à aller directement au moteur de démonstration.

**CIBLE :** une composition publicitaire à deux zones, texte court et grand visuel produit. Par exemple, fond clair côté texte, grand panneau lilas légèrement texturé à droite, avec téléphone Signature Glossy et affiche Élégance Maison Sépia. Le téléphone et l'affiche sont superposés comme deux objets de la même campagne. Une alternative peut être une scène de support en magasin avec un vrai téléphone au premier plan.

- Réutiliser les ressources Maison Sépia harmonisées et approuvées. Le site ne doit plus être entièrement dessiné dans cette palette, mais la cohérence interne de la campagne reste impérative.
- Montrer clairement les deux mécaniques existantes au moyen des vrais aperçus ou du texte, sans inventer d'autres formats.
- Proposition éditoriale à adapter au contenu existant : « Des jeux à votre image, prêts à faire vivre votre commerce. » Ne pas transformer cette phrase en nouvelle promesse fonctionnelle.
- Ne pas ajouter un CTA concurrent si le chapitre voisin en possède déjà un ; un lien vers la démo peut être pertinent et doit utiliser la vraie destination.
- Veiller à ne pas précharger les images de ce chapitre si elles sont réellement hors écran ; vérifier le LCP du Hero en navigation normale.

**Recette :** le jeu et le support sont lisibles, l'identité de la campagne est cohérente, aucun doublon de moteur interactif, aucune perte de contenu commercial.

### 11.2. DA-04 — Bénéfices commerciaux

**Objectif :** vendre les bénéfices, pas afficher trois fiches de fonctionnalité identiques.

Conserver les trois bénéfices existants : « Fidélisez vos clients », « Animez votre commerce », « Développez votre relation client ». Préserver les textes précis du candidat validé, en particulier les précautions sur les contacts, le consentement et les avis Google.

**Composition cible :** trois grandes scènes éditoriales avec un vrai visuel dominant. Un titre commun peut les introduire. Alterner le côté texte/image, ou utiliser une grande scène principale puis deux compositions complémentaires ; éviter trois petites cartes en rangée avec les mêmes proportions.

| Bénéfice | Mise en scène recommandée | Critère de qualité |
|---|---|---|
| Fidélisation | Photo d'une cliente ou d'un client recevant une récompense, une expression humaine visible ; éventuellement un véritable extrait de confirmation | L'émotion est perceptible et le bénéfice n'est pas réduit à un pictogramme de cadeau |
| Animation | Grand support QR en situation de commerce, ou personne jouant réellement ; couleur de campagne contrastée avec le décor | On comprend la présence en établissement et l'expérience de jeu |
| Relation client | Une vraie représentation du consentement avec une grande mise en scène ; réutiliser le principe VIS-12 du carnet de contacts ou le vrai parcours | Collecte légitime et consentement facultatif compris, pas de CRM ou campagne fictive |

Chaque composition peut avoir 320–480 px de hauteur indicative sur desktop selon ses visuels, mais ne pas imposer des hauteurs fixes. Le mobile présente titre, texte puis visuel, avec des espacements cohérents. Préserver l'ancre `#fonctionnalites` si elle est toujours celle du composant ; vérifier l'inventaire réel.

### 11.3. DA-05 — Comment ça marche

**Objectif :** faire comprendre le parcours complet en quatre étapes, sans jargon.

Conserver le titre « Votre premier jeu en quatre étapes » et les quatre étapes existantes :

1. Créez votre jeu.
2. Affichez votre QR code.
3. Vos clients jouent.
4. Donnez-leur envie de revenir.

**CIBLE :** une grande composition éditoriale avec titre massif puis quatre illustrations à la même échelle optique. Utiliser les véritables illustrations retravaillées à la suite de la recette propriétaire. La narration doit représenter une campagne cohérente : éditeur → supports → joueur → récompense.

- Photos/visuels de ratio proche de 4:3 ou 1:1, selon les masters ; même hauteur optique sur grand écran, sans crop destructeur.
- Les numéros 01–04 ou 1–4 et une flèche discrète peuvent structurer le récit. Ne pas ajouter d'icône concurrente si le visuel suffit.
- Préférer des titres et textes directement posés sur le fond plutôt qu'une carte bordée complète par étape.
- Sur tablette, grille 2 × 2 si elle est plus lisible. Sur mobile, une étape par rangée ou une composition compacte image/texte testée ; pas de carrousel obligatoire pour lire le parcours.
- L'étape 4 représente le véritable gain et ses modalités, sans faire croire à un achat garanti. Les captures de l'e-mail de gain ou du QR doivent correspondre au scénario réel.
- Conserver le CTA de cette section et son attribution. Vérifier l'ancre utilisée par le nouveau CTA secondaire du Hero.

### 11.4. DA-06 — Démonstration interactive

**Objectif :** une expérience produit spectaculaire mais réellement utilisable.

Conserver le vrai `DemoExplorer` / moteur de démonstration et ses six combinaisons (Restaurant, Beauté, Boutique × Roue, Ticket à gratter). Conserver le parcours jusqu'à la confirmation et l'e-mail simulé, le CTA post-jeu et l'alternative accessible au grattage.

**CIBLE graphique :** grand chapitre immersif sur fond violet profond ou composition colorée cohérente. Texte à gauche et véritable smartphone dominant à droite ; panneau scénique avec décor photographique ou texture discrète. Titre du type « À vous de jouer. » si c'est le contenu actuel. Les contrôles sont clairement identifiables, contrastés et regroupés.

- Un vrai téléphone frontal, aux proportions réalistes et stables. Ne pas changer sa taille en fonction du type de jeu, du résultat ou de l'e-mail.
- Le contenu intérieur s'adapte au cadre avec un défilement interne naturel si nécessaire ; pas de mise à l'échelle déformante ou de troncature des interactions.
- Ne pas utiliser de perspective qui fausse les gestes ; réserver les téléphones inclinés aux visuels promotionnels statiques.
- Disposer « Du QR code au cadeau » et son texte directement dans la zone éditoriale, sans carte blanche qui ressemble aux boutons. Un filet ou un petit pictogramme suffit.
- Le véritable ticket à gratter garde sa composition, ses proportions et son contraste ; son revêtement ne doit pas sembler artificiel ou illisible. Ne pas modifier le moteur ou la distribution des gains.
- Après le jeu, un seul CTA de conversion dans l'état prévu, pas plusieurs boutons ajoutés au décor.
- Sur mobile, contrôles et introduction puis téléphone ; CTA post-jeu à un emplacement cohérent, jamais masqué par le header ou le bouton de confidentialité.
- Conserver `#demo` et la présélection de la démo boutique via `#demo-retail` si ces ancres existent toujours.

**Recette :** six combinaisons × profils, transitions entre mécaniques, états initial/gain/confirmation/e-mail, cadre stable, gestes et alternative clavier, aucun vrai contact ou envoi d'e-mail créé pendant les tests.

### 11.5. DA-07 — Les modèles Okado

**Objectif :** faire de la diversité des modèles un atout de désirabilité, non une succession de catégories génériques.

**IMPÉRATIF :** la source de vérité est le véritable catalogue produit. Les 40 modèles recensés lors de la dernière recette propriétaire constituent un repère historique, non un nombre à figer si le catalogue évolue. Vérifier le nombre, les identifiants, disponibilités et exceptions marketing documentées avant intervention.

**Composition cible :** titre de grande taille, introduction courte, vrais filtres, galerie de téléphones au premier plan. Fond neutre ou clair. Leurs couleurs et styles font la richesse du chapitre. Utiliser un défilement horizontal intentionnel ou une grille existante accessible selon le comportement validé.

- Aperçus générés depuis les véritables rendus de jeu au format intérieur exact du mockup. Une proportion de smartphone proche de 9:19,5 est un repère, pas une contrainte à imposer à tous les fichiers.
- Aucun remplissage blanc artificiel en bas, étirement, coupe de roue ou de ticket, ni `object-fit: cover` destructeur pour corriger un mauvais ratio.
- Si une zone de fond appartient réellement au jeu, la préserver. Distinguer une anomalie du pipeline de capture d'un élément du modèle produit.
- Roues entièrement visibles, proportion circulaire en vue frontale. Tickets lisibles, zone de grattage identifiable.
- Signature : montrer son intérêt via une véritable personnalisation avec fond et identité fictive travaillés. Signature Glossy distinct et cohérent avec ses possibilités réelles.
- Beauty Tech : contraste vérifié, sans modifier silencieusement les jeux marchands existants.
- Les modèles Voyages & tourisme sont répartis dans la galerie ; ordre déterministe et varié, pas de regroupement systématique en fin ni de mélange aléatoire à chaque rendu.
- Conserver les filtres croisés, les noms, modales, flèches, gestes tactiles, gestion du focus et contrôles d'exhaustivité. Ne pas remplacer les modèles par des cartes illustrées « Voyage », « Soldes », « Gourmand » sans véritable jeu.
- Les agrandissements utilisent des ressources plus détaillées que les miniatures si nécessaire ; ne pas télécharger le fichier HD de tous les modèles au premier écran.

**Recette :** inspection de toutes les miniatures et modales, vérification à 320/390/768/1440, filtres et clavier, cohérence du catalogue et absence d'anomalie de cadrage. Conserver `#modeles` si présent.

### 11.6. DA-08 — Votre espace marchand

**Objectif :** montrer qu'Okado simplifie le pilotage d'une opération. Le tableau de bord doit être lisible, pas un décor indistinct derrière six pictogrammes.

Conserver les six familles fonctionnelles existantes. Le Bento historique 8+4 / 4+4+4 / 12 constitue une base fonctionnelle, pas une obligation de conserver six petites cartes identiques dans la nouvelle DA. Une future composition peut privilégier deux grands chapitres (pilotage / personnalisation) et des extraits de preuve complémentaires. Tout changement d'organisation doit conserver les six informations et leur ordre logique.

| Famille | Mise en scène cible | Contraintes |
|---|---|---|
| VIS-24 — Vue d'ensemble | Grande capture réelle récente, à l'échelle utile ; extrait KPI ou activité en premier plan si nécessaire | Données synthétiques, mention « Indicateurs illustratifs », pas d'ancienne plateforme ni d'indicateurs fictifs |
| VIS-25 — Personnalisation | Smartphone montrant le vrai jeu + panneau de réglages lisible | Six catégories : Modèles, Logo, Couleurs, Texte, Fond, Autres réglages ; pas de fausse interactivité |
| VIS-26 — Récompenses | Extrait des paramètres du lot, chiffres lisibles en HTML si utile | Probabilité, stock, coût estimé et conditions conformes ; montant insécable et nom du lot visible |
| VIS-27 — Supports | Vraies affiches A4/A5/QR seul dans une composition de campagne | Ne pas inventer de format ou fonctionnalité d'impression ; QR contrôlé |
| VIS-28 — Gains | Téléphone client avec QR individuel et vrai parcours de validation marchand | Scan, vérification/PIN si requis, retrait enregistré ; ne pas présenter la recherche manuelle dans le dashboard comme obligatoire |
| VIS-29 — Contacts et consentements | Extrait de la liste de contacts et états réels de consentement | Consentement facultatif indépendant du jeu et du gain ; pas de CRM omnicanal ou envoi fictif |

**Style :** surfaces marketing colorées de grande échelle, extraits blancs ou clairs lisibles, superposition limitée. Les captures sont réelles, les textes explicatifs restent en HTML. Pas de screenshot entier réduit jusqu'à illisibilité. Les liens réellement fonctionnels, notamment le lien de suivi des gains, restent présents.

**Responsive :** à 768 px, ne jamais réintroduire le défaut historique où trois cartes n'occupaient ensemble que la moitié d'une grille à douze colonnes. Dashboard pleine largeur puis deux colonnes confortables, ou composition éditoriale verticale. Mobile : une composition par rangée, avec capture adaptée et possibilité d'agrandissement si elle existe. Conserver `#suivi`.

### 11.7. DA-09 — Bibliothèque de récompenses

**Objectif :** projeter le commerçant dans des récompenses réalistes et personnalisables, sans donner l'impression d'un catalogue imposé.

**CIBLE :** titre éditorial, trois photographies inspirantes (restaurant, beauté, commerce) et vraie bibliothèque interactive. Éviter de faire disparaître les exemples en les remplaçant par trois cartes promotionnelles vagues.

- VIS-30 : dessert identifiable sur desktop et mobile.
- VIS-31 : conserver la photographie du véritable coffret de soins approuvé, pas l'ancienne remise de serviettes.
- VIS-32 : produit découverte ou cadeau commerce identifiable.
- Les photos ont une intention propre, différente des photos d'intérieur des secteurs.
- Pour les trois secteurs, conserver les exemples, probabilités indicatives, coûts estimés et conditions actuellement validés. Si le coût d'une remise dépend d'un panier de référence, conserver l'hypothèse explicite (par exemple 10 % d'un panier hypothétique de 50 € correspond à 5 € de remise, uniquement lorsque c'est bien l'exemple réel affiché).
- Ne pas inventer de probabilités, stocks ou coûts pour rendre les colonnes symétriques. Si une donnée manque, demander un arbitrage ou afficher une indication honnête ; les exemples ne sont pas des réglages imposés ni des résultats constatés.
- Harmoniser les trois sélecteurs et les liens « Essayer cet univers » / « Choisir les lots et leurs conditions ». Sur mobile : trois sélecteurs homogènes si les textes le permettent, ou trois pleine largeur. Ne pas inventer un guide manquant pour obtenir une symétrie.
- Préserver le vrai `GiftSuggestions`, ses événements, ses destinations et ses conditions. Un panneau de résultat sombre peut servir l'éditorial, sans grand vide de remplissage.

### 11.8. DA-10 — Secteurs d'activité

**Objectif :** faire comprendre qu'Okado s'adapte aux commerces indépendants, non à un seul univers visuel.

Conserver les trois secteurs actuels : Beauté & bien-être, Restaurants & cafés, Boutiques & commerces, avec leurs descriptions et destinations réelles. Préserver l'ordre validé et `#cas-usage` si présent.

**CIBLE :** grande série de photographies éditoriales, format paysage autour de 3:2, titre et texte en dehors de l'image, présentation sans carte bordée systématique. Les photographies montrent le contexte du métier et une atmosphère commerciale réelle. Elles ne répètent pas les photos de cadeaux de la bibliothèque.

- Les vrais liens vers les pages métiers sont conservés (`/instituts-beaute`, `/restaurants` lorsqu'ils sont toujours les destinations existantes). Le lien boutique doit conserver sa véritable destination et la présélection de la démo, notamment `#demo-retail` si elle existe.
- Ne pas créer de pages fictives ou réutiliser un lien de Pongo.
- La mention générique sur les commerces illustrés a été supprimée à la demande du propriétaire : ne pas la réintroduire automatiquement. Les images ne doivent toutefois jamais être présentées comme des références clients ou témoignages.
- Sur tablette, trois images si elles restent suffisamment grandes, sinon composition 2+1 équilibrée ou verticale. Mobile : une scène et son contenu par rangée.

### 11.9. Visibilité locale — chapitre de bénéfice dédié

**Objectif :** valoriser explicitement le bénéfice de visibilité locale sans inciter à des avis conditionnés à un gain.

Conserver le véritable encart créé lors de la recette propriétaire. Présenter un titre fort (par exemple « Renforcez votre visibilité locale sur Google. » si c'est le titre actuel), une description courte et une précision lisible sur l'indépendance des avis.

**CIBLE graphique :** encart éditorial sur fond distinct, avec un grand titre, un extrait stylisé de fiche/localisation ou une illustration de commerce et un repère Google si l'usage de la marque est conforme. Ne pas fabriquer de note, étoiles attribuées, nombre d'avis, capture de fiche réelle ou résultat chiffré.

**IMPÉRATIF :** les avis sont facultatifs. Leur publication ne conditionne ni la participation ni l'obtention d'un gain. Ne pas présenter Okado comme publiant les avis, améliorant automatiquement le classement Google, répondant aux avis ou garantissant une hausse de trafic. Respecter les fonctionnalités et conditions actuelles. La précision ne doit pas être réduite à des caractères illisibles.

### 11.10. DA-11 — Rentabilité et tarification

**Objectif :** aider le commerçant à comprendre le coût de son animation et le nombre d'achats additionnels nécessaires pour le couvrir.

Conserver la vraie composition fonctionnelle `BreakEven` + tarification localisée (`LocalizedPrice` ou leurs successeurs réels). L'introduction et le résultat doivent être commercialement explicites. Le design ne modifie pas le modèle économique.

**Composition cible :** un chapitre clair, titre de grande taille, simulateur et offre côte à côte (environ 55/45 ou proportions adaptées). Le résultat peut être un grand bloc contrasté prune ou violet à l'intérieur du simulateur. La carte tarifaire ne doit pas devenir une petite note marginale.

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

### 11.11. DA-12 — FAQ

**Objectif :** lever les freins avant l'inscription ; créer une pause graphique.

- Conserver les dix questions/réponses validées lors de la dernière recette, sous réserve d'évolutions réellement approuvées. L'état du contenu dans le code est la source de vérité.
- Titre éditorial du type « Tout savoir avant de vous lancer. » et courte introduction à gauche ; questions à droite sur desktop.
- Fond clair, séparateurs horizontaux simples, icônes plus/moins. Pas de dix cartes hautes indépendantes ni de fonds colorés inutiles.
- Conserver les éléments natifs `details`/`summary` lorsqu'ils sont la solution actuelle ; conserver le comportement d'ouverture et l'accessibilité.
- Ne pas raccourcir les précisions juridiques ou commerciales pour faire tenir la maquette.
- Conserver `#faq`, les vrais liens et la cohérence entre le contenu visible et le JSON-LD `FAQPage`. Ne pas créer un doublon de schéma.

### 11.12. DA-12 — CTA final

**Objectif :** créer un véritable point culminant, sans ajouter un nouveau concept commercial.

Reprendre les textes validés du CTA final, notamment « Quel jeu allez-vous proposer à vos clients ? », ses deux CTA et la réassurance applicable. Utiliser un grand titre Manrope, une composition asymétrique ou centrée, un fond violet profond et des motifs périphériques inspirés du Hero (orbite, courbe, traits). Réutiliser VIS-38 si compatible avec la DA ; un nouveau traitement ne doit pas altérer les ressources historiques sans traçabilité.

Cible desktop : chapitre de 320–460 px environ, adaptable au contenu. Le bouton primaire se distingue par un contraste net. Pas de texte sur une zone trop texturée, pas d'illustration concurrente du CTA, pas de nouveaux chiffres ou promesses. Conserver l'inscription, le lien `#demo` et les attributions existantes, notamment celle du CTA final si elle est associée au footer.

### 11.13. DA-12 — Footer

Conserver le vrai logo, le texte de présentation, le contact, l'ensemble des liens et informations légales, les paramètres de confidentialité et la connexion. Le composant peut être partagé avec d'autres routes ; ne pas les modifier accidentellement. Privilégier un fond clair ou un contraste sobre après le chapitre final, quatre colonnes sur desktop si l'inventaire le permet, grille adaptée sur tablette/mobile. Aucun CTA promotionnel supplémentaire n'est nécessaire.

---

## 12. Matrice de préservation des ressources historiques (VIS-01 à VIS-38)

Cette matrice relie le nouveau style aux références de la SFD. Les identifiants VIS sont historiques ; les chemins réels et versions approuvées doivent être recherchés dans le dépôt. Ne pas écraser ou supprimer les masters d'une ancienne version uniquement parce qu'ils ne sont plus affichés au même endroit.

| Ressources | Destination ou fonction | Décision Creative Editorial |
|---|---|---|
| VIS-01 — Motif de roue | Signature graphique | Réutilisable ponctuellement dans la démo ou la finale ; pas d'orbite partout |
| VIS-02 — Motif de surprise | Accent ludique | Compatible avec les trois traits expressifs ; éviter les confettis systématiques |
| VIS-03 — Motif de parcours | Narration | Réutiliser dans les quatre étapes ou le parcours de retrait si utile |
| VIS-04 — Icônes | Contrôles et réassurance | Harmoniser, réutiliser la bibliothèque existante |
| VIS-05 — Composition Hero | Ancienne illustration produit | Archiver/conserver ; remplacer l'affichage du Hero par la photographie humaine |
| VIS-06 — Affiche | Support QR | Réutiliser l'affiche Élégance Maison Sépia validée dans la découverte produit |
| VIS-07 — Smartphone roue | Jeu | Réutiliser le vrai rendu Signature Glossy harmonisé dans le chapitre produit |
| VIS-08 — Smartphone ticket | Jeu | Réutiliser dans la découverte ou démo si pertinent, sans modifier son moteur |
| VIS-09 — Confirmation de gain | Preuve du parcours | Réutiliser comme superposition réelle si elle apporte un bénéfice clair |
| VIS-10 — Remise de récompense | Fidélisation | Grande scène humaine éditoriale |
| VIS-11 — Client en train de jouer | Animation | Grande scène ou support QR en contexte |
| VIS-12 — Relation client | Contacts/consentement | Préserver le sens du carnet de contacts et les vrais états facultatifs |
| VIS-13 — Éditeur | Étape 1 | Utiliser l'illustration propriétaire actualisée |
| VIS-14 — Affiches et supports | Étape 2 | Utiliser l'illustration propriétaire actualisée |
| VIS-15 — Jeu sur téléphone | Étape 3 | Utiliser l'illustration propriétaire actualisée |
| VIS-16 — Gain et récupération | Étape 4 | Utiliser l'illustration propriétaire actualisée, parcours authentique |
| VIS-17 — Fond de démonstration | Démo | Recomposer le fond immersif, sans surcharger le rendu |
| VIS-18 — Smartphone interactif | Démo | Cadre stable, proportions et gestes préservés |
| VIS-19 — Carte de conversion | Après gain | Conserver le véritable CTA post-jeu |
| VIS-20 à VIS-23 — Modèles historiques | Galerie | Exposer les vrais modèles du catalogue complet actuel, pas seulement les quatre anciens exemples |
| VIS-24 — Dashboard | Pilotage | Capture actuelle avec données synthétiques, indicateurs illustratifs |
| VIS-25 — Personnalisation | Produit | Téléphone + réglages lisibles en six catégories |
| VIS-26 — Lots | Paramètres | Valeurs lisibles, unités insécables, vraies données illustratives |
| VIS-27 — Supports | Impression | A4/A5/QR, vraie identité de campagne |
| VIS-28 — Suivi des gains | Retrait | Mettre en avant scan QR et validation réelle |
| VIS-29 — Contacts | Consentement | Vrais états, aucun CRM inventé |
| VIS-30 — Dessert | Récompenses | Conserver la photo corrigée, cadrage mobile identifiable |
| VIS-31 — Coffret de soins | Récompenses | Conserver la bonne photographie validée |
| VIS-32 — Commerce | Récompenses | Conserver le produit découverte/cadeau validé |
| VIS-33 — Restaurants | Secteurs | Photo métier, grande échelle et rythme éditorial |
| VIS-34 — Beauté | Secteurs | Photo métier, distincte du coffret |
| VIS-35 — Boutiques | Secteurs | Photo métier, distincte de la remise de cadeau |
| VIS-36 — Résultat | Simulateur | HTML/CSS dynamique, résultat explicite |
| VIS-37 — Offre | Tarification | HTML/CSS, prix véritable et localisé |
| VIS-38 — Illustration finale | CTA final | Réinterprétation vectorielle cohérente avec les motifs du Hero |

La nouvelle photographie Hero peut recevoir un nouvel identifiant explicite (par exemple `CE-HERO-PHOTO`) afin de distinguer sa version de VIS-05. Les nouveaux motifs et variantes doivent suivre une nomenclature cohérente avec l'inventaire existant ; ne pas créer un deuxième catalogue de ressources sans lien avec les VIS historiques.

## 13. Responsive et comportement à l'échelle réelle (DA-13)

### 13.1. Plages de largeur

Les plages historiques de la SFD restent des repères de recette. Les breakpoints techniques doivent être choisis selon le contenu réel, et non uniquement selon le nom d'un appareil.

| Plage | Règles dominantes |
|---|---|
| 320–359 px | Une colonne, marge 16–20 px, contrôles empilés si nécessaire, aucun contenu essentiel coupé |
| 360–479 px | Mobile standard, marge 20–24 px, images spécifiquement cadrées, CTA pleine largeur ou alignés si lisibles |
| 480–767 px | Mobile large / petite tablette, exploiter la largeur sans lignes de texte trop longues |
| 768–1023 px | Composition tablette dédiée ; grandes surfaces et grilles 2 colonnes lorsque pertinentes |
| 1024–1279 px | Desktop compact, arbitrer deux colonnes selon la largeur réelle du titre et des visuels |
| 1280–1439 px | Desktop standard, vérifier les écrans de faible hauteur |
| 1440 px et plus | Pleine expression éditoriale ; limiter la largeur des textes et agrandir surtout les scènes immersives |

Tester les changements à quelques pixels de part et d'autre des seuils réellement utilisés, ainsi que 360, 480, 600, 767, 768, 820 et 1024 px. Une composition correcte à 390 et 1440 px ne suffit pas à valider le responsive.

### 13.2. Principes techniques de robustesse

- Utiliser des pistes de grille capables de rétrécir (`minmax(0, 1fr)` lorsque pertinent) et `min-width: 0` sur les enfants concernés.
- Prévoir le retour à la ligne des longs libellés, montants, questions de FAQ et noms de jeux. Garder les groupes monétaires utiles insécables sans imposer de largeur incompatible avec un écran étroit.
- Éviter les hauteurs fixes des blocs de texte, cartes dynamiques et FAQ. Les ratios sont utiles pour les médias et cadres, non pour imposer la quantité de texte.
- Une largeur de viewport ne détermine pas à elle seule une taille de texte ; vérifier également la largeur réelle de colonne.
- Les débordements décoratifs doivent être contenus localement ; ne pas masquer tous les problèmes de layout avec un `overflow-x: hidden` global.
- Les dispositions CSS ne doivent pas contredire l'ordre de lecture et de navigation clavier. Éviter de dupliquer le DOM pour desktop et mobile sans nécessité démontrée.
- Préserver les dimensions des éléments hors écran et les offsets de défilement. Les propriétés `content-visibility` et `contain-intrinsic-size` déjà optimisées doivent être vérifiées après toute modification importante de hauteur des sections.
- Ne pas forcer `content-visibility: visible` pour tester le comportement réel ou mesurer les performances. Une capture de documentation forcée reste possible si elle est clairement identifiée comme telle et complétée par de vraies captures après défilement.

### 13.3. Composants à préserver et contrôler en priorité

- Header fixe, menu mobile, menu ouvert/fermé et focus.
- Navigation directe et interne vers toutes les ancres existantes ; les titres et CTA ne doivent pas passer sous le header.
- Smartphone de démo aux proportions constantes, roue/ticket, interactions, résultats.
- Galerie : défilement naturel, filtres, modales, accès clavier aux éléments hors écran.
- Cartes marchandes, notamment tableau de bord pleine largeur et informations intermédiaires lisibles en tablette.
- Récompenses : trois sélecteurs homogènes, liens correctement alignés.
- Simulateur : champs et curseurs accessibles, résultat dynamique sans saut gênant.
- FAQ ouverte, réponses longues, footer partagé.
- Gestionnaire de confidentialité et bouton de réglage des cookies, y compris à 320 et 390 px.

### 13.4. Viewports de recette obligatoires

```text
1920 × 1080   grand desktop
1440 ×  900   référence principale de comparaison
1280 ×  720   laptop
1280 ×  600   écran dense
1024 ×  900   desktop compact / tablette paysage
 768 × 1024   tablette portrait
 390 ×  844   mobile standard
 320 ×  844   mobile étroit
```

Les captures utilisent un viewport CSS documenté et un DPR indiqué. Comparer les maquettes à une largeur identique ; ne pas réduire une longue capture pleine page à 500 px de large puis déclarer le design validé. Pour la cible Hero originale 1448 × 1086, produire aussi une comparaison à largeur identique si utile. Utiliser des captures de sections à échelle réelle et des captures pleine page pour le rythme global.

---

## 14. Accessibilité, ergonomie et exactitude commerciale

### 14.1. Niveau attendu

**IMPÉRATIF :** préserver l'objectif WCAG 2.2 AA de la SFD. Le design expressif ne justifie aucune réduction d'accessibilité. Le score Lighthouse ne constitue pas une certification de conformité.

| Contrôle | Critère |
|---|---|
| Texte courant | Contraste WCAG ≥ 4,5:1 |
| Grand texte (au sens WCAG) | Contraste ≥ 3:1 ; viser davantage lorsque possible |
| Contrôles et indicateurs visuels nécessaires | Contraste non textuel ≥ 3:1 par rapport aux couleurs adjacentes lorsque le critère s'applique |
| Focus | Visible et non masqué par header, overlays ou décoration |
| Cibles tactiles | Viser 44 × 44 px ; respecter au minimum les exigences WCAG applicables, y compris exceptions et espacement |
| Zoom texte | Contenu et fonctionnalités conservés à 200 % |
| Reflow | Pas de défilement bidirectionnel accidentel à largeur équivalente à 320 px ; exceptions uniquement pour contenus qui le nécessitent réellement |
| Mouvement | Respect de `prefers-reduced-motion` et alternatives aux gestes lorsque nécessaires |
| Images | Alt informatif ou alt vide selon la fonction ; décorations `aria-hidden` lorsque pertinent |
| Formulaires | Labels visibles, erreurs associées, ordre logique et résultat accessible |
| Modales | Focus initial, confinement adapté, fermeture, restitution du focus |

Contrôler les contrastes sur les vrais fonds calculés, notamment lorsqu'une texture, un dégradé, une image ou un état de hover intervient. Les combinaisons de base `ink/paper`, `ink/acid`, `ink/lilac` et `blanc/brand` sont de bonnes bases ; ne pas supposer que toutes les combinaisons de la palette sont interchangeables.

### 14.2. Sémantique et comportement

- Préserver les landmarks, la structure des titres, l'ordre de tabulation, les liens d'évitement et les libellés accessibles.
- Les formes de fond ne capturent aucun clic : utiliser une couche décorative avec `pointer-events: none` lorsque nécessaire.
- Les compositions de capture d'écran ne se substituent jamais aux contrôles réels. Éviter les faux boutons décoratifs qui semblent cliquables.
- Ne pas utiliser une image contenant l'intégralité d'un texte essentiel. Une illustration peut montrer le texte natif d'un produit, mais le message marketing reste en HTML.
- Un texte de consentement ne doit jamais être rogné, caché ou rendu moins accessible pour gagner de la place.
- Les états sélectionnés, erreurs, confirmations et résultats ne se distinguent pas uniquement par une couleur.

### 14.3. Exactitude produit et éditoriale

Le design ne doit modifier aucune des promesses suivantes par inadvertance :

- Les jeux Okado effectivement disponibles sont présentés tels qu'ils existent.
- L'essai et les tarifs restent ceux du produit, avec localisation et fiscalité correctes.
- Les récompenses sont personnalisables, avec conditions et coûts à la charge de l'établissement selon les règles actuelles.
- Le commerçant configure les paramètres ; une probabilité indicative n'est pas une garantie de gain ou une valeur imposée.
- Le retrait suit le véritable parcours de scan et de vérification ; aucune fausse étape ni suppression d'une sécurité requise.
- Les avis Google et le consentement marketing restent indépendants de la participation et du gain.
- Le simulateur est une estimation à partir d'hypothèses, jamais une prévision certaine de ventes ou de chiffre d'affaires.
- Toute preuve sociale doit être authentique et autorisée. En l'absence de témoignages vérifiés, ne pas inventer une section de clients satisfaits à la manière du concurrent.

Les modifications de formulation doivent être relues à la fois pour leur impact commercial et leur exactitude fonctionnelle. Ne pas supprimer des précisions essentielles au motif qu'elles sont moins spectaculaires graphiquement.

---

## 15. Performance et architecture front-end (DA-14)

### 15.1. Principe

La nouvelle DA ne doit pas annuler les gains déjà réalisés sur la landing. La richesse visuelle vient de l'échelle, du cadrage et de la composition, pas du nombre de ressources ou de la complexité du JavaScript. Le Hero humain est aussi une opportunité de remplacer plusieurs ressources critiques par une photographie principale bien optimisée.

### 15.2. Stratégie de ressources

| Ressource | Format / stratégie | Budget indicatif (à mesurer) |
|---|---|---|
| Photo Hero mobile | WebP/AVIF, variante recadrée, dimension réelle selon DPR | Viser 150–250 Ko si la qualité le permet ; éviter de dépasser le repère historique de 250–350 Ko sans justification |
| Photo Hero desktop | WebP/AVIF, variantes adaptées | Environ 250–400 Ko à titre de cible, pas le master HD systématique |
| Visuel secondaire | WebP/AVIF selon contenu | Repère historique 80–180 Ko ; ajuster au cadrage et à la lisibilité |
| Capture d'interface | WebP ou PNG si la netteté l'exige | Variante miniature + agrandissement à la demande lorsque pertinent |
| Miniatures de galerie | Vrais rendus aux dimensions adaptées | Préserver ou améliorer les économies déjà obtenues ; aucun préchargement massif |
| Motif / icône | SVG simple ou CSS | Viser moins de 20 Ko par motif important, souvent bien moins |
| Police Manrope | WOFF2 local, variable si adapté | Réutiliser les ressources existantes ; éviter les doublons et fichiers de graisses inutiles |

Les budgets de cette table sont des objectifs de travail et non des seuils contractuels de validation isolés. Le poids transféré, la qualité perçue et les métriques mesurées priment. Les tailles ne sont pas cumulatives ni un budget garanti de l'ensemble de la page.

### 15.3. Chargement du premier écran

- Réserver les dimensions de l'image principale et de ses conteneurs.
- Examiner la documentation de la version Next.js du dépôt avant d'utiliser la propriété de priorité/préchargement appropriée. Ne pas précharger automatiquement tous les visuels.
- Utiliser des `sizes` réalistes : la photo n'occupe qu'une partie du desktop mais peut occuper presque toute la largeur sur mobile. Vérifier `currentSrc`, `srcset`, DPR, dimensions affichées et poids réel en navigation normale.
- Si un vrai recadrage mobile change le sujet ou le cadrage, envisager une approche art direction (`picture` ou solution équivalente compatible avec l'architecture Next.js). Ne pas télécharger deux versions cachées de la même photo au premier écran.
- Identifier l'élément LCP réel à partir des traces. Ne pas présumer que l'image est systématiquement le LCP ; selon le consentement, le titre ou d'autres éléments peuvent le devenir.
- Ne pas retarder artificiellement le rendu du titre ou de la photo au moyen d'une animation d'entrée.
- Les ressources de la découverte produit sous le Hero, de la galerie et des chapitres éloignés restent différées lorsqu'elles sont réellement hors écran.

### 15.4. CSS, SVG et architecture

- Utiliser CSS/SVG natifs pour les masques, surlignages et motifs. Ne pas introduire de bibliothèque 3D, canvas, vidéo de fond ou librairie de motion pour reproduire des formes statiques.
- Préserver les optimisations de `content-visibility` et réservations intrinsèques si elles restent pertinentes ; mesurer leurs effets et actualiser les valeurs seulement lorsque la nouvelle hauteur les rend incorrectes.
- Éviter les filtres coûteux, ombres animées globales, overlays à grands flous et transitions de propriétés de layout.
- Limiter le nombre de nouveaux composants clients. Un chapitre purement éditorial doit pouvoir rester rendu côté serveur dans l'architecture existante.
- Ne pas changer le moteur de jeu, les frontières client/serveur ou l'hydratation de composants complexes pour le seul besoin de la DA sans justification mesurée et autorisation.
- Les contenus nécessaires au SEO et à l'accessibilité restent présents. Ne pas cacher les sections jusqu'à interaction uniquement pour améliorer Lighthouse.

### 15.5. Objectifs et décision

Conserver les objectifs historiques et les distinguer de la performance constatée sur le dernier candidat :

| Indicateur | Cible de recette |
|---|---|
| Lighthouse mobile | ≥ 90 en médiane d'une série comparable |
| Lighthouse desktop | ≥ 95 |
| Accessibilité automatisée | ≥ 95, viser 100 |
| Bonnes pratiques | ≥ 95, viser 100 |
| SEO production | ≥ 95, sans modifier le noindex volontaire des previews |
| LCP laboratoire mobile | ≤ 2,5 s visé |
| TBT laboratoire mobile | ≤ 300 ms visé |
| CLS | ≤ 0,1 |
| Core Web Vitals terrain | LCP ≤ 2,5 s ; INP ≤ 200 ms ; CLS ≤ 0,1 au 75e percentile lorsque les données sont suffisantes |

Le LCP mobile restait une réserve dans les dernières recettes de la refonte. Ne pas déclarer cette réserve levée à partir d'un changement d'image ou d'une ancienne mesure. Un objectif non atteint doit être indiqué et peut faire l'objet d'un arbitrage propriétaire motivé. Les mesures de terrain et les métriques Lighthouse ne sont pas interchangeables ; le TBT n'est pas l'INP.

### 15.6. Protocole de mesure

Réutiliser le benchmark indépendant corrigé et validé du dépôt (chercher le workflow et les scripts DA-14 avant d'en créer d'autres). Comparer les vrais commits applicatifs, avec la même version du navigateur, de Lighthouse, les mêmes profils, conditions de consentement, configuration analytique et règles de blocage. Éviter les builds ou suites de tests concurrents. Effectuer une série alternée de cinq passages par cible et profil pour la réception ; documenter les médianes, dispersion, exclusions justifiées, traces et poids transféré.

Pour le lot Hero, comparer au moins le candidat avant/après le changement avec le même protocole. Pour la réception générale, comparer aussi la production exacte en lecture seule. Distinguer une première visite sans décision de consentement d'une visite avec préférence déjà enregistrée. Les éventuels diagnostics supplémentaires ne remplacent pas la série principale.

- Ne jamais masquer ou retarder le gestionnaire de consentement afin d'améliorer artificiellement les scores.
- Conserver les protections Vercel ; utiliser uniquement un accès authentifié autorisé pour les mesures de preview. Ne pas créer de lien public temporaire, publier de secret ou désactiver la protection.
- Vérifier que les rapports concernent la vraie page et le bon commit, non une page d'authentification.
- Séparer les résultats locaux, CI et Vercel ; une mesure de build local ne prouve pas les performances réseau du déploiement Vercel.
- Contrôler l'absence de secrets dans les rapports et traces avant tout upload d'artefacts.

---

## 16. Intégration dans le dépôt et gouvernance Codex

### 16.1. Où placer ce document

Emplacement recommandé : `docs/design/homepage-redesign/design_pongo.md`, ou un emplacement de référence décidé par le propriétaire dans le dépôt. Conserver le nom `design_pongo.md`. Placer les maquettes cibles dans un sous-dossier de références identifié, puis remplacer les noms d'uploads locaux cités ici par de vrais chemins relatifs dans le dépôt lorsque les fichiers sont ajoutés. Ne pas supprimer les anciennes SFD ni les maquettes D+ ; les conserver comme références historiques.

Les noms de fichiers `Faites jouer vos clients avec Okado.webp` et `image(6).webp` désignent les deux images transmises par le propriétaire. Elles ne sont pas incluses dans ce Markdown. S'assurer que Codex dispose des deux fichiers à un chemin lisible avant la recette visuelle. Si une référence manque, le signaler ; ne pas fabriquer une nouvelle cible prétendument approuvée.

### 16.2. Point de départ technique

Avant chaque lot :

1. Lire `AGENTS.md`, les instructions du dossier et les guides Next.js locaux.
2. Relever la branche, le head réel de #909, le commit de base, les changements récents de `main`, la préversion et les statuts CI. Préserver les fichiers non suivis et les ressources propriétaires.
3. Recenser les composants et styles concernés. Les noms historiques incluent `HomeShowcase`, `DemoExplorer`, `TemplateGallery`, `GiftSuggestions`, `BreakEven`, `LocalizedPrice`, `PageSchema`, `page.tsx`, `showcase.module.css` et `globals.css` ; vérifier leurs chemins et leur état réel, ne pas supposer que l'organisation n'a pas évolué.
4. Inventorier les destinations, ancres, événements, contenus commerciaux et ressources avant modification.
5. Vérifier les tokens, la configuration de Manrope, les primitives de boutons, les images disponibles et les règles responsive déjà validées.
6. Identifier les éventuels usages partagés entre landing, pages métiers, blog et application web.
7. Établir le périmètre et le plan conformément à AGENTS.md ; ne pas traiter le présent document comme une autorisation de fusion, de déploiement ou de nouvelle fonctionnalité.

### 16.3. Séparation des responsabilités

| Domaine | Autorisé lors d'un lot graphique | À préserver / hors périmètre sans accord |
|---|---|---|
| Styles | Tokens marketing, CSS de composition et responsive ciblés | Styles globaux affectant les pages et jeux partagés |
| Visuels | Création de photographies, motifs et compositions de véritables captures | Ressources des campagnes existantes, moteurs de jeu, identités clients réelles |
| Typographie | Manrope et échelle du site marketing | Fontes internes des jeux ; navbar existante dans le lot Hero |
| Contenus | Hiérarchie et adaptations éditoriales explicitement approuvées | Règles métier, conditions, prix, FAQ, mentions essentielles |
| Navigation | Nouvelle destination secondaire Hero approuvée, ancre existante | URLs, menu, connexion, autres CTA et tracking sans rapport |
| Performance | Optimisation ciblée et mesurée du chargement des ressources | Suppression de fonctionnalités ou services pour améliorer un score |
| Sécurité | Vérifier les contrôles existants | Affaiblir audits, protections Vercel, règles de consentement |

### 16.4. Nommage et inventaire des assets

Employer des noms explicites, par exemple :

```text
home-hero-editorial-photo-master.*
home-hero-editorial-photo-desktop.webp
home-hero-editorial-photo-mobile.webp
home-hero-editorial-wave.svg
home-hero-editorial-accent.svg
home-product-maison-sepia-poster.webp
home-product-maison-sepia-wheel.webp
```

Ce sont des suggestions de noms, pas des chemins déjà présents. Réutiliser les conventions du projet. Maintenir un inventaire comprenant : identifiant VIS/CE, fichier source, variante, dimensions, poids, origine (capture réelle, photo générée originale, vecteur), chapitre, commit ou version produit, alt, cadrages, état de validation et éventuelles restrictions d'usage. Les masters ne doivent pas tous être servis au navigateur. Les anciens assets inutilisés peuvent être archivés après vérification de leurs usages, jamais supprimés arbitrairement.

### 16.5. Déroulement recommandé

| Phase | Résultat attendu | Point de contrôle |
|---|---|---|
| A — Hero | Photo originale, Manrope, composition cible, navigation inchangée | Réception propriétaire du Hero avant toute déclinaison générale |
| B — Fondations marketing | Harmonisation des tokens et règles typographiques, après accord | Vérifier l'absence d'effet sur la navigation et les pages partagées |
| C — Premiers chapitres | Découverte produit, bénéfices, fonctionnement | Maquettes à l'échelle et vraie narration commerciale |
| D — Produit interactif | Démo, galerie, espace marchand | Préservation des fonctionnalités et authenticité des visuels |
| E — Conversion | Récompenses, secteurs, visibilité, rentabilité, tarifs, FAQ, finale | Exactitude commerciale, lisibilité, cohérence globale |
| F — Recette | Responsive, accessibilité, performance, SEO, tests et comparatifs | Décision propriétaire de réception et publication |

Ce phasage est une proposition d'organisation, pas de nouvelles issues déjà créées. Regrouper les lots lorsque le propriétaire l'autorise et que le risque est maîtrisé. Éviter d'ouvrir un long cycle de refonte globale sans réception du premier écran.

---

## 17. Recette, preuves et Definition of Done

### 17.1. Recette visuelle : méthode obligatoire

Pour chaque chapitre modifié, produire les trois références suivantes à la même largeur :

- Avant : vrai rendu du commit précédent.
- Cible : maquette approuvée, si elle existe à cette échelle.
- Après : capture du navigateur sur le commit applicatif testé.

Indiquer les différences intentionnelles, les limites des sources et les compromis responsive. Ne pas étirer la maquette de référence pour obtenir artificiellement la même hauteur. Lorsqu'une maquette n'existe pas encore pour un chapitre futur, la concevoir et la faire valider dans le lot concerné plutôt que prétendre que le rendu est déjà approuvé.

Pour le Hero, relever notamment les valeurs calculées de police, taille et line-height du H1, largeur des colonnes, dimensions des CTA, position des formes, dimensions et `currentSrc` de la photo. Vérifier le cadrage à toutes les largeurs. Examiner visuellement les images à leur taille réelle, pas seulement la présence de fichiers ou d'assertions.

### 17.2. Grille de notation graphique (outil d'arbitrage)

| Critère | Question à se poser | Poids indicatif |
|---|---|---:|
| Fidélité à la cible et identité | Retrouve-t-on la composition et la personnalité attendues sans copier le concurrent ? | 20 % |
| Hiérarchie typographique | Le message dominant est-il évident, avec Manrope réellement utilisée ? | 15 % |
| Photographie et authenticité | La scène humaine ou le produit est-il convaincant, réel dans ses fonctions, bien cadré ? | 20 % |
| Composition et rythme | La page respire-t-elle, avec des chapitres variés et des proportions intentionnelles ? | 15 % |
| Conversion et compréhension | L'utilisateur sait-il ce que propose Okado et ce qu'il peut faire ensuite ? | 15 % |
| Responsive et finition | Les détails tiennent-ils sur mobile, tablette et desktop ? | 15 % |

Cette grille est une aide à la discussion, pas une mesure scientifique ni un substitut à la recette. Une note globale élevée ne compense jamais un défaut fonctionnel, une fausse promesse ou un défaut d'accessibilité bloquant.

### 17.3. Contrôles fonctionnels et techniques

Relancer les tests nécessaires au périmètre et le Quality Gate exigé par le dépôt. Pour une livraison de Hero isolé, au minimum lint/build landing, navigation, CTA, ancres, analytics, consentement, responsive, vérification SEO et accessibilité ; déterminer les tests supplémentaires en fonction des fichiers modifiés. Pour la réception de la landing entière, relancer la suite E2E complète et tous les contrôles applicables :

- Menus desktop/mobile, navigation réelle, liens et destinations.
- Six scénarios de démonstration et parcours de conversion.
- Catalogue réel, tous les filtres et modales, alternative au grattage.
- Récompenses et paramètres, retrait, affiches et captures produit.
- Simulateur, champs et curseurs, cas limites, tarification localisée.
- FAQ, footer et routes partageant les composants concernés.
- Analytics, attribution, consentement initial/accepté/refusé/retiré.
- Accessibilité automatisée et manuelle.
- SEO : H1 unique, métadonnées, canonical, sitemap, robots, données structurées et liens. Conserver noindex en preview et indexabilité de production ; ne pas confondre l'écart de score SEO de la preview avec un défaut de contenu.
- Absence d'erreur console ou applicative bloquante.
- Performance selon le protocole de la section 15.

Distinguer tests ciblés et suite complète, skips attendus et vrais échecs. Ne pas affaiblir les assertions, modifier le catalogue pour faire passer les tests, ni réutiliser un Quality Gate vert d'un ancien commit comme preuve du nouveau code. Si le commit final ne change que des documents, expliciter la différence entre le commit applicatif testé et le head de PR.

### 17.4. Format du rapport de livraison

```markdown
# Réception Creative Editorial — [lot]

- Head final : [SHA complet]
- Commit applicatif testé : [SHA]
- Base main prise en compte : [SHA]
- Preview correspondante : [URL protégée]
- Quality Gate : [lien + résultat]

## Périmètre et décisions
[Sections modifiées, références, décisions prises et éléments préservés]

## Comparatifs et captures
[Liens avant/cible/après, dimensions, états, inspection réelle]

## Ressources
[Fichiers, origine, poids, dimensions, variantes, alt, provenance des captures]

## Recette graphique
[Critères atteints, écarts et raisons]

## Recette fonctionnelle et accessibilité
[Tests, succès, échecs, skips, contrôles manuels et limites]

## Performance
[Protocole, commits, médianes, dispersion, métriques, poids, écarts]

## Réserves et arbitrages
[Ce qui reste à vérifier ou nécessite une décision propriétaire]

## Recommandation
[Prêt pour réception / avec réserves / non prêt]
```

Fournir des liens GitHub ou artefacts réellement accessibles au propriétaire, pas seulement des chemins locaux Windows. Les rapports doivent permettre de reproduire les constats et de distinguer preuves de captures, preuves fonctionnelles et preuves de performance.

### 17.5. Definition of Done

Un chapitre est terminé lorsqu'il respecte simultanément :

- [ ] Périmètre et direction graphique approuvés.
- [ ] Contenus et fonctionnalités exacts, aucune promesse fictive.
- [ ] Maquette et ressources définitives identifiées.
- [ ] Typographie, palette, composition et iconographie conformes au référentiel.
- [ ] Captures inspectées à l'échelle desktop, tablette et mobile, dont 320 px et écrans denses.
- [ ] Accessibilité et interactions vérifiées, ancres et focus préservés.
- [ ] Tests requis réussis, avec limites et éventuels skips documentés.
- [ ] Performances comparées, écarts documentés et réserves explicitement arbitrées.
- [ ] Commit, preview et preuves cohérents.
- [ ] Aucun changement hors périmètre non approuvé.
- [ ] Réception propriétaire effectuée pour le lot.

**Le document n'autorise aucune fusion, aucun auto-merge, aucune mise en production ni aucune clôture automatique d'issue.** Respecter la procédure AGENTS.md et obtenir les validations explicites correspondantes. Conserver la protection des préversions et les contrôles d'audit de dépendances existants. Si une fusion déclenche automatiquement un déploiement, en tenir compte avant de demander l'autorisation.

---

## 18. Anti-patterns : ce qu'une nouvelle proposition ne doit pas faire

| Anti-pattern | Pourquoi il échoue | Correction attendue |
|---|---|---|
| Changer seulement beige → violet | La structure reste celle d'un SaaS classique | Recomposer les proportions, l'échelle et le rythme |
| Ajouter des vagues, fluo et confettis partout | Personnalité artificielle et bruit visuel | Réserver les motifs à quelques moments signature |
| Titre gigantesque mais colonne trop étroite | Retours à la ligne accidentels, perte de lisibilité | Ajuster largeur, taille et grille ensemble |
| Reproduire une capture générée comme fond complet | Texte, CTA et responsive non éditables | Séparer photographie, HTML, CSS et SVG |
| Redessiner le logo depuis une image IA | Incohérence de marque | Utiliser l'asset officiel existant |
| Montrer le mockup et l'affiche dans le nouveau Hero | Contredit l'arbitrage humain du premier écran | Déplacer le produit dans le chapitre suivant autorisé |
| Supprimer le téléphone naturellement tenu par la personne | Confond produit promotionnel et usage humain | Autoriser un téléphone en situation, sans écran promotionnel imposé |
| Dupliquer la même photo dans plusieurs sections | Rythme répétitif, manque de richesse | Donner une intention à chaque image |
| Uniformiser tous les jeux dans Maison Sépia | Réduit la diversité réelle du catalogue | Préserver les univers propres aux jeux |
| Transformer le catalogue en catégories illustrées | Ne montre plus le produit disponible | Vrais aperçus et filtres du catalogue |
| Cacher les bandes blanches par une couleur artificielle | Masque un mauvais format de capture | Générer les vrais rendus aux proportions correctes |
| Incliner le téléphone interactif | Risque de fausser le grattage, les clics et le focus | Cadre interactif frontal et stable |
| Ajouter un dashboard inventé | Fausse représentation des capacités | Captures réelles et données synthétiques vérifiables |
| Introduire un CRM, des SMS ou une fidélité à points | Fonctionnalités concurrentes non établies | Se limiter au véritable produit Okado |
| Afficher un tarif ou un revenu issu d'une image IA | Risque commercial et erreur métier | Utiliser les sources réelles et les formules existantes |
| Mettre les précisions juridiques en minuscules illisibles | Perte de compréhension et d'accessibilité | Texte secondaire mais lisible |
| Faire dépendre l'avis Google d'un gain | Contredit les règles marketing et de consentement | Indépendance explicite des actions |
| Réduire les cibles ou désactiver le consentement pour gagner du score | Dégradation réelle de l'expérience et mesure biaisée | Optimiser le rendu sans supprimer le comportement |
| Tester seulement 1440 et 390 px | Défauts tablette et largeurs intermédiaires non détectés | Matrice complète de viewports |
| Valider sur une planche compressée | Ne permet pas de juger l'échelle, la lisibilité et le détail | Captures à taille réelle et parcours complet |
| Refondre tous les chapitres en même temps sans accord | Risque de perdre les acquis et de démultiplier les recettes | Réception du Hero puis déclinaisons autorisées |

---

## 19. Références de travail et traçabilité

### Références internes à réunir

| Source | Usage |
|---|---|
| `Faites jouer vos clients avec Okado.webp` | Maquette cible du Hero, 1448 × 1086 px ; priorité visuelle pour ce lot, hors navigation |
| `image(6).webp` | Hero avant évolution, 1387 × 824 px ; base de comparaison |
| `SFD Refonte site(2).txt` | SFD historique version 2.0 fournie par le propriétaire ; périmètre, VIS, accessibilité et objectifs |
| `docs/specifications/SFD_REFONTE_GRAPHIQUE_ACCUEIL.md` | Référence SFD du dépôt, à confirmer sur la branche actuelle |
| `docs/specifications/SFD_DA00_DPLUS_ARBITRAGE.md` | Arbitrages D+ historiques, à conserver pour les éléments non remplacés |
| `docs/design/homepage-redesign/d-plus/mockup-complete/` | Prototype et ressources D+ ; historique de composition |
| [PR #909](https://github.com/Znybnl/growth/pull/909) | État réel de la refonte et preuves de recette ; vérifier le head courant |
| `AGENTS.md` et guides locaux | Règles de réalisation, test, validation et publication |

Les fichiers joints ont été utilisés comme références de contenu et de design. Ce document ne copie pas les assets, ne confirme pas leur présence dans le dépôt et ne modifie aucun fichier source. Les chemins Git historiques doivent être vérifiés avant utilisation.

### Références externes

Les pages et ressources de Pongo listées en section 2.1 justifient l'inspiration éditoriale, photographique et chromatique. Elles sont à consulter en lecture seule. Ne pas les intégrer au site Okado. Les seuils de performance et d'accessibilité suivent les exigences de la SFD et les objectifs de recette déjà établis ; pour une interprétation normative, consulter également [WCAG 2.2](https://www.w3.org/TR/WCAG22/) et la documentation locale de la version Next.js utilisée.

### Historique des décisions

- D+ : base fonctionnelle et inventaire graphique, conservés.
- Recette propriétaire : corrections des visuels de jeu, de la galerie, du dashboard, des récompenses, de la visibilité locale et de la compréhension du simulateur, à préserver.
- Creative Editorial : nouvelle orientation approuvée dans son principe, Manrope retenue.
- Hero cible : composition humaine et expressive, sans produit promotionnel au premier écran, navigation existante maintenue.
- Déclinaison générale : à engager uniquement après réception de la première composition et autorisation du lot correspondant.

**Principe final : une landing Okado doit donner envie avant de détailler, prouver sans inventer et convertir sans compliquer. La modernité vient de l'intention éditoriale, de la qualité des images, de l'échelle et du rythme — pas de l'accumulation d'effets graphiques.**
