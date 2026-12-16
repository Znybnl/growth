# OKADO — Registre des ressources graphiques

**Creative Editorial · V2.0 — 16 décembre 2026**  
**Point d’entrée :** [design_pongo.md](design_pongo.md)

## 1. Mode d’emploi et provenance

Les chemins web ci-dessous sont **relatifs à `apps/landing-page/public/images/homepage/`** sauf mention contraire. Le code `main` lu le 16/12/2026 confirme les imports ou références indiqués. « Référencé » ne signifie pas que les octets ou les variantes réseau de chaque WebP ont été contrôlés. Les ratios des masters locaux, lorsqu'ils sont connus, ne sont pas les dimensions des variantes optimisées. Les SVG dont les blobs ont été récupérés font l'objet d'un contrôle supplémentaire.

Statuts : **R** = référence trouvée dans le code ; **B** = blob récupéré sur main ; **I** = fichier local identique au blob Git ; **H** = historique ; **V** = arbitrage visuel propriétaire rapporté ou explicite ; **À VÉRIFIER** = ne pas inventer le chemin ou le statut. Les références sociales ne sont pas des assets web déployés.

## 2. Registre actif — chemins du dépôt

| ID | Fichier / source | Usage / cadrage | Statut |
|---|---|---|---|
| CE-HERO-PHOTO | `hero/hero-header-2.webp` | Photo humaine Hero ; cadrage par clipPath | R, V |
| CE-HERO-768 | `hero/hero-header-2-mobile-768.webp` | Variante mobile dans picture | R |
| CE-HERO-480 | `hero/hero-header-2-mobile-480.webp` | Variante mobile étroite | R |
| VIS-06 / 27 | `hero/maison-sepia-poster-elegance.webp` | Affiche Maison Sépia, bloc Supports ; archive du Hero ancien | R, V |
| VIS-10 | `da-04-05/benefit-loyalty-v3.webp` | Fidélisation ; 1:1 | R, V |
| VIS-11 | `da-04-05/benefit-animation-v4.webp` | Animation ; 1:1 | R, V |
| VIS-12 | `da-04-05/benefit-relationship-v3.webp` | Relation client ; 1:1 | R, V |
| VIS-30 | `da-09-final/rewards/reward-restaurant-v2.webp` | Dessert ; paysage, cadrage selon section | R, V |
| VIS-31 | `da-09-final/rewards/reward-beauty-v2.webp` | Cosmétiques ; paysage, cadrage selon section | R, V |
| VIS-32 | `da-08-09/rewards/reward-retail-v2.webp` | Bougie ; paysage, cadrage selon section | R, V |
| VIS-34 | `da-10-11/sectors/activity-beauty-v2.webp` | Institut ; paysage, cadrage selon section | R, V |
| VIS-33 | `da-10-11/sectors/activity-restaurant-v2.webp` | Restaurant ; paysage, cadrage selon section | R, V |
| VIS-35 | `da-10-11/sectors/activity-retail-v2.webp` | Boutique ; paysage, cadrage selon section | R, V |
| VIS-13 | `how-it-works/creative-editorial/step-01-create-game.svg` | Étape 1, viewBox 640×480 | R, B; source locale différente |
| VIS-14 | `how-it-works/creative-editorial/step-02-display-qr.svg` | Étape 2, viewBox 640×480 | R, B, I |
| VIS-15 | `how-it-works/creative-editorial/step-03-customer-plays.svg` | Étape 3, viewBox 640×480 | R, B; source locale différente |
| VIS-16 | `how-it-works/creative-editorial/step-04-prize-email.svg` | Étape 4, viewBox 640×480 | R, B, I |
| VIS-24 | `creative-editorial/dashboard-editorial-premium.svg` | 760×480, fond parent vert `#D9EF98` | R, B, I |
| VIS-25 / 27 | `creative-editorial/l-institut-game.webp` | Écran de jeu 813×1683 déclaré dans le composant ; réutilisé dans Personnalisation et Supports | R, V |
| VIS-26 | `creative-editorial/reward-discovery-editorial.svg` | Coffret V3, 480×300 | R, B, I |
| VIS-28 | SVG inline dans `src/components/marketing/home-showcase.tsx` | 680×350, scan et validation ; pas de fichier séparé à inventer | R |
| VIS-29 | `creative-editorial/contacts-consent-editorial.svg` | 760×440, contacts et consentements | R, B, I |
| CE-LOCAL | `creative-editorial/local-visibility-editorial.svg` | Encart Google ; composition actuelle à inspecter si lot autorisé | R |
| CE-CATALOG | `src/lib/homepage-template-catalog.json` (chemin sous `apps/landing-page/`) | 46 entrées sur main, source des `preview`, `previewHighRes`, dimensions et filtres | R, B |
| BRAND-01 | `src/components/marketing/brand-mark.tsx` (sous `apps/landing-page/`) | Composant de marque authentique ; source web | R, B |

