# OKADO — Rapport de livraison du lot C

**Date de recette :** 13 décembre 2026

**PR :** [#909](https://github.com/Znybnl/growth/pull/909)

**Commit applicatif testé :** `bf4c2a2d7b7af822a700bd345cbea942d45c3bcd`

**Branche PR :** `codex/issue-908-homepage`

## Résultat

Le lot C modernise la bibliothèque de récompenses, les secteurs d’activité et la visibilité locale. La mise en scène éditoriale utilise Manrope, les ressources photographiques Okado déjà approuvées et une illustration vectorielle originale. Les interactions, les données de récompenses, les destinations et l’indépendance des avis Google par rapport au jeu et aux gains sont conservées.

La recette locale est verte : lint, build, suite E2E complète et contrôles ciblés. La PR reste ouverte et non fusionnée. Le Quality Gate distant n’a pas publié de résultat sur le commit applicatif testé : seuls le commentaire Vercel et le benchmark DA-14 sont visibles dans les checks du commit. L’API GitHub n’a pas autorisé la lecture des règles de protection (403). La PR est indiquée comme non fusionnable en raison des conflits suivis séparément dans l’issue [#1002](https://github.com/Znybnl/growth/issues/1002). Aucun conflit n’a été résolu dans ce lot.

## Arbitrages graphiques et fonctionnels

### Récompenses et bibliothèque

- L’introduction conserve le surtitre, le titre « Votre budget, vos règles. » et son texte existant, dans une composition éditoriale sur le fond général transparent.
- Les trois grandes photographies VIS-30, VIS-31 et VIS-32 précèdent leurs légendes et contenus. Les images du dessert, du coffret de soins et du cadeau en boutique restent distinctes des photographies d’intérieur des secteurs.
- La bibliothèque interactive garde ses trois sélecteurs, ses neuf suggestions dynamiques, les probabilités, coûts, conditions, liens, annonces accessibles et événements existants. Les données métier n’ont pas été modifiées.
- La composition lilas réunit les contrôles du commerçant et les résultats sans faux curseurs. Les suggestions restent indicatives et ne s’activent pas automatiquement.
- Les photos sont pleine largeur en pile sur mobile. À 768 px, elles s’organisent en deux colonnes puis une troisième suggestion centrée.

### Secteurs d’activité

- Les trois secteurs restent dans l’ordre validé : beauté (VIS-34), restauration (VIS-33), boutiques (VIS-35).
- Les photographies paysage sont de grande taille, avec titres, descriptions et liens sous les images. Les destinations restent `/instituts-beaute`, `/restaurants` et `#demo-retail`.
- Les images responsive approuvées sont utilisées sans régénération. Le scénario commerce conserve sa présélection de démonstration et sa mécanique ticket.

### Visibilité locale

- Le chapitre forme désormais une composition éditoriale vert `#D9EF98`, avec le texte HTML à gauche sur desktop et l’illustration originale à droite. Sur mobile, le texte précède l’illustration et la précision sur les avis reste visible dessous.
- Le SVG est une illustration abstraite, pas une capture de Google Maps ou de Google Business Profile. Il ne contient ni note, ni étoiles, ni nombre d’avis, ni classement.
- Le texte ne promet pas d’amélioration automatique du référencement. Les avis restent facultatifs et ne conditionnent ni la participation ni l’obtention d’un cadeau.

### Ressources photographiques et poids

Les poids ci-dessous correspondent aux fichiers WebP réellement importés par les composants.

| Ressource | Desktop / partagée | Mobile |
|---|---:|---:|
| VIS-30 — dessert et café | 138 348 octets | 114 490 octets |
| VIS-31 — coffret de soins | 132 930 octets | même fichier partagé |
| VIS-32 — cadeau boutique | 160 786 octets | 101 658 octets |
| VIS-33 — restaurant | 153 742 octets | 113 370 octets |
| VIS-34 — institut | 161 840 octets | 113 872 octets |
| VIS-35 — boutique | 284 272 octets | 206 684 octets |
| Illustration de visibilité locale | SVG, 4 201 octets | SVG, 4 201 octets |

Les photos restent chargées selon les sources responsives existantes. Aucune dépendance graphique lourde ni nouvelle photographie n’a été ajoutée.

## Preuves visuelles

Les captures finales ont été générées depuis le build de production local du commit applicatif `bf4c2a2` avec le parcours réel « Continuer sans accepter ». Le manifeste consigne les neuf largeurs, le refus enregistré, les erreurs, les requêtes analytiques, les images détectées et les styles calculés.

- [Comparatif récompenses desktop — D+ / avant / après](captures/comparisons/rewards-desktop.png)
- [Comparatif récompenses mobile — D+ / avant / après](captures/comparisons/rewards-mobile.png)
- [Comparatif secteurs desktop — D+ / avant / après](captures/comparisons/sectors-desktop.png)
- [Comparatif secteurs mobile — D+ / avant / après](captures/comparisons/sectors-mobile.png)
- [Comparatif visibilité locale desktop](captures/comparisons/visibility-desktop.png)
- [Comparatif visibilité locale mobile](captures/comparisons/visibility-mobile.png)
- [Capture pleine page desktop, 1440 px](captures/final-bf4c2a2/1440x900-full-page.webp)
- [Capture pleine page mobile, 390 px](captures/final-bf4c2a2/390x844-full-page.png)
- [Récompenses à 1440 px](captures/final-bf4c2a2/1440x900-fonctionnalites.webp) · [à 768 px](captures/final-bf4c2a2/768x1024-fonctionnalites.webp) · [à 390 px](captures/final-bf4c2a2/390x844-fonctionnalites.webp) · [à 320 px](captures/final-bf4c2a2/320x844-fonctionnalites.webp)
- [Secteurs à 1440 px](captures/final-bf4c2a2/1440x900-cas-usage.webp) · [à 768 px](captures/final-bf4c2a2/768x1024-cas-usage.webp) · [à 390 px](captures/final-bf4c2a2/390x844-cas-usage.webp) · [à 320 px](captures/final-bf4c2a2/320x844-cas-usage.webp)
- [Visibilité locale à 1440 px](captures/final-bf4c2a2/1440x900-local-visibility.webp) · [à 390 px](captures/final-bf4c2a2/390x844-local-visibility.webp) · [à 320 px](captures/final-bf4c2a2/320x844-local-visibility.webp)
- États dynamiques de la bibliothèque : [Beauté](captures/final-bf4c2a2/1440x900-gift-beauty.webp), [Restaurant](captures/final-bf4c2a2/1440x900-gift-restaurant.webp), [Commerce](captures/final-bf4c2a2/1440x900-gift-retail.webp). Des états équivalents existent à 390 et 320 px.
- Transitions : [entrée des récompenses à 1440 px](captures/final-bf4c2a2/1440x900-transition-before-rewards.webp), [passage du lot C au simulateur à 1440 px](captures/final-bf4c2a2/1440x900-transition-before-pricing.webp), et leurs équivalents mobiles dans le même dossier.
- [Toutes les captures des neuf largeurs](captures/final-bf4c2a2/) · [manifeste](captures/final-bf4c2a2/manifest.json) · [script de capture](../../../../../apps/landing-page/scripts/capture-lot-c.mjs) · [générateur des comparatifs](../../../../../apps/landing-page/scripts/create-lot-c-comparisons.mjs)

Le dossier `captures/final-bf4c2a2/` contient 97 fichiers (environ 10,6 Mo). Les captures ont été inspectées visuellement à 1440 × 900, 768 × 1024, 390 × 844 et 320 × 844, ainsi que dans les vues pleine page et les comparatifs. Les répertoires `review*` sont des essais intermédiaires et ne constituent pas les preuves finales.

## Recette fonctionnelle et technique

### Commandes locales

| Contrôle | Résultat |
|---|---|
| `npm run lint` (`apps/landing-page`) | Réussi |
| `npm run build` (`apps/landing-page`) | Réussi — Next.js 16.4.6, génération de 75 routes statiques |
| `npx playwright test --workers=1` | **302 réussites, 74 exclusions prévues, 0 échec** (25 min) |
| `npx playwright test e2e/da-08-da-09.spec.ts e2e/homepage-da10-da11.spec.ts --project=desktop --project=mobile --reporter=list` | **4 réussites, 4 exclusions prévues, 0 échec** |

Les contrôles ciblés couvrent les suggestions et leurs données, les destinations et présélections des secteurs, les largeurs responsive, les ressources, axe-core, le simulateur et les tarifs existants. Le simulateur n’a pas été modifié dans le lot C. Les exclusions sont les `test.skip` explicites des autres projets viewport dans ces fichiers ; elles ne sont pas comptées comme réussites.

### Capture et confidentialité

Sur les neuf largeurs demandées (1920 × 1080, 1440 × 900, 1280 × 720, 1280 × 600, 1152 × 900, 1024 × 900, 768 × 1024, 390 × 844 et 320 × 844), le manifeste relève :

- refus du consentement enregistré par l’interface ;
- aucune erreur JavaScript, aucune image manquante, aucun débordement horizontal ;
- aucune requête PostHog ou Vercel Analytics après le refus ;
- Manrope calculée sur les titres contrôlés et fond local vert calculé en `rgb(217, 239, 152)` ;
- 60 éléments image présents par viewport, décodés avant les captures.

Les tests de navigation, des six parcours de démonstration, du consentement, de l’analytique et du caractère facultatif des avis sont inclus dans la suite complète. L’illustration de visibilité demeure décorative (`alt=""`) et le contenu reste en HTML accessible.

## Lighthouse DA-14

Mesure reproductible terminée sur le commit applicatif `bf4c2a2`, comparée à la production au SHA `849ef317189961bc68321503b4db3c70e6ee7975` et à la version pré-lot C au SHA `897a041c403b162772302bf577601df9116014af`. Protocole : runner GitHub Actions Ubuntu 24.04, Node 22.23.5, Chrome for Testing 152.0.7977.82, Lighthouse 13.4.1, builds propres, caches npm séparés, cinq audits alternés première visite par cible/profil, plus trois audits diagnostiques séparés avec consentement refusé. Les hôtes analytiques étaient bloqués pour toutes les cibles. Les 39 audits valides sont conservés dans l’[exécution DA-14 #49139790605](https://github.com/Znybnl/growth/actions/runs/49139790605) et son artefact.

| Profil / cible | Perf. | Accessibilité | Bonnes pratiques | SEO | LCP médian | CLS |
|---|---:|---:|---:|---:|---:|---:|
| Mobile — production | 93 | 100 | 100 | 100 | 2 893 ms | 0 |
| Mobile — avant lot C | 86 (85–90) | 100 | 100 | 100 | 3 930 ms | 0 |
| Mobile — candidat | 89 (84–91) | 100 | 100 | 100 | 3 555 ms | 0 |
| Desktop — production | 100 | 100 | 100 | 100 | 639 ms | 0 |
| Desktop — avant lot C | 100 (99–100) | 100 | 100 | 100 | 792 ms | 0 |
| Desktop — candidat | 100 | 100 | 100 | 100 | 796 ms | 0 |

Dans la série principale, le candidat progresse de 3 points de performance mobile et le LCP médian s’améliore de 375 ms par rapport à la version avant lot C. Le transfert augmente de 747 octets. Desktop reste à 100 dans toutes les catégories et son LCP varie de 3 ms par rapport à la version précédente. Aucune régression significative n’apparaît dans cette série.

**Réserve diagnostique à conserver :** la série distincte de trois audits après refus du consentement donne 86 en performance mobile pour le candidat contre 90 avant lot C, avec un LCP médian de 3 911 ms contre 3 316 ms. Les plages mesurées sont larges (candidate 3 323–3 918 ms ; avant lot C 3 244–3 619 ms). Cette mesure n’est pas substituée à la série principale, mais reste un signal à reprendre dans la recette globale des performances mobiles. Elle n’a pas entraîné de dégradation d’accessibilité (100) ni de CLS (0). Le déficit mobile par rapport à la production (89 contre 93) précédait le lot C (86 contre 93).

Le premier lancement du workflow a échoué avant mesure, sur un flux apt Microsoft inaccessible (HTTP 403) au runner. Le workflow isole désormais cette source indisponible sur le runner éphémère. Le benchmark final a réussi ; aucun audit ni seuil de sécurité n’a été désactivé.

## Préversion, SEO et déploiement

- [Préversion Vercel du commit applicatif testé `bf4c2a2`](https://okado-index-2nd9zc9dx-pierrehbrunelle-8100s-projects.vercel.app/) : état `READY`, HTTP 200, en-tête `X-Robots-Tag: noindex` présent et canonical `https://www.okado.app`.
- Production, consultée en lecture seule : HTTP 200, pas d’en-tête `X-Robots-Tag` ni de balise robots `noindex`, canonical `https://www.okado.app`, `robots.txt` autorise les robots et expose le sitemap. Aucun déploiement ou changement de production n’a été effectué.
- Les métadonnées et le SEO ne font pas partie des modifications du lot C.

## Écarts et suivi

- Le Quality Gate GitHub n’a pas produit de run pour le commit applicatif candidat. Les checks visibles sont le commentaire Vercel et DA-14 ; la requête de lecture des règles de branche a répondu 403. Les résultats locaux ne sont pas présentés comme une preuve de CI distante.
- La PR #909 reste ouverte et non fusionnée, mais GitHub indique `mergeable: false`. La réconciliation des conflits reste séparée dans l’issue [#1002](https://github.com/Znybnl/growth/issues/1002).
- Le signal du diagnostic Lighthouse mobile après refus du consentement reste à suivre dans la recette globale.
- Les issues [#916](https://github.com/Znybnl/growth/issues/916), [#942](https://github.com/Znybnl/growth/issues/942) et [#943](https://github.com/Znybnl/growth/issues/943) ont été contrôlées ouvertes. #916 reste séparée ; les issues n’ont pas été clôturées.
- Les travaux du simulateur, des tarifs, de la FAQ, du CTA final et du footer ne sont pas engagés par ce lot. Aucun Lot D n’a commencé.

Le retour arrière applicatif consiste à rétablir le commit applicatif précédent `897a041c403b162772302bf577601df9116014af` via une PR de revert après validation propriétaire. Les captures, comparatifs et ce rapport sont des preuves documentaires et ne changent pas le code exécuté.
