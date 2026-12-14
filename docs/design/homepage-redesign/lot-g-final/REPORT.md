# Rapport de recette — DA-12 (lot G)

> **Rapport historique DA-12.** Son état et son plan DA-13/DA-14 ci-dessous décrivent la situation au moment de sa rédaction et ne sont plus le statut courant. Consulter le [rapport final DA-13/DA-14](../da-13-14/REPORT-FINAL.md) et les [comparatifs finaux](../da-13-14/COMPARATIFS.md). La mesure Lighthouse DA-14 reste à réaliser sur une préversion mesurable ; voir la réserve documentée dans ce rapport final.

## État de livraison

- Issue [#952 — FAQ, CTA final et footer](https://github.com/Znybnl/growth/issues/952) : ouverte, en attente de validation propriétaire.
- PR [#909](https://github.com/Znybnl/growth/pull/909) : ouverte, non fusionnée. Aucun auto-merge ni déploiement de production n’a été déclenché.
- Commit applicatif rendu : `044c40d856309096b8d2da00683b73450d6593ce` (`feat(landing): complete lot G DA-12`).
- Commit PR de documentation et de captures examiné : `3c777328bf2d3455a0d6aee1e4821a4c5d39f899`. Il ne change aucun fichier applicatif.
- Préversion Vercel du head PR `3c77732`, statut `READY` : [ouvrir la landing](https://okado-index-5cttsje70-pierrehbrunelle-8100s-projects.vercel.app/) (`dpl_5M2Qf8E59cuFrds4PargA16TGbAA`). Elle est protégée par Vercel Authentication.
- Les captures de ce rapport viennent de la préversion exacte du commit PR `b61465056cea01ce7351b807f5fbfc4d2e4608b2`, dont le code applicatif est identique à `044c40d`. Le commit `3c77732` ne change pas davantage le code applicatif ; les captures gardent ainsi une provenance de rendu distincte du commit qui porte l’implémentation.

## Réalisation

### FAQ éditoriale

- Les dix questions et réponses courantes sont conservées sans simplification : mise en place, prix, fin d’essai, comptes Instagram/Google, lots, accès joueur, retrait d’un gain, avis Google et données joueurs.
- Les sources de prix, `accountConnectionFaq`, les mentions juridiques et l’indépendance entre avis, participation au jeu et obtention des gains sont restées liées aux sources applicatives existantes.
- La présentation suit le chapitre D+ : surtitre « Vos questions », titre « Tout savoir avant de vous lancer. », introduction approuvée, colonne éditoriale, séparateurs fins, Playfair Display et Inter.
- L’implémentation garde `#faq`, les liens Confidentialité, CGV et DPA, Guides pratiques, les éléments natifs `details`/`summary`, l’ouverture simultanée et les réponses complètes.

### FAQ et JSON-LD

Le HTML servi par la préversion comporte deux blocs JSON-LD distincts. Le premier regroupe `Organization`, `WebSite` et `SoftwareApplication`. Le second regroupe `WebPage` et un seul nœud `FAQPage`, avec les dix questions de la page. Ce sont deux graphes complémentaires, pas deux copies de la FAQ. Le test Playwright vérifie qu’il existe exactement un nœud `FAQPage` et que ses dix intitulés sont identiques aux questions rendues.

### CTA final et VIS-38

- Le chapitre pleine largeur reprend le motif orbital prune approuvé, la transition violette et la composition asymétrique desktop. VIS-38 est le SVG approuvé, décoratif et masqué aux technologies d’assistance.
- Les textes restent ceux validés : « À votre tour », « Quel jeu allez-vous proposer à vos clients ? », description, « Créer mon premier jeu », « Tester un jeu » et « 30 jours gratuits · Sans carte bancaire ».
- Le CTA principal conserve l’inscription réelle, les paramètres d’attribution et `trackingLocation="footer"`. Le secondaire renvoie à `#demo`.

### Footer partagé

- Le composant `SiteFooter` existant est réutilisé. Seule sa composition et sa présentation changent ; les groupes Découvrir, Votre activité et Informations, les destinations, le contact, les mentions de l’éditeur et le mécanisme de consentement sont conservés.
- Inventaire : **18 liens** avant et après (lien marque, contact et liens des trois groupes). Le diff du composant ne modifie pas les tableaux de destinations. Le test compare la liste des `href` et les mentions légales sur neuf routes qui partagent le footer, aux largeurs 320 et 1440 px.
- Le bouton flottant de gestion des cookies demeure visible et ouvre les préférences après refus comme après acceptation.

## Recette de DA-12

### Résultats automatisés

- `npm run lint -w @okado/landing-page` : réussi.
- `npm run build -w @okado/landing-page` : réussi sur le commit applicatif `044c40d`; Next.js 16.4.6, 74 routes statiques/prérendues. Le build a utilisé une clé PostHog de fixture locale ; aucun secret de production n’a été utilisé.
- Suite E2E locale complète : **273 réussis, 47 ignorés par profil, 0 échec**, en 21 min 54 s. Les exclusions sont les variantes déjà couvertes par les projets desktop, tablette, 390 px et 320 px.
- Contrôles DA-12 ciblés : **14/14 réussis**, incluant les sept largeurs et axe-core. Le test ajouté pour l’événement de conversion du CTA final a ensuite réussi seul (**1/1**) et vérifie `trackingLocation="footer"`, la destination d’inscription et la conservation de `utm_source=fixture`.
- Le test axe-core audite effectivement trois racines : FAQ, CTA final et footer. Aucune violation n’est rapportée.
- `node --check docs/design/homepage-redesign/lot-g-final/capture-da12.mjs` et `git diff --check` : réussis.

### Contrôle visuel et responsive

Les captures ont été produites depuis la préversion exacte du commit PR `b614650` (application `044c40d`) : **1920, 1440, 1280 × 720, 1280 × 600, 1024, 768, 390 et 320 px**. Le dossier de préversion recense 89 fichiers (pleines pages, sections, FAQ ouvertes et focus) pour environ 22,2 MB.

Sur les huit largeurs : HTTP 200, aucune erreur JavaScript, aucune image de contenu en échec, aucune largeur de document supérieure au viewport et les polices Inter/Playfair Display sont chargées. Le script préserve l’accès temporaire Vercel sans écrire le paramètre de partage dans le manifeste. Le focus de la capture dédiée est atteint par `Maj+Tab`, puis vérifié avec `:focus-visible`.

Les captures pleine page desktop 1440, tablette 768, mobile 390 et 320, ainsi que l’état de focus FAQ à 320 et la FAQ de viewport à 1280 × 600, ont été inspectés visuellement. Le cadrage à 1280 × 600 a été ajusté dans le script afin que l’en-tête fixe ne recouvre plus le début de la FAQ.

**Réserve responsive observée hors DA-12 :** dans la capture pleine page à 768 px, les trois panneaux de récompenses de l’espace marchand sont trop étroits et leurs textes se replient excessivement. Il n’y a pas de débordement horizontal, mais la lecture est dégradée. Cette composition préexistante est inscrite dans le plan DA-13 ; aucun changement DA-08 n’a été engagé dans DA-12.

### Analytics, consentement et données

- Les contrôles existants de consentement, retrait et événements autorisés restent verts. La préférence acceptée et la préférence refusée ont été capturées ; le parcours refusé n’émet pas d’événement identifié.
- Le déploiement Vercel de prévisualisation a été construit sans la configuration PostHog de production ; son HTML ne rend donc pas le composant de préférences. Les captures des deux choix viennent du même commit applicatif, servi en local avec une clé de fixture (`phc_consent_fixture`) et analytics interceptés. La production actuelle, contrôlée en lecture seule, rend bien le lanceur et le composant. Cette différence d’environnement est documentée et aucune clé de production n’a été utilisée.
- Le CTA final conserve l’attribution et le tracking antérieurs. Aucun nouveau champ personnel n’est ajouté ; le formulaire n’est pas soumis, aucun jeu réel n’est lancé, aucun e-mail n’est envoyé et aucun contact n’est créé.
- Les appels analytics et Vercel Insights ont été interceptés pendant les captures.

### SEO et indexabilité

- Préversion DA-12 (déploiement du head PR `3c77732`) : HTTP 200, `X-Robots-Tag: noindex`, titre « Jeux par QR code pour commerces : roue et ticket à gratter | Okado », canonical `https://www.okado.app`, un `FAQPage` avec dix questions. Le HTML expose deux graphes JSON-LD distincts et un seul nœud `FAQPage`.
- Production actuelle contrôlée en lecture seule : HTTP 200, pas de `X-Robots-Tag: noindex`, canonical `https://www.okado.app`, un `FAQPage` avec neuf questions correspondant à la version actuellement publiée. Aucun déploiement de production n’a été fait.
- Les deux schémas de la préversion sont les graphes distincts décrits plus haut ; le balisage structuré n’a pas été supprimé.

### CI et Vercel

- Sur le commit applicatif `044c40d`, les checks Vercel `okado-index` et `growth` sont réussis. Le Quality Gate GitHub [#1421](https://github.com/Znybnl/growth/actions/runs/47720489914) est réussi (**4/4 jobs** : build/source, PostHog/consentement, landing/axe et contrôle visuel).
- Pour le head documentaire/captures `b614650`, le Quality Gate [#1422](https://github.com/Znybnl/growth/actions/runs/47724306039) est terminé avec **4/4 jobs réussis**. Pour le head PR `3c77732`, le Quality Gate [#1423](https://github.com/Znybnl/growth/actions/runs/47725373585) est également terminé avec **4/4 jobs réussis** (source/build, PostHog/consentement, landing/axe et contrôle visuel) ; les checks Vercel `okado-index` et `growth` sont verts. Aucun de ces commits documentaires ne modifie le code applicatif (`044c40d`).

## Comparatifs et captures

- [Comparatifs D+ / version avant DA-12 / DA-12](COMPARATIFS.md).
- [Captures exactes de la préversion DA-12](captures/vercel-pr-b614650/).
- [Captures des choix de consentement en build local de fixture du commit `044c40d`](captures/local-fixture-044c40d/) ; elles ne sont pas présentées comme des captures du déploiement Vercel.
- [FAQ au clavier et réponses longues](captures/vercel-pr-b614650/faq-keyboard-focus-320.jpg) · [FAQ ouverte mobile](captures/vercel-pr-b614650/faq-open-390.jpg) · [CTA final mobile](captures/vercel-pr-b614650/final-cta-390x844.jpg) · [Footer mobile](captures/vercel-pr-b614650/footer-390x844.jpg).
- [Manifeste responsive](captures/vercel-pr-b614650/manifest.json) et [ressource VIS-38](../../../../apps/landing-page/public/images/homepage/da-12/vis-38-orbite-prune.svg).

## Suivi séparé — sécurité #916 / PR #944

- La PR [#944](https://github.com/Znybnl/growth/pull/944) demeure distincte, ouverte et non fusionnée. L’issue [#916](https://github.com/Znybnl/growth/issues/916) reste ouverte jusqu’à validation de l’intégration.
- Après récupération du dernier `origin/main` (`1827c39`), les 7 chemins touchés par #944 ne recoupent aucun des 10 chemins modifiés sur `main` depuis leur base commune. Aucun rebase ni force-push n’est nécessaire pour cette divergence.
- `npm audit --omit=dev` et `npm audit` sur le worktree #944 : **0 vulnérabilité** chacun. Aucun changement de PostHog ni override n’a été introduit.
- Le contrôle actuel de GitHub Advisory Database indique que GHSA-fc5q-39xc-vjpf (Picomatch) a été retiré le 18 novembre 2026 et GHSA-gcqx-w48m-w2h4 (deepmerge) le 16 novembre 2026. La PR #944 retire les tolérances correspondantes plutôt que de prolonger l’exception Picomatch ; les seuils d’audit restent à zéro.
- Preuves antérieures conservées dans #944 : garde-fou **12/12**, audit production et complet, comparaison cache restauré/cache vierge. La reproduction historique avait renvoyé le même résultat avec les deux types de cache ; l’origine du faux résultat vert n’est donc pas attribuée au cache seul.
- Sur le commit `600db2d`, le Quality Gate #1420 est réussi (4/4 jobs) et les deux checks Vercel sont verts. La PR #944 reste ouverte et attend la validation propriétaire ; aucune fusion n’est autorisée dans cette livraison.

## Lighthouse et préparation DA-14

Aucune série Lighthouse n’a été lancée sur le commit `044c40d`; les mesures ci-dessous sont le dernier repère avant DA-12, sur `93095f4`, et ne sont pas présentées comme des résultats DA-12 :

| Cible et profil | Performance | Accessibilité | Bonnes pratiques | SEO | LCP médian | TBT médian |
|---|---:|---:|---:|---:|---:|---:|
| Production, mobile | 68 | 100 | 100 | 100 | 2 944 ms | 1 822 ms |
| Préversion `93095f4`, mobile | 77 | 100 | 100 | 69 | 2 302 ms | 1 013 ms |
| Production, desktop | 99 | 100 | 100 | 100 | 672 ms | 85 ms |
| Préversion `93095f4`, desktop | 99 | 100 | 100 | 69 | 563 ms | 107 ms |

Le SEO de préversion à 69 est cohérent avec son noindex volontaire. Le mobile était meilleur dans cette série, mais son TBT restait élevé et variable. DA-14 doit reprendre une mesure comparable sur la version finale après DA-13 avant validation de fusion.

## Écarts résiduels et statut des issues

- Réserve responsive de l’espace marchand à 768 px, à reprendre en DA-13.
- Pas de nouveau Lighthouse sur DA-12 : mesure comparée reportée à DA-14.
- #910 à #913 restent des améliorations non bloquantes ouvertes. #917, #918, #924, #925, #942 et #943 restent ouvertes jusqu’à leur réception propriétaire. #952 et #916 restent ouvertes. #914 est déjà fermée après réception DA-00.
- Aucun défaut bloquant propre à DA-12 n’a été observé lors de cette recette. PR #909 et PR #944 restent ouvertes et non fusionnées.

## Plan consolidé DA-13 — finitions responsives

1. **DA-07 — galerie :** établir l’origine de la bande blanche de « Vert bouteille & rubans » ; ne la corriger que si l’inspection de la ressource et du rendu confirme un remplissage artificiel. Préserver les recadrages des 39 modèles.
2. **DA-08 / VIS-25 :** recomposer la carte marketing avec un vrai jeu reconnaissable et des réglages Okado authentiques lisibles sur un vrai smartphone, selon D+ ; ne pas inventer d’écran ni de donnée.
3. **DA-08 / VIS-26 :** rendre le nom du lot réellement lisible à 390 px et conserver `4,00 €` insécable, sans réduire les autres textes.
4. **DA-08 / tablette :** recontrôler le groupe des cartes de récompenses à 768 px et réorganiser les colonnes pour éviter la compression constatée, en préservant les captures authentiques des fonctions.
5. **DA-09 :** équilibrer les trois sélecteurs sur mobile, réduire le vide du panneau prune desktop et harmoniser les espacements. Préserver le visuel produit D+ VIS-31 (image générée et illustrative, sans marque), VIS-30 corrigé, `GiftSuggestions` et ses données.
6. **DA-11 :** ajuster la hiérarchie du titre, l’alignement des champs et curseurs, la hauteur des cartes, la largeur des CTA et les espaces de la carte tarifaire. Ne modifier ni formules, ni paramètres, ni sources `LocalizedPrice`, ni tarifs localisés France/Canada, ni les quatre champs et quatre curseurs.
7. **Recette DA-13 :** comparer D+, version antérieure et nouvelle version à 1920, 1440, 1280 × 720, 1280 × 600, 1024, 768, 390 et 320 px ; inspecter polices, visuels, focus, filtres, démonstration et simulateur, avec axe-core et absence de débordement.

## Plan DA-14 — performance et qualité finale

- Comparer production et préversion sur la même version Chromium et les mêmes profils, en alternant les cibles, en réinitialisant cache et stockage et en bloquant les outils de mesure analytics sur les deux environnements. Garder cinq passages par profil, publier les données brutes, médianes et métadonnées.
- Objectifs laboratoire : mobile Lighthouse Performance ≥ 90 ; accessibilité ≥ 95 (viser 100) ; bonnes pratiques ≥ 95 (viser 100) ; desktop Performance ≥ 95 ; LCP ≤ 2,5 s ; TBT ≤ 300 ms visé. SEO production ≥ 95. Interpréter le SEO préversion en tenant compte du `X-Robots-Tag: noindex` conservé.
- Distinguer les résultats de laboratoire des Core Web Vitals terrain P75 : LCP ≤ 2,5 s, INP ≤ 200 ms, CLS ≤ 0,1, seulement si le volume de données est suffisant.
- Examiner les tâches longues, le coût Style/Layout et l’hydratation avant toute optimisation ciblée.
- Mesurer les effets de `content-visibility` : taille réservée, chargement, navigation clavier, recherche navigateur, ancres, défilement et CLS. N’entreprendre aucune refactorisation générale sans preuve de régression et périmètre validé.
- Terminer lint, build, suite E2E complète, contrôles analytics/consentement, axe-core, SEO et checks CI/Vercel sur le commit de livraison. Avant toute fusion ou déploiement, faire valider les preuves au propriétaire.

## Retour arrière

La procédure couvre **l’intégralité de la PR #909**, pas seulement DA-12 : après accord propriétaire et identification de la stratégie de merge, revert complet du squash ou du merge commit, ou revert de tous les commits de la PR en ordre inverse. Rejouer lint, build et recette ciblée sur la PR de rollback, vérifier sa préversion et ne déclencher aucune publication avant validation propriétaire. La PR n’est pas fusionnée et la production n’a pas été modifiée dans cette livraison.
