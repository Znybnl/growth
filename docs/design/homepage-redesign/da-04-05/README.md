# DA-04 / DA-05 — Bénéfices commerciaux et parcours en quatre étapes

**Périmètre :** issues [#924](https://github.com/Znybnl/growth/issues/924) et [#925](https://github.com/Znybnl/growth/issues/925), intégrées à la PR [#909](https://github.com/Znybnl/growth/pull/909).
**État :** compte rendu historique de la recette DA-04/05 au commit `dec2e734`. Pour la livraison finale DA-00 à DA-07, consulter le [rapport DA-06/07](../da-06-07/README.md), qui complète les preuves et remplace les anciennes prévisions de périmètre. Les issues #917, #918, #924 et #925 restent ouvertes jusqu’à validation du propriétaire.

## Arbitrages DA-04

| Visuel | Intégration | Justification produit |
| --- | --- | --- |
| VIS-10 — fidélisation | Grande carte photographique à gauche, avec le texte « Fidélisez vos clients » et la copie validée. | Montre la remise d’une récompense dans un commerce, sans revendiquer de résultat client. La carte occupe environ 59 % de la grille desktop. |
| VIS-11 — animation | Carte secondaire avec la photographie validée, adaptée au mobile, et le titre exact « Animez votre commerce et gagnez en visibilité ». | La copie validée invite à découvrir l’établissement en ligne et à partager son expérience sur Google. Elle ne promet ni classement ni volume de visites ou d’avis. |
| Indépendance des avis | Mention visible sous la carte Animation : la publication, le contenu et la note n’influencent ni la participation ni l’obtention du gain. | Préserve la séparation entre avis Google, jeu et récompenses ; aucune action Google n’est une condition du parcours. |
| VIS-12 — relation client | Transposition dans le composant React de la composition HTML/CSS D+ approuvée : trois contacts, la carte « Un carnet qui grandit » et l’éclat décoratif. | Reprend les classes source `relation-art`, `relation-people`, `relation-card` et `relation-spark`, sans réinterprétation ni capture d’un écran de consentement. La copie adjacente précise que l’accord marketing est facultatif et indépendant du jeu et du gain. |

La composition conserve la hiérarchie approuvée — carte principale large, Animation et Relation client à droite — puis se replie en deux colonnes tablette et une colonne mobile. Les images sont servies en WebP et recadrées dans la mise en page sans étirer les sujets.

## Arbitrages DA-05

| Étape | Visuel retenu | Vérification |
| --- | --- | --- |
| 01 · Créez votre jeu | Recadrages de la capture réelle de l’éditeur : panneau Apparence et aperçu du modèle sur téléphone. | Le choix de modèle et la personnalisation restent visibles dans des recadrages lisibles ; l’écran n’est pas aplati en une capture unique. |
| 02 · Affichez votre QR code | Exports réels Maison Botanique (A4), Agence Voyage (A5) et QR seul. | Les exports issus des sources produit remplacent les anciennes affiches Le Bistro. Les QR restent de simples visuels dans la maquette. |
| 03 · Vos clients jouent | Ticket à gratter réel de La petite boutique dans un cadre de smartphone vertical. | La mécanique diffère de la roue du Hero ; le ratio natif du téléphone et du jeu est préservé. |
| 04 · Donnez-leur envie de revenir | Écrans réels de confirmation, QR individuel de retrait et e-mail simulé. | L’illustration garde les conditions de retrait et le PIN utiles. Les informations de la capture e-mail sont synthétiques ; aucun e-mail n’est envoyé et aucun gain n’est réellement créé. |

Les quatre numéros, titres, descriptions et CTA restent du HTML accessible. La grille affiche quatre colonnes sur desktop, deux sur tablette et une sur mobile. Les textes ne sont pas aplatis dans les images.

## Inventaire des ressources

Les compositions réutilisent les sources produit et visuels approuvés. Les trois affiches sont de vrais exports. Les captures d’écran du parcours sont des états de l’application déjà présents dans les sources du projet ; aucun écran ni comportement n’a été inventé.

| Étape / visuel | Ressources livrées | Poids total |
| --- | --- | ---: |
| VIS-10 — fidélisation | `vis-10-desktop.webp` | 142 390 o |
| VIS-11 — animation et visibilité locale | `vis-11-desktop.webp`, `vis-11-mobile.webp` | 215 982 o |
| VIS-12 — références de consentement | `vis-12-consent-recorded.webp`, `vis-12-consent-declined.webp` — états de référence conservés dans le dépôt, non affichés dans l’illustration marketing | 5 424 o |
| VIS-13 — éditeur | `editor-appearance.webp`, `editor-appearance-mobile.webp` | 256 906 o |
| VIS-14 — affiches et QR | `poster-maison-botanique.svg`, `poster-agence-voyage.svg`, `poster-qr-alone.svg` | 31 100 o |
| VIS-15 — jeu sur téléphone | `retail-scratch-play.png` | 60 514 o |
| VIS-16 — gain, e-mail et retrait | `retail-gain-confirmation.png`, `retail-gain-email.png` | 93 310 o |
| **Total** | **13 ressources** | **805 626 o (786,7 Kio)** |

## Captures comparatives

Les captures sont enregistrées par `scripts/da04-05/capture.mjs`. « Maquette » correspond au prototype D+ approuvé. « Avant » est l’application après DA-02/DA-03, commit `5b4e2ab86728d1bb639f5750bf94619f34849c4e`. « Après » a été capturé sur la préversion Vercel du commit `85e84bc3f8dfa9f4a8e7f4de4b2f10c74fe87646` : [ouvrir la préversion](https://okado-index-e3za79yjw-pierrehbrunelle-8100s-projects.vercel.app/). Le script force le chargement des images différées et attend leur décodage avant les captures pleine page. Le choix analytique des captures applicatives est fixé au refus ; les requêtes vers des domaines tiers et événements analytiques sont bloqués. La vérification a signalé zéro erreur JavaScript.

| Format | Maquette D+ | Application avant DA-04/05 | Application après DA-04/05 |
| --- | --- | --- | --- |
| Bénéfices — desktop | [1440 × 900](captures/mockup/benefices-1440x900.png) | [1440 × 900](captures/before/benefices-1440x900.png) | [1440 × 900](captures/after/benefices-1440x900.png) |
| Bénéfices — tablette | [768 × 900](captures/mockup/benefices-768x900.png) | [768 × 900](captures/before/benefices-768x900.png) | [768 × 900](captures/after/benefices-768x900.png) |
| Bénéfices — mobile | [390 × 844](captures/mockup/benefices-390x844.png) · [320 × 844](captures/mockup/benefices-320x844.png) | [390 × 844](captures/before/benefices-390x844.png) · [320 × 844](captures/before/benefices-320x844.png) | [390 × 844](captures/after/benefices-390x844.png) · [320 × 844](captures/after/benefices-320x844.png) |
| Étapes — desktop | [1440 × 900](captures/mockup/etapes-1440x900.png) | [1440 × 900](captures/before/etapes-1440x900.png) | [1440 × 900](captures/after/etapes-1440x900.png) |
| Étapes — tablette | [768 × 900](captures/mockup/etapes-768x900.png) | [768 × 900](captures/before/etapes-768x900.png) | [768 × 900](captures/after/etapes-768x900.png) |
| Étapes — mobile | [390 × 844](captures/mockup/etapes-390x844.png) · [320 × 844](captures/mockup/etapes-320x844.png) | [390 × 844](captures/before/etapes-390x844.png) · [320 × 844](captures/before/etapes-320x844.png) | [390 × 844](captures/after/etapes-390x844.png) · [320 × 844](captures/after/etapes-320x844.png) |

Pages complètes et vue générale après intégration : [desktop](captures/after/full-page-1440.png), [mobile](captures/after/full-page-390.png), [vue 1280 × 720](captures/after/viewport-1280x720.png). Les captures pleine page « avant » et « maquette » sont également conservées dans leurs dossiers respectifs.

## Recette

| Contrôle | Résultat |
| --- | --- |
| `npm run lint -w @okado/landing-page` | Réussi après les changements applicatifs. |
| `npm run build -w @okado/landing-page -- --webpack` | Réussi avec Next.js 16.4.6 ; 73 routes statiques produites. Le build E2E utilise une fausse clé PostHog locale seulement pour afficher et tester le consentement. |
| DA-02/DA-03 | 3 tests réussis : breakpoints, navigation clavier et axe-core. L’audit vérifie explicitement les trois racines Header, Hero et réassurance, y compris avec le menu mobile ouvert. |
| DA-04/DA-05 | 1 test passe sur 7 dimensions : 1920, 1440, 1280, 1024, 768, 390 et 320 px ; chargement d’images et police ; débordement ; CTA et attribution ; images, structure, clavier, focus et axe-core. |
| Consentement responsive | Réussi sur 1280 × 720, 1280 × 600, 390 × 844 et 320 × 740 ; refus sans requête analytique, menu mobile et présentations produit. Le panneau respecte le seuil de hauteur sans réduire la taille des caractères. |
| Parcours de la démo | Les six combinaisons secteur × mécanique passent jusqu’à l’e-mail de gain et au CTA d’inscription ; redémarrage, changement de secteur et de mécanique. L’alternative accessible au grattage et les parcours Google indépendants du jeu/gain passent également. |
| Galerie et simulateur | Couverture ciblée par `homepage-final.spec.ts` : filtres, aperçus clavier, changement de mécanique, valeurs synchronisées et cas limites du simulateur. |
| E2E étendus | 41 réussis, 1 ignoré à juste titre dans le projet desktop (gestes tactiles réservés au mobile). Le même scénario tactile réussit dans le projet mobile : 42 réussis et 1 ignoré au total. |
| Checks distants sur `674f8ea` | Jobs Landing, Visual et identité/consentement PostHog réussis ; les deux checks de déploiement Vercel réussis. `Verify source and web build` échoue uniquement à `check:dependencies` : finding `dompurify` au-dessus de l’exception documentée, déjà suivi dans #916. L’audit demeure actif et distinct de ce lot. |

Le run E2E ciblé a été fait après le build et le lint locaux. Les tests utilisent une clé PostHog locale factice uniquement pour exposer le panneau de consentement ; les tests interceptent les domaines analytiques ou refusent la mesure, sans collecter de données personnelles ni envoyer d’événement réel.

## Lighthouse, déploiement et points résiduels

La comparaison a été exécutée le 5 décembre 2026 avec Lighthouse 13.6.0 et Chromium 151 fourni par Playwright : cinq passages par cible et profil, en alternant production et préversion. Le profil Chromium est resté le même pendant chaque série ; le cache HTTP et le stockage web ont été réinitialisés avant chaque passage. La préversion a été auditée directement avec zéro redirection après l’authentification initiale. Les requêtes PostHog et Vercel Insights ont été bloquées pour les deux cibles. Les liens temporaires et cookies d’accès ne sont pas consignés. Les rapports bruts, la série par passage et les médianes sont conservés dans [`lighthouse/`](lighthouse/).

| Cible | Profil | Performance | Accessibilité | Bonnes pratiques | SEO |
| --- | --- | ---: | ---: | ---: | ---: |
| Production actuelle | Mobile | 65 | 100 | 100 | 100 |
| Préversion DA-04/DA-05 | Mobile | 64 | 100 | 100 | 69 |
| Production actuelle | Desktop | 97 | 100 | 100 | 100 |
| Préversion DA-04/DA-05 | Desktop | 100 | 100 | 100 | 69 |

Le SEO à 69 sur les deux profils de la préversion est attendu : elle porte `X-Robots-Tag: noindex`. La production répond en 200, sans cet en-tête, avec son canonical de production. Le noindex de préversion est préservé.

| Profil / métrique médiane | Production | Préversion | Écart préversion |
| --- | ---: | ---: | ---: |
| Mobile — FCP | 993 ms | 1 005 ms | +12 ms |
| Mobile — LCP | 3 401 ms | 3 200 ms | −201 ms |
| Mobile — Speed Index | 2 210 ms | 2 730 ms | +520 ms |
| Mobile — TBT | 1 888 ms | 2 222 ms | +335 ms |
| Mobile — CLS / TTFB | 0 / 8 ms | 0 / 7 ms | stable |
| Desktop — FCP | 416 ms | 494 ms | +78 ms |
| Desktop — LCP | 740 ms | 632 ms | −108 ms |
| Desktop — Speed Index | 605 ms | 724 ms | +119 ms |
| Desktop — TBT | 130 ms | 49 ms | −81 ms |
| Desktop — CLS / TTFB | 0 / 9 ms | 0 / 5 ms | stable |

Les scores Performance mobile diffèrent d’un point sur les médianes ; le LCP et le CLS ne se dégradent pas. Le Speed Index et le TBT mobiles restent des points de vigilance mesurables : les TBT vont de 1 310 à 2 918 ms en production et de 1 328 à 2 486 ms sur la préversion, avec des plages qui se chevauchent. Les scores Performance des passages vont de 60 à 68 en production et de 59 à 73 en préversion. La dispersion interdit d’attribuer avec confiance l’écart médian du TBT d’environ 335 ms à une seule section ; aucune régression globale significative du score n’est observée, mais l’écart mobile est conservé dans le rapport plutôt que masqué.

La mesure diagnostique distincte de l’ancien déploiement protégé DA-02/DA-03 n’a pas abouti : son lien d’accès redirige l’automatisation vers l’authentification Vercel. Elle n’est pas comptée comme réussite. Le tableau ci-dessus reste la comparaison reproductible production actuelle / préversion ; cette limite empêche d’isoler le delta de TBT mobile aux seuls ajouts DA-04/DA-05.

La préversion actuelle au moment de cette recette est le déploiement Vercel READY du commit `85e84bc3f8dfa9f4a8e7f4de4b2f10c74fe87646` : [`okado-index-e3za79yjw-pierrehbrunelle-8100s-projects.vercel.app`](https://okado-index-e3za79yjw-pierrehbrunelle-8100s-projects.vercel.app/). Le contrôle externe a confirmé la réponse 200 et `X-Robots-Tag: noindex`. Les contrôles de production ont confirmé la réponse 200 et l’indexabilité.

Les checks distants du commit applicatif réussissent pour le rendu de la landing, les contrôles visuels, l’identité/consentement PostHog et Vercel. `Verify source and web build` échoue uniquement dans `check:dependencies` sur `dompurify`, finding déjà suivi séparément dans [#916](https://github.com/Znybnl/growth/issues/916). L’audit n’a pas été désactivé et aucune dépendance n’a été modifiée dans DA-04/DA-05. Les issues [#917](https://github.com/Znybnl/growth/issues/917), [#918](https://github.com/Znybnl/growth/issues/918), [#924](https://github.com/Znybnl/growth/issues/924) et [#925](https://github.com/Znybnl/growth/issues/925) restent ouvertes jusqu’à la validation du propriétaire.
