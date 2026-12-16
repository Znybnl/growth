# OKADO — Recette, accessibilité et performance

**Creative Editorial · V2.0 — 16 décembre 2026**  
**Point d’entrée :** [design_pongo.md](design_pongo.md)

## 0. Recette proportionnée au lot

Les tests ne sont pas un substitut à la réception graphique. Respecter les exigences du dépôt et `AGENTS.md` ; ne pas supprimer un check requis. Pour économiser les tokens, ne pas réauditer les sujets déjà validés et hors périmètre. Ne pas extrapoler une mesure historique ou un test ciblé à l'ensemble de la landing.

| Lot | Contrôles minimaux, selon risque et règles dépôt |
|---|---|
| Documentation seule | Liens relatifs, exactitude des chemins, cohérence des statuts, absence de modification applicative ; pas de build obligatoire si dépôt ne le demande pas |
| Remplacement image / SVG | Vérification du chemin, ratio, poids, alt, cadrage ; captures de la section 1440/768/390/320 ; tests ciblés si existants, lint/build selon workflow |
| CSS local | Avant/après, seuils responsive, contraste, focus si applicable, absence de débordement ; tests ciblés et checks dépôt |
| Démo / galerie | Contrôler tous les scénarios ou toutes les entrées affectées, états, modales, clavier, filtres, scroll, dimensions et textes ; E2E ciblés |
| Composant partagé ou évolution structurelle | Routes touchées, interactions, SEO et accessibilité ; E2E élargis selon impact |
| Réception globale / publication | Suite requise complète, Quality Gate du candidat, comparatifs complets et benchmark comparable |
| Performance | Traces, LCP réel, tailles réseau, séries de mesures comparables et arbitrage documenté |

## A. Accessibilité, ergonomie et exactitude commerciale

### A.1. Niveau attendu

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

### A.2. Sémantique et comportement

- Préserver les landmarks, la structure des titres, l'ordre de tabulation, les liens d'évitement et les libellés accessibles.
- Les formes de fond ne capturent aucun clic : utiliser une couche décorative avec `pointer-events: none` lorsque nécessaire.
- Les compositions de capture d'écran ne se substituent jamais aux contrôles réels. Éviter les faux boutons décoratifs qui semblent cliquables.
- Ne pas utiliser une image contenant l'intégralité d'un texte essentiel. Une illustration peut montrer le texte natif d'un produit, mais le message marketing reste en HTML.
- Un texte de consentement ne doit jamais être rogné, caché ou rendu moins accessible pour gagner de la place.
- Les états sélectionnés, erreurs, confirmations et résultats ne se distinguent pas uniquement par une couleur.

### A.3. Exactitude produit et éditoriale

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

## B. Performance et architecture front-end (DA-14)

### B.1. Principe

La nouvelle DA ne doit pas annuler les gains déjà réalisés sur la landing. La richesse visuelle vient de l'échelle, du cadrage et de la composition, pas du nombre de ressources ou de la complexité du JavaScript. Le Hero humain est déjà intégré. Mesurer les ressources critiques réelles avant toute optimisation.

### B.2. Stratégie de ressources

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

### B.3. Chargement du premier écran

