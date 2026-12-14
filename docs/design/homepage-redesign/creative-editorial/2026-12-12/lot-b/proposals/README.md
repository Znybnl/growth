# Lot B — Deux pistes de conception

**État :** les deux propositions archivées ci-dessous restent des maquettes d’arbitrage. Leur variante A+ est maintenant intégrée dans la PR #909 et documentée dans [`LOT-B-REPORT.md`](../LOT-B-REPORT.md).

**Référence applicative :** commit `7044ca6` pour les sources et ressources du lot B. Les captures ci-dessous représentent uniquement ces maquettes statiques, préparées après la revue visuelle des captures candidates du lot B sur `7a50883`.

## Décision validée — variante A+

Le propriétaire a retenu **A — Galerie vitrine** comme base, puis a validé sa variante A+. L’intégration garde le catalogue et ses contrôles fonctionnels, reprend le fond prune organique de A et réorganise l’espace marchand en cinq compositions.

La variante A+ associe aussi la composition affiche et smartphone Maison Sépia de B, des illustrations vectorielles fournies ou validées par le propriétaire, et une hiérarchie plus directe des bénéfices commerciaux. La recette de son intégration est tenue à part ci-dessous afin de ne pas confondre les anciennes maquettes statiques et le rendu applicatif livré.

Les deux maquettes sont des supports d’arbitrage. Leurs filtres, libellés de réglage et liens sont volontairement statiques; aucun contrôle n’y prétend fonctionner. La validation d’une piste précède toute modification de composants.

## Variante A+ intégrée dans la landing

- **Galerie :** catalogue réel et dynamique de 40 modèles, filtres croisés, compteurs, rail clavier/tactile, flèches avec états désactivés et ouverture des aperçus.
- **Tableau de bord :** composition HTML et SVG `dashboard-editorial-premium.svg` fournie par le propriétaire sur fond `#D9EF98`. Le texte reste en HTML; le SVG est décoratif et n’est pas décrit comme une capture produit. Les véritables captures du dashboard restent archivées dans les ressources du projet.
- **Récompenses et supports :** une composition commune avec le SVG `reward-discovery-editorial.svg`, les valeurs d’exemple conservées en HTML et l’affiche Maison Sépia liée à son véritable jeu.
- **Gains :** capture client et preuve de suivi marchand réelles reliées visuellement; les quatre étapes et le lien produit existants restent présents.
- **Contacts :** la liste réelle reste consultable; les deux états de consentement sont maintenant du texte HTML, avec le rappel de leur caractère facultatif et indépendant du jeu et des gains.

Les SVG `gallery-editorial-stage.svg` et `reward-discovery-editorial.svg` fournis par le propriétaire sont conservés sans ressource externe, script, animation ni police embarquée dans `apps/landing-page/public/images/homepage/creative-editorial/`. Les captures A+ et le détail des contrôles sont dans le [rapport de recette](../LOT-B-REPORT.md).

## Comparaison des propositions

| Sujet | A — Galerie vitrine | B — Index éditorial |
|---|---|---|
| Galerie | Filtres compacts puis quatre premiers modèles réels, côte à côte dans un rail horizontal, dans l’ordre du catalogue. | Beauty Pop est montré en grand; Road trip, Signature et Vert bouteille & rubans forment les aperçus suivants. Le rail complet et les filtres restent le mode de parcours prévu. |
| Espace marchand | Six preuves dans une grille asymétrique : tableau de bord, personnalisation, lots, affiches, gains, contacts. | Six étapes à numéros dans un récit vertical, alternant texte et grandes surfaces de preuve. |
| Atout | Repérage et comparaison rapides; continuité plus proche de la galerie actuelle. | Hiérarchie de lecture plus éditoriale et démonstration plus narrative. |
| Coût de mise en œuvre estimé | Faible à moyen : conserver la logique galerie et faire évoluer son habillage et les compositions marchandes. | Moyen : mettre en scène le modèle vedette et ses aperçus, en préservant les filtres, le rail complet, le clavier et l’aperçu produit. |
| Point de vigilance | Le rail doit annoncer clairement qu’il se défile et garder les proportions propres à chaque jeu. | La mise en avant ne doit pas masquer les 40 modèles ni laisser croire que les autres aperçus sont les seuls disponibles. |

