# OKADO — Design system web et déclinaisons

**Creative Editorial · V2.0 — 16 décembre 2026**  
**Point d’entrée :** [design_pongo.md](design_pongo.md)

## 0. Protection du socle actuel

**IMPÉRATIF :** les valeurs de grille, rayons et tailles ci-dessous sont des repères issus de la V1, utiles pour les nouveaux composants. Les styles déjà livrés priment pour une intervention locale. Ne pas imposer une nouvelle grille, une échelle de titres ou un rayon global. La landing est `apps/landing-page`, pas `apps/web-app`. `showcase.module.css` contient des styles historiques et des surcharges Creative Editorial : inspecter les sélecteurs réellement appliqués et les media queries plutôt que recopier un extrait de CSS. `dplus-foundations.css` reste un système partagé ; ne pas supprimer ni migrer globalement ses tokens.

## A. Grille, espace et composition

### A.1. Échelle de la page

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

### A.2. Grille et asymétrie

- Utiliser une grille de 12 colonnes conceptuelle sur grand écran, 6 à 8 sur tablette, 4 ou une colonne sur mobile. Adapter le CSS réel au composant, pas l'inverse.
- Compositions texte/image de type 5/7, 6/6 ou 7/5. Alterner le côté du visuel selon la narration, sans changer l'ordre sémantique ou le focus clavier.
- Les visuels immersifs peuvent déborder de leur conteneur éditorial jusqu'au bord d'écran, à condition de ne jamais créer de défilement horizontal accidentel.
- Une image de produit importante occupe une part significative de la zone, pas un coin de carte. L'interface doit être lisible à la distance normale d'un écran.
- Les grilles régulières restent appropriées pour les vrais catalogues, comparaisons, champs de formulaire et groupes de paramètres. Elles ne doivent pas structurer toute la narration.
- Sur tablette, préférer une composition intermédiaire dédiée plutôt que trois cartes minuscules dans une grille de douze colonnes.

### A.3. Rythme éditorial

Alterner au moins trois familles de composition :

1. Scène immersive : image ou fond dominant, texte à côté ou intégré dans une zone claire.
2. Chapitre éditorial : un grand titre, un texte court, un visuel de preuve à grande échelle.
3. Zone fonctionnelle : une interaction, un catalogue, un formulaire, des données de comparaison.
4. Chapitre de respiration : fond clair, contenu centré ou asymétrique sobre.
5. Point culminant : couleur forte, grand titre et une action claire.

Éviter trois chapitres successifs avec exactement le même arrangement titre + paragraphe + trois cartes. La page doit paraître conçue comme un ensemble, pas comme une suite de sections issues d'une bibliothèque de composants.

### A.4. Règles de densité

- Un élément dominant par composition : un visage, une roue, une grande interface, un titre ou un résultat chiffré.
- Les informations secondaires ne rivalisent pas avec l'élément dominant.
- Limiter les mini-cartes dans une grande illustration à celles qui démontrent réellement un bénéfice ; une ou deux superpositions suffisent souvent.
- Ne pas compacter tous les chapitres pour réduire la hauteur totale. Éliminer plutôt les répétitions et les vides artificiels.
- Ne pas ajouter de contenu inventé pour remplir une carte vide.
- Le contenu utile au SEO et à l'accessibilité ne doit pas disparaître pour alléger visuellement le design.

---

## B. Formes, textures, profondeur et icônes

### B.1. Grammaire visuelle Okado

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

### B.2. Arrondis et bordures

- CTA principaux et sélecteurs de courte longueur : capsules si cela sert la nouvelle identité.
- Grandes compositions autonomes : 20–32 px de rayon, 16–24 px sur mobile, ou forme organique si pertinente.
- Surfaces fonctionnelles : 12–16 px indicatifs. Respecter les vrais styles de contrôles existants lorsqu'ils sont partagés.
- Les extraits d'interface doivent garder des proportions cohérentes avec le produit ; pas de déformation gratuite de leur forme.
- Un fond de section peut être sans bordure. Utiliser les traits pour les séparateurs, les limites des vrais champs, les éléments sélectionnables et les contrastes nécessaires.
- Éviter les conteneurs imbriqués (section dans carte dans sous-carte) si la hiérarchie est déjà évidente.
- Une bordure de contrôle doit être visible, même lorsque la bordure de séparation purement décorative est très discrète.