## 3. Catalogue marketing

Utiliser le JSON comme registre dynamique des 46 entrées, pas une copie manuelle de toutes les URLs. Le nombre constaté au 16/12/2026 se décompose en 40 entrées non marquées marketing et six `kind: marketing` : Noël — forêt & dorures, Noël — cadeaux festifs, Au café — cacao botanique, Au café — crème vanillée, Au café — espresso orange et Au café — terracotta. Toutes figurent dans la même liste de la homepage. Les images des six inspirations peuvent physiquement rester dans un sous-dossier `catalog/inspirations/` ; cela n'autorise pas une seconde galerie. Les entrées marketing ne prouvent pas leur disponibilité en tant que modèles publiables dans le produit. Pour une modification, faire correspondre identifiant, mécanique, secteur, asset, version HD et dimensions. Vérifier notamment Road trip (roue et ticket) et Ivoire et Champagne. Le JSON et le code du catalogue fonctionnel sont à examiner indépendamment.

## 4. Sources locales et références de travail

Les fichiers photo suivants ont été identifiés visuellement dans les ressources jointes et reliés aux usages du registre. Leur égalité binaire avec les fichiers WebP du dépôt n'a pas été vérifiée. Dimensions mesurées sur le fichier local, pas sur la page. Les fichiers photo HD restent chez le propriétaire ; seule leur planche est incluse dans cette livraison.

| ID | Fichier source local | Dimensions | Taille locale |
|---|---|---:|---:|
| VIS-10 | `Gemini_Generated_Image_u4jblju4jblju4jb.webp` | 2048 × 2048 | 859 Kio |
| VIS-11 | `Gemini_Generated_Image_ws643yws643yws64.webp` | 2048 × 2048 | 406 Kio |
| VIS-12 | `Gemini_Generated_Image_dkt767dkt767dkt7.webp` | 2048 × 2048 | 746 Kio |
| VIS-30 | `Gemini_Generated_Image_fycs0qfycs0qfycs.webp` | 2048 × 1536 | 372 Kio |
| VIS-31 | `Gemini_Generated_Image_jlozqpjlozqpjloz.webp` | 2048 × 1536 | 260 Kio |
| VIS-32 | `Gemini_Generated_Image_bl47aobl47aobl47.webp` | 2048 × 1536 | 170 Kio |
| VIS-34 | `Gemini_Generated_Image_8471l08471l08471.webp` | 2048 × 1536 | 391 Kio |
| VIS-33 | `Gemini_Generated_Image_u2nq0u2nq0u2nq0u.webp` | 2048 × 1365 | 468 Kio |
| VIS-35 | `Gemini_Generated_Image_vwdg0avwdg0avwdg.webp` | 2048 × 1536 | 263 Kio |

[Planche photographique](references/okado-references-photographiques.jpg) · [Kit de logos](references/Okado-Kit-Logos-Creative-Editorial.zip) · [Archive source des quatre étapes](references/okado-comment-ca-marche-svg.zip)