## Maquettes et captures

Les dimensions indiquées sont celles du viewport; les images couvrent la section entière. Le manifeste conserve les dimensions de sortie, le chargement de Manrope, les images décodées et la largeur du document.

### A — Galerie vitrine

| Section | 1440 × 900 | 768 × 1024 | 390 × 844 |
|---|---|---|---|
| Les modèles Okado | [Capture](captures/2026-12-12/option-a-modeles-1440x900.webp) | [Capture](captures/2026-12-12/option-a-modeles-768x1024.webp) | [Capture](captures/2026-12-12/option-a-modeles-390x844.webp) |
| Votre espace marchand | [Capture](captures/2026-12-12/option-a-suivi-1440x900.webp) | [Capture](captures/2026-12-12/option-a-suivi-768x1024.webp) | [Capture](captures/2026-12-12/option-a-suivi-390x844.webp) |

### B — Index éditorial

| Section | 1440 × 900 | 768 × 1024 | 390 × 844 |
|---|---|---|---|
| Les modèles Okado | [Capture](captures/2026-12-12/option-b-modeles-1440x900.webp) | [Capture](captures/2026-12-12/option-b-modeles-768x1024.webp) | [Capture](captures/2026-12-12/option-b-modeles-390x844.webp) |
| Votre espace marchand | [Capture](captures/2026-12-12/option-b-suivi-1440x900.webp) | [Capture](captures/2026-12-12/option-b-suivi-768x1024.webp) | [Capture](captures/2026-12-12/option-b-suivi-390x844.webp) |

[Manifeste des captures](captures/2026-12-12/manifest.json) · [Sources HTML et CSS statiques](option-a.html), [B](option-b.html), [feuille de style](proposals.css) · [script de contrôle et capture](capture-proposals.mjs)

## Inventaire vérifié des modèles

L’inventaire provient du [catalogue utilisé par l’application](../../../../../../../apps/landing-page/src/lib/homepage-template-catalog.json), pas d’une création graphique. Il contient 40 entrées : 20 roues et 20 tickets à gratter.

| Activité | Roue de la fortune | Ticket à gratter | Total |
|---|---|---|---:|
| Beauté et bien-être | Beauty Pop; Rose poudré; Éclat; Nude & Or; Botanical; Noir & Or; Beauty Tech | Botanique Premium; Nude Élégance; Noir & Or Signature; Lilas Soin Doux; Corail Lumière | 12 |
| Boutiques et commerces | Noël rose poudré; Bicolore; Noël naturel; Moderne; Noël traditionnel; Halloween doré | Vert bouteille & rubans; Halloween doré; Noël rose poudré; Noël naturel; Nude; Noël traditionnel; Coffre néon; Corail joyeux; Ivoire & champagne; Cadeau lilas; Satin noir & or | 17 |
| Voyages et tourisme | Sunset Drive; Vacances tropicales; Voyage élégant; Road trip | Road trip; Voyage élégant; Sunset Drive; Vacances tropicales | 8 |
| Restaurants et cafés | Signature; Signature Glossy; Dynamique | Aucun modèle dans le catalogue courant | 3 |
| **Total** | **20** | **20** | **40** |

L’ordre d’affichage de la galerie reste celui de la source : Beauty Pop, Road trip, Signature, Vert bouteille & rubans, puis les modèles suivants. Les exemples montrés sont donc quatre modèles déjà présents, et non une sélection de nouveaux designs.

## Écart avec la version actuelle du lot B

La galerie actuelle montre quatre cartes pastel de poids similaire, alors que le catalogue en contient 40; à 390 px, les filtres prennent une part importante de la hauteur avant l’aperçu. L’espace marchand aligne plusieurs panneaux longs et de poids proches. La capture actuelle de l’éditeur réutilise en partie le catalogue, tandis que certaines preuves de lot ou d’action sont des fragments peu lisibles lorsqu’on les agrandit.