### B.3. Grain et matières

Rechercher un grain léger, proche d'une impression publicitaire ou d'une photographie argentique, visible essentiellement dans certaines grandes images. Le grain n'est pas un filtre global appliqué à l'ensemble du DOM.

- Intégrer le grain dans une ressource photographique optimisée ou dans une petite texture statique locale ; il doit être discret à l'échelle réelle.
- Éviter `filter: blur()` massif, `backdrop-filter` plein écran, turbulence SVG animée, centaines de nœuds décoratifs et mélange de filtres.
- Les surfaces de formulaire et textes restent propres pour préserver leur contraste.
- Le fond texturé ne doit pas alourdir fortement la compression des images. Vérifier la qualité perçue et le poids transféré.

### B.4. Ombres et perspectives

Les ombres servent à séparer les plans, non à décorer systématiquement les cartes.

- Ombre légère pour un extrait d'interface au premier plan ; ombre plus diffuse pour un objet posé dans une scène.
- Les ombres doivent partager une direction d'éclairage plausible.
- Inclinaison modérée des mockups statiques, typiquement 4–12° selon le visuel ; ne jamais déformer une roue en ellipse dans une galerie qui doit montrer le véritable jeu frontal.
- Un smartphone **interactif** reste stable, non incliné ou très peu incliné si cela ne gêne jamais les gestes, la lecture ou le focus. Ne pas lui appliquer un transform complexe qui fausse les coordonnées du grattage.
- Une image promotionnelle statique peut cadrer partiellement une interface si la zone pertinente est lisible ; les contenus interactifs, roues, QR et tickets nécessaires à l'usage ne doivent pas être coupés.

### B.5. Icônes et logo

Réutiliser la bibliothèque d'icônes existante. Choisir un ensemble homogène, plutôt line icons avec un trait cohérent, d'environ 1,75–2 px pour une icône 24 px lorsque le système le permet. Dimensions usuelles : 16–20 px pour les contrôles, 20–28 px pour les arguments. Ne pas ajouter une dépendance uniquement pour quelques pictogrammes.

Le logo officiel Okado (symbole étoile dans son identité actuelle, logotype et mention existante selon le composant) est une ressource produit. Ne pas le redessiner à partir d'une maquette générée, modifier sa géométrie ou créer un nouveau symbole de marque. Conserver la navigation existante ; voir 01 pour les variantes de communication.

---

## C. Composants d'interaction et détails UI

### C.1. Boutons

| Variante | Style cible | Usage |
|---|---|---|
| Primaire | Fond violet officiel, texte blanc, forme capsule, flèche facultative | Démarrer l'essai, créer le premier jeu |
| Secondaire | Fond transparent/clair, contour prune, texte prune, capsule | Découvrir le fonctionnement ou tester un jeu selon le contexte réel |
| Primaire sur fond sombre | Surface claire ou accent à fort contraste, texte foncé | CTA dans une section immersive ; vérifier contraste et cohérence |
| Lien éditorial | Texte violet ou encre, flèche si utile, soulignement au focus/hover | Exploration d'un secteur, guide, informations |
| Contrôle d'interface | Style fonctionnel distinct du CTA d'inscription | Sélecteurs, filtres, curseurs, FAQ, navigation de galerie |

Hauteur cible des CTA : 54–60 px, jusqu'à 64 px dans le Hero lorsque l'équilibre le permet ; 52–56 px sur mobile. Padding horizontal 24–32 px desktop, adaptable mobile. Ne pas réduire excessivement la taille d'un texte pour aligner deux boutons. Sur écran étroit, empiler les CTA si nécessaire. Même hauteur pour deux CTA côte à côte. Les états hover, focus visible, pressé et disabled doivent être discernables.