- Réserver les dimensions de l'image principale et de ses conteneurs.
- Examiner la documentation de la version Next.js du dépôt avant d'utiliser la propriété de priorité/préchargement appropriée. Ne pas précharger automatiquement tous les visuels.
- Utiliser des `sizes` réalistes : la photo n'occupe qu'une partie du desktop mais peut occuper presque toute la largeur sur mobile. Vérifier `currentSrc`, `srcset`, DPR, dimensions affichées et poids réel en navigation normale.
- Si un vrai recadrage mobile change le sujet ou le cadrage, envisager une approche art direction (`picture` ou solution équivalente compatible avec l'architecture Next.js). Ne pas télécharger deux versions cachées de la même photo au premier écran.
- Identifier l'élément LCP réel à partir des traces. Ne pas présumer que l'image est systématiquement le LCP ; selon le consentement, le titre ou d'autres éléments peuvent le devenir.
- Ne pas retarder artificiellement le rendu du titre ou de la photo au moyen d'une animation d'entrée.
- Les ressources de la démo sous le Hero, de la galerie et des chapitres éloignés restent différées lorsqu’elles sont réellement hors écran, sans nuire à la disponibilité de la démo.

### B.4. CSS, SVG et architecture

- Utiliser CSS/SVG natifs pour les masques, surlignages et motifs. Ne pas introduire de bibliothèque 3D, canvas, vidéo de fond ou librairie de motion pour reproduire des formes statiques.
- Préserver les optimisations de `content-visibility` et réservations intrinsèques si elles restent pertinentes ; mesurer leurs effets et actualiser les valeurs seulement lorsque la nouvelle hauteur les rend incorrectes.
- Éviter les filtres coûteux, ombres animées globales, overlays à grands flous et transitions de propriétés de layout.
- Limiter le nombre de nouveaux composants clients. Un chapitre purement éditorial doit pouvoir rester rendu côté serveur dans l'architecture existante.
- Ne pas changer le moteur de jeu, les frontières client/serveur ou l'hydratation de composants complexes pour le seul besoin de la DA sans justification mesurée et autorisation.
- Les contenus nécessaires au SEO et à l'accessibilité restent présents. Ne pas cacher les sections jusqu'à interaction uniquement pour améliorer Lighthouse.

### B.5. Objectifs et décision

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

### B.6. Protocole de mesure

Réutiliser le benchmark indépendant corrigé et validé du dépôt (chercher le workflow et les scripts DA-14 avant d'en créer d'autres). Comparer les vrais commits applicatifs, avec la même version du navigateur, de Lighthouse, les mêmes profils, conditions de consentement, configuration analytique et règles de blocage. Éviter les builds ou suites de tests concurrents. Effectuer une série alternée de cinq passages par cible et profil pour la réception ; documenter les médianes, dispersion, exclusions justifiées, traces et poids transféré.

Pour un lot performance ou une réception générale, comparer le candidat avant/après avec le même protocole, et la production exacte en lecture seule. Une retouche purement documentaire ou locale sans impact plausible n’exige pas de benchmark systématique, sous réserve des instructions du dépôt. Distinguer une première visite sans décision de consentement d'une visite avec préférence déjà enregistrée. Les éventuels diagnostics supplémentaires ne remplacent pas la série principale.

- Ne jamais masquer ou retarder le gestionnaire de consentement afin d'améliorer artificiellement les scores.
- Conserver les protections Vercel ; utiliser uniquement un accès authentifié autorisé pour les mesures de preview. Ne pas publier de secret ni désactiver la protection. Tout lien de partage temporaire doit être explicitement autorisé et traité comme sensible ; ne pas l’inscrire dans la documentation permanente.
- Vérifier que les rapports concernent la vraie page et le bon commit, non une page d'authentification.
- Séparer les résultats locaux, CI et Vercel ; une mesure de build local ne prouve pas les performances réseau du déploiement Vercel.
- Contrôler l'absence de secrets dans les rapports et traces avant tout upload d'artefacts.

---


## C. Réserve performance historique

Dernière livraison #909 communiquée avant publication : Lighthouse mobile 93, LCP médian 3,026 s, transfert 510 751 octets ; desktop 100 sur les quatre catégories. Les seuils de l'issue #954 n'étaient pas atteints selon le rapport d'agent. Le propriétaire a choisi une première publication puis un chantier d'optimisation séparé. Ces données ne sont pas des mesures du `main` actuel ni une levée de réserve. Retrouver les seuils exacts de #954 et établir un benchmark de production post-#1006 avant de définir de nouvelles actions. Ne pas inventer un seuil de transfert non vérifié. Les audits de consentement/PostHog restent hors lot graphique ; préserver leur fonctionnement existant et mesurer à configuration comparable.

Axes d'analyse **CIBLES** : poids et dimensions du Hero réel sur DPR mobile, préchargement et `currentSrc`, `sizes` des images de bénéfices/secteurs, `unoptimized` des ressources produit, chargement de la démo et galerie hors écran, duplication de ressources, hydratation et tâches longues, taille des polices et CSS, `content-visibility` et réservations intrinsèques. Mesurer avant de modifier. Aucun axe n'est déclaré cause de régression sans trace.

## D. Viewports et preuves

Voir 02 pour la matrice responsive. Pour une réception générale : 1920×1080, 1440×900, 1280×720, 1280×600, 1024×900, 768×1024, 390×844, 320×844, plus seuils spécifiques et neuvième largeur si le lot l'exige. À 320 vérifier reflow ; à 390 filtres côte à côte ; à 768 vrai layout tablette. Pour une intervention locale, choisir les formats utiles et vérifier les seuils réellement impactés. Captures à DPR documenté, sans montage trompeur, comparer avant/cible/après à même largeur. Capture pleine page utile pour le rythme mais insuffisante pour valider la lisibilité.

### D.1. Grille de notation graphique (outil d'arbitrage)

| Critère | Question à se poser | Poids indicatif |
|---|---|---:|
| Fidélité à la cible et identité | Retrouve-t-on la composition et la personnalité attendues sans copier le concurrent ? | 20 % |
| Hiérarchie typographique | Le message dominant est-il évident, avec Manrope réellement utilisée ? | 15 % |
| Photographie et authenticité | La scène humaine ou le produit est-il convaincant, réel dans ses fonctions, bien cadré ? | 20 % |
| Composition et rythme | La page respire-t-elle, avec des chapitres variés et des proportions intentionnelles ? | 15 % |
| Conversion et compréhension | L'utilisateur sait-il ce que propose Okado et ce qu'il peut faire ensuite ? | 15 % |
| Responsive et finition | Les détails tiennent-ils sur mobile, tablette et desktop ? | 15 % |

Cette grille est une aide à la discussion, pas une mesure scientifique ni un substitut à la recette. Une note globale élevée ne compense jamais un défaut fonctionnel, une fausse promesse ou un défaut d'accessibilité bloquant.


## E. Tests, livraison et DoD

- Préserver navigation, H1, ancres, canonical, robots/noindex en preview, données structurées, événements et fonctionnalités réellement concernés ; ne pas changer PostHog, consentement, sécurité ou règles métier pour gagner du score. Vérifier absence d'erreur console bloquante et effets sur les composants partagés.
- Distinguer checks locaux, CI et preview. Préciser SHA applicatif testé, HEAD documentaire éventuel et statut réel de Quality Gate. Un run précédent, un retry isolé, un crash ou des skips ne font pas un run complet vert. Ne pas affaiblir les assertions pour passer la CI.
- Captures et rapports accessibles (liens GitHub ou artefacts), pas seulement chemins Windows. Aucun secret ou lien de partage expirant dans une charte permanente.

### Rapport concis à fournir par Codex

```markdown
# Réception Creative Editorial — [lot]
- Périmètre et décisions : …
- Base main / commit applicatif testé / HEAD final : …
- Preview protégée (si pertinente) : …
- Captures avant/après et formats : …
- Ressources modifiées / variantes / poids : …
- Tests ciblés et checks imposés : … (succès, skips, échecs)
- Suite complète : exécutée / non exécutée, raison et preuve
- Performance : mesures comparables si pertinent, sinon non mesurée et raison
- Réserves / arbitrages restant à prendre : …
- Recommandation : prêt / avec réserves / non prêt
- Merge / déploiement / issues : état réel, aucune action sans autorisation
```

### Definition of Done

- [ ] Périmètre et référence approuvés ; absence de modification non autorisée.
- [ ] Design, ressource et contenu exacts ; lisibilité réelle inspectée aux tailles concernées.
- [ ] Interactions, accessibilité et responsive préservés ; tests requis exécutés et résultats honnêtes.
- [ ] Performance mesurée lorsque le risque ou le lot l'exige ; écarts et réserves indiqués.
- [ ] Preuves, version, statut des checks et preview cohérents ; registre/documentation mis à jour si nécessaire.
- [ ] Réception propriétaire effectuée selon le lot avant fusion/publication.

L'objectif WCAG 2.2 AA est conservé comme cible ; un score automatisé ne certifie pas la conformité. Références : [WCAG 2.2](https://www.w3.org/TR/WCAG22/), workflow benchmark existant et documentation Next.js de la version utilisée. Aucune fusion, publication, clôture automatique ou désactivation des protections n'est autorisée par ce document.