- Comparatif galerie D+ / avant / lot B : [desktop](../comparisons/modeles-1440-triptych.webp), [mobile](../comparisons/modeles-390-triptych.webp).
- Comparatif espace marchand D+ / avant / lot B : [desktop](../comparisons/merchant-1440-triptych.webp), [mobile](../comparisons/merchant-390-triptych.webp).
- Captures du candidat courant : [galerie desktop](../captures/candidate-7a50883/1440x900/modeles.webp), [galerie mobile](../captures/candidate-7a50883/390x844/modeles.webp), [espace marchand desktop](../captures/candidate-7a50883/1440x900/merchant.webp), [espace marchand mobile](../captures/candidate-7a50883/390x844/merchant.webp).

A clarifie l’exploration par un rail de modèles et donne un poids visuel différent aux preuves marchandes. B place un modèle précis au premier plan puis déroule les mêmes preuves comme une histoire. Les deux conservent les sources actuelles et les 40 modèles.

## Espace marchand — arbitrage des ressources

Les captures ont été évaluées pour leur netteté à la taille de composition, la preuve produit qu’elles apportent, leur cohérence entre elles et le besoin éventuel de recadrage. Les variantes réelles mobile sont utilisées quand elles existent. Les données affichées sont celles des captures source; aucun écran, chiffre de performance ou comportement supplémentaire n’a été conçu.

| Ressource réelle | Décision proposée | Justification et limite |
|---|---|---|
| `da-08-09/merchant/dashboard-overview.webp` (1253 × 939, 45,8 Ko) et `dashboard-mobile.webp` (732 × 1620, 58,5 Ko) | Conserver; cadrage large desktop et version mobile sur téléphone. | Capture lisible des statistiques et de l’activité. La composition A l’agrandit sur une surface acidulée; B l’inscrit dans une étape numérotée. La mention existante « Indicateurs illustratifs » reste visible. |
| `da-08-09/merchant/editor-appearance.webp` (1330 × 800, 203,3 Ko), sa version mobile (390 × 650, 53,6 Ko) et `appearance-settings-excerpt.webp` (390 × 202, 7,6 Ko) | Conserver en composition mixte : vraie prévisualisation de jeu et extrait distinct des réglages. | La grande capture répète en partie le catalogue et les contrôles sont petits; le recadrage seul ne suffit pas à en faire une preuve de l’éditeur. Les propositions séparent le vrai jeu de l’extrait net de réglages sans inventer un écran unifié. Le modèle et l’extrait ne prétendent pas représenter une campagne unique. |
| `prize-row.webp` (429 × 57, 5,4 Ko) et `prize-values.webp` (192 × 76, 0,99 Ko) | Conserver à leur échelle utile, accompagnés des éléments de contexte. | Ce sont des fragments fidèles et trop bas pour devenir des visuels principaux. Ils sont montrés dans un champ simple avec le contexte texte et les valeurs effectivement visibles. |
| `poster-builder.webp` (1320 × 780, 166,2 Ko), `poster-builder-mobile.webp` (370 × 570, 39,5 Ko), `poster-a4-preview.webp` (620 × 877, 54,8 Ko) et `poster-a5-preview.webp` (620 × 880, 55,5 Ko) | Garder les affiches finales comme preuve principale; garder le générateur réel comme ressource secondaire. | Les deux formats A4/A5 montrés dans A sont des ressources existantes de la même campagne « Le bistro ». B montre le couple réellement apparié Maison Sépia : affiche et roue Glossy. Ne pas associer des supports de campagnes différentes. |
| `retail-gain-confirmation.png` (310 × 649, 46,3 Ko), `retail-gain-email.png` (310 × 685, 47,1 Ko), `gain-action.webp` (178 × 58, 2,2 Ko), `gain-status.webp` et `gain-lot.webp` | Garder les deux écrans client en paire; garder l’action marchande comme détail natif. Remplacer la composition dominée par de petits fragments par deux grands écrans et le vrai déroulé en quatre étapes. | Les captures confirmation et e-mail sont cohérentes entre elles, mais viennent d’une fixture marchande synthétique (`example.test`); elles prouvent les états côté gagnant, pas l’écran réel de scan/PIN côté marchand. L’action minuscule ne prouve pas seule le parcours. |
| `contacts-list.webp` (1280 × 363, 26,2 Ko), `contacts-list-mobile.webp` (324 × 601, 14,2 Ko), états `vis-12-consent-recorded.webp` (3,6 Ko) et `vis-12-consent-declined.webp` (1,8 Ko) | Conserver les captures et montrer les états de consentement en entier, avec le recadrage correspondant au viewport. | La table desktop est horizontale et dense; la capture mobile facilite la lecture. Les deux états font apparaître que le consentement est facultatif, indépendant du jeu et des gains. Les données de démonstration utilisent un contact synthétique. |