### C.2. Sélecteurs et filtres

- Employer des contrôles visuellement homogènes, avec états sélectionnés explicites, `aria-pressed` ou sémantique appropriée à l'implémentation réelle.
- Un filtre est différent d'un CTA d'inscription. Ne pas multiplier les boutons violets dominants.
- Les groupes de filtres s'enroulent ou disposent d'un défilement horizontal intentionnel et accessible. Pas de débordement du document.
- Ne pas changer le sens de la sélection, la persistance ou les filtres croisés sous prétexte d'améliorer le style.
- Une information éditoriale telle que « Du QR code au cadeau » n'est pas une carte blanche ressemblant aux boutons du sélecteur.

### C.3. Formulaires, simulateur et erreurs

- Labels visibles, champs numériques utilisables au clavier et au tactile, unité explicite.
- Contrôles de hauteur confortable (au moins 44 px visés pour les cibles tactiles), états de focus non masqués et erreurs compréhensibles.
- Ne pas remplacer un véritable champ par un texte illustratif ou un curseur non fonctionnel.
- Les résultats dynamiques, prix, périodes et conditions sont en HTML, pas dans une image.
- Les annonces accessibles restent pertinentes et n'inondent pas le lecteur d'écran lors d'un glissement de curseur.
- Conserver les états de saisie invalides, vides, décimaux et hors plage autorisés par la logique existante.

### C.4. Mouvement

**CIBLE :** micro-interactions brèves, environ 150–250 ms pour les contrôles, 250–400 ms pour les transitions légères si elles sont utiles. Privilégier `opacity` et `transform` localisés sans modifier les dimensions du contenu.

- Pas d'animation d'entrée indispensable pour afficher le H1, l'image LCP ou les CTA.
- Pas de scroll-jacking, de parallaxe globale, de curseur personnalisé ou de boucles décoratives distrayantes.
- Respecter `prefers-reduced-motion` ; réduire les transitions décoratives, préserver les retours fonctionnels.
- Les vraies animations de jeu restent du ressort du moteur existant et doivent conserver leurs alternatives accessibles.
- Ne pas introduire une nouvelle bibliothèque d'animation pour le Hero ou les formes décoratives.

## D. Responsive et comportement à l'échelle réelle (DA-13)

### D.1. Plages de largeur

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

### D.2. Principes techniques de robustesse

- Utiliser des pistes de grille capables de rétrécir (`minmax(0, 1fr)` lorsque pertinent) et `min-width: 0` sur les enfants concernés.
- Prévoir le retour à la ligne des longs libellés, montants, questions de FAQ et noms de jeux. Garder les groupes monétaires utiles insécables sans imposer de largeur incompatible avec un écran étroit.
- Éviter les hauteurs fixes des blocs de texte, cartes dynamiques et FAQ. Les ratios sont utiles pour les médias et cadres, non pour imposer la quantité de texte.
- Une largeur de viewport ne détermine pas à elle seule une taille de texte ; vérifier également la largeur réelle de colonne.
- Les débordements décoratifs doivent être contenus localement ; ne pas masquer tous les problèmes de layout avec un `overflow-x: hidden` global.
- Les dispositions CSS ne doivent pas contredire l'ordre de lecture et de navigation clavier. Éviter de dupliquer le DOM pour desktop et mobile sans nécessité démontrée.
- Préserver les dimensions des éléments hors écran et les offsets de défilement. Les propriétés `content-visibility` et `contain-intrinsic-size` déjà optimisées doivent être vérifiées après toute modification importante de hauteur des sections.
- Ne pas forcer `content-visibility: visible` pour tester le comportement réel ou mesurer les performances. Une capture de documentation forcée reste possible si elle est clairement identifiée comme telle et complétée par de vraies captures après défilement.

### D.3. Composants à préserver et contrôler en priorité