| ID | Référence | Statut / restriction |
|---|---|---|
| BRAND-01 | Kit de logos livré le 16/12/2026 ; fichiers vectorisés Inter Bold | Déclinaisons de communication à rapprocher du master web, guide et exports RVB dans le ZIP |
| SOCIAL-01 | [Maquette produit L’Institut avec logo](references/social-01-linstitut-reference.webp), issue de `image(20261216-001957).webp` | Direction et placement validés dans l'échange ; miniature de référence, non master de diffusion ; QR non validé, écran authentique à intégrer |
| CE-CATALOG-SOURCES | `apercu-jeu-okado.zip` fourni par le propriétaire | Archive de sources, non incluse (43 Mo environ) ; faire correspondre les entrées avant réemploi |

### SVG contrôlés

| Fichier intégré | SHA du blob Git main | Source locale |
|---|---|---|
| `dashboard-editorial-premium.svg` | `578dee29b028b4d1a5a4268f3f47a554aee499a2` | [Copie identique](references/svg/dashboard-editorial-premium.svg) issue de `dashboard-editorial-premium.svg` |
| `reward-discovery-editorial.svg` | `15ed37db2a0a7f5969a2aee655c503c3df04ce5d` | [Copie identique](references/svg/reward-discovery-editorial.svg) issue de `reward-discovery-editorial-v3.svg` |
| `contacts-consent-editorial.svg` | `ab09c9424f42e0ecc2453c590dd1dc37a106dc9d` | [Copie identique](references/svg/contacts-consent-editorial.svg) issue de `contacts-consent-editorial.svg` |
| `step-01-create-game.svg` | `35f5c208335e92d7369bf59dfab48224936bded7` | Archive locale historique différente ; récupérer le fichier intégré depuis main, ne pas réimporter aveuglément le ZIP |
| `step-02-display-qr.svg` | `85f5df7fa1719f3a320e49df7a50464593735f2c` | [Copie identique](references/svg/step-02-display-qr.svg) |
| `step-03-customer-plays.svg` | `7295c6519c391a410a59cf9f527accdd9cdb832c` | Archive locale historique différente ; récupérer le fichier intégré depuis main, ne pas réimporter aveuglément le ZIP |
| `step-04-prize-email.svg` | `908f675e13069467992e99ee0cf0783dc89ea9fd` | [Copie identique](references/svg/step-04-prize-email.svg) |

## 5. Correspondance avec l'inventaire VIS historique

La V1 complète contient les 38 identifiants. Le registre ci-dessous complète les IDs non représentés par un fichier actif explicite. Aucun master historique n'est à supprimer automatiquement.

| VIS | Décision actuelle |
|---|---|
| 01–04 | Motifs de roue, surprise, parcours et icônes ; réutilisables ponctuellement ; certains sont CSS/SVG inline |
| 05 | Ancien Hero produit archivé ; photo CE-HERO-PHOTO actuelle |
| 07–09 | Smartphone roue/ticket et confirmation : utiliser véritables captures et parcours ; versions exactes à inventorier selon le lot |
| 17–19 | Démo : fond immersif, téléphone interactif, conversion existante ; ne pas créer de second moteur ni de faux CTA |
| 20–23 | Galerie historique remplacée par catalogue dynamique ; pas de liste à quatre modèles |
| 36–37 | Résultat et offre : HTML/CSS dynamique, `BreakEven` et vraies sources de prix |
| 38 | Motifs du CTA final, dans le code ; ne pas remplacer sans validation |

## 6. Fiche à compléter pour toute nouvelle ressource

```yaml
id: VIS-xx
nom: titre explicite
statut: PROPOSITION # ou VALIDÉ / CONSTATÉ MAIN / EN PRODUCTION
source: chemin réel ou archive propriétaire
version: SHA ou version source
origine: photographie originale / génération / capture réelle / SVG
master: chemin et dimensions
variants: [chemin, largeur, hauteur, poids, format]
usage: route, composant, emplacement
alt: texte ou vide si décoratif
cadrage: ratio affiché, object-position, contrôle mobile
provenance: droits et restrictions, identité fictive si applicable
qr: destination vérifiée ou non opérationnel
validation: date, preuve et limites
```

Ne pas ajouter d'identifiant ou de fichier supposé sans source. Relever les tailles réseau effectives dans le lot performance. Les masters sociaux ne sont pas à déployer dans `public/` sans besoin. Voir 04 pour la production et 07 pour la recette.