### Ressources manquantes pour une preuve plus forte

- Une capture authentique et nette, côté espace marchand, de la saisie/lecture du QR, du contrôle par PIN et de l’état confirmé après retrait, avec données anonymisées et fixture clairement séparée des données réelles.
- Si l’on veut présenter l’éditeur et son jeu comme un seul état, une capture authentique actuelle de l’éditeur configurant précisément le jeu affiché. La composition mixte proposée évite cette affirmation tant qu’elle manque.

Ces manques n’empêchent pas de comparer les directions graphiques; ils limitent seulement la force de la preuve visuelle correspondante.

## Référence visuelle et fidélité produit

La composition suit le référentiel **Creative Editorial** : Manrope, papier chaud, prune encre, lilas, violet Okado et touches acidulées; échelle typographique marquée, rythme éditorial et blocs photo/produit amples. Les tokens et la SFD de la landing restent la source de vérité visuelle et fonctionnelle.

La revue des références publiques [Hey Pongo](https://www.heypongo.com/) et [jeu concours restaurant](https://www.heypongo.com/jeu-concours-restaurant) a inspiré le contraste entre scènes humaines, bénéfice mis en évidence et preuve produit. La marque, les promesses, les témoignages et les fonctions de Pongo ne sont pas repris. Les compositions utilisent les ressources Okado vérifiées.

Le bénéfice commercial — renforcer la visibilité locale et encourager les avis Google — reste distinct des preuves de gestion présentées ici. Un avis ne conditionne jamais la participation au jeu ni l’obtention d’un gain. Aucun témoignage, résultat de référencement, hausse de fréquentation ou chiffre de croissance n’est ajouté dans ces deux sections.

## Effets attendus si une piste est validée

**Fonctionnalités.** La maquette ne change aucun comportement. L’intégration devra conserver les 40 modèles, leurs filtres d’activité et de mécanique, le défilement, l’ordre, l’ouverture clavier de l’aperçu et les liens réels. Les filtres illustrés ici sont statiques.

**Performance.** Ces propositions n’ajoutent ni dépendance ni ressource au bundle applicatif. Elles référencent les ressources WebP/PNG existantes. L’intégration devrait conserver les images responsives fournies, ne charger que l’aperçu utile au-dessus de la ligne de flottaison et différer les preuves marchandes hors écran. Aucun score Lighthouse n’est revendiqué pour des fichiers HTML statiques; les mesures de la page candidate restent celles de la recette lot B et sont documentées dans [`LOT-B-REPORT.md`](../LOT-B-REPORT.md).

## Contrôle de rendu des maquettes

Exécution du script [`capture-proposals.mjs`](capture-proposals.mjs) le 12 décembre 2026 avec Chromium `151.0.7922.34` : 12 captures générées aux viewports 1440 × 900, 768 × 1024 et 390 × 844. Les 16 images par page sont chargées, Manrope est disponible, aucune erreur JavaScript, image cassée ni largeur de document excédant le viewport n’a été relevée. Les captures mobiles ont aussi fait l’objet d’une inspection visuelle; les extraits de consentement sont maintenant entièrement visibles.

Cette vérification porte sur les maquettes statiques, pas sur les comportements, l’accessibilité automatisée ou les performances de l’application.