- Header fixe, menu mobile, menu ouvert/fermé et focus.
- Navigation directe et interne vers toutes les ancres existantes ; les titres et CTA ne doivent pas passer sous le header.
- Smartphone de démo aux proportions constantes, roue/ticket, interactions, résultats.
- Galerie : défilement naturel, filtres, modales, accès clavier aux éléments hors écran.
- Cartes marchandes, notamment tableau de bord pleine largeur et informations intermédiaires lisibles en tablette.
- Récompenses : trois sélecteurs homogènes, liens correctement alignés.
- Simulateur : champs et curseurs accessibles, résultat dynamique sans saut gênant.
- FAQ ouverte, réponses longues, footer partagé.
- Gestionnaire de confidentialité et bouton de réglage des cookies, y compris à 320 et 390 px.

### D.4. Viewports de recette obligatoires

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

Les captures utilisent un viewport CSS documenté et un DPR indiqué. Comparer les maquettes à une largeur identique ; ne pas réduire une longue capture pleine page à 500 px de large puis déclarer le design validé. Comparer au rendu approuvé ou au commit applicatif de référence, à largeur identique. La maquette Hero V1 reste une source historique. Utiliser des captures de sections à échelle réelle et des captures pleine page pour le rythme global.

---


## E. Relevés CSS ponctuels (CONSTATÉ MAIN, 16/12/2026)

| Élément | Valeur constatée dans le code | Règle |
|---|---|---|
| H1 `.heroTitleDplus` | Manrope, 800 ; desktop `clamp(4rem, 5.15vw, 6rem)` ; media queries spécifiques | Préserver le rendu et le wrapping actuels |
| Galerie `.homepageGallery` | `width: min(calc(100% - clamp(40px, 9vw, 144px)), 1320px)` ; aucun background dans la règle | Ne pas remettre `background: #faf7f2` |
| Téléphone `.homeModelPhone` | `aspect-ratio: 780 / 1631`, `width: min(100%, 15rem)` et variantes responsive | Même cadre pour toutes les entrées de la homepage |
| `.homeModelPhone img` | `object-fit: cover; object-position: center` | Le crop est acceptable seulement s'il ne détruit pas de contenu ; contrôler chaque modèle |
| Bénéfices `.da04FeatureMedia` | `aspect-ratio: 1`, rayon 1.5rem desktop et 1.125rem sur étroit | Garder les carrés et l'alternance |
| Dashboard | Fond `#D9EF98`, 35/65 texte/visuel desktop puis empilement | Priorité à l'illustration et au texte HTML |
| Démo `.homeDemoSection` | `#49128c` | Ne pas perdre le fond immersif |

Ce ne sont pas des valeurs calculées dans un navigateur. Voir 08 pour le relevé et les limites.

## F. Déclinaison des pages secondaires (CIBLE, non autorisée par ce document)

Étendre le langage Creative Editorial progressivement et route par route : inventorier le contenu, le header/footer, le H1, les CTA et les ressources du code ; préserver URLs, SEO, règles métier, navigation et prix. Manrope, palette, photographie et rythmes cohérents avec la homepage, sans recopier son Hero ni imposer son layout à toutes les pages. Les composants partagés ne sont modifiés que si les routes affectées sont identifiées et reçues.

| Famille | Mise en scène recommandée |
|---|---|
| Roue / ticket | Vrais jeux en grand, captures lisibles, mécanique explicitée |
| Affiches et QR | Composition imprimé + smartphone, même univers de campagne |
| Suivi / espace marchand | SVG premium et interfaces authentiques, une preuve dominante |
| Beauté | Architecture lilas/chrome, récompenses cosmétiques, sans esthétique spa traditionnelle dominante |
| Restauration | Rouge tomate, mandarine, inox, scènes conviviales |
| Boutique | Cobalt, vert, architecture contemporaine, produits découverte |
| Tarifs | Offre claire, vrais prix localisés, aucune invention de remises |

Avant toute déclinaison, obtenir l'autorisation de la route concernée ; 03 décrit uniquement la homepage. Pour le protocole de recette, voir 07.
