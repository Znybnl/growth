# DA-01 — Fondations D+

La landing utilise Tailwind CSS 4 et les tokens globaux de `globals.css`. Le layout charge Inter via `next/font`. Les chapitres mélangent utilitaires Tailwind et CSS Modules. `PrimaryButton` centralise navigation, attribution et événements. Les champs et contrôles métier conservent leurs composants. L’application marchande est un workspace distinct.

Le fichier `apps/landing-page/src/app/dplus-foundations.css` définit les tokens, états, couleurs de succès et de lavande renforcée, surfaces claires/sombres, échelle d’espacements, rayons, ombres et transitions sous `.okado-dplus`. Les conteneurs immersif, standard et éditorial sont définis à 90 rem, 80 rem et 53,75 rem. La grille passe de 12 colonnes sur desktop à 8 sur tablette puis 4 sur mobile ; `.dplus-full` permet une composition Bento sur douze colonnes. Les motifs VIS-01 à VIS-03 disposent de classes réutilisables et VIS-04 s’appuie sur les icônes Lucide existantes avec une épaisseur commune. Les animations et transitions se réduisent avec `prefers-reduced-motion`.

Playfair Display est chargée avec `next/font/local` depuis `apps/landing-page/src/assets/fonts/`; la police et sa licence OFL sont embarquées dans la racine du projet Vercel. La source approuvée reste aussi sous `docs/design/homepage-redesign/d-plus/fonts/`. Son appel se trouve dans `apps/landing-page/src/app/page.tsx` : Next ne la précharge que sur l’accueil. Les autres pages conservent Inter. Les CTA D+ utilisent le véritable `PrimaryButton` avec sa navigation, ses événements et son attribution existants ; les classes D+ sont ajoutées par une prop optionnelle sans modifier les appels existants. Le Header partagé reçoit des règles limitées à l’accueil lorsque `main.okado-dplus` est présent.

La planche HTML relit les mêmes règles et charge les polices locales du prototype. Les pages non intégrées gardent leurs sélecteurs et leur présentation.

Pour les cadres de téléphone décoratifs, le ratio retenu est 9:19,5. Les images du Hero et de Personnalisation utilisent un ajustement proportionnel dans ce cadre. Les captures déjà cadrées en téléphone et l’interface de jeu interactive conservent leurs dimensions natives. Le repère `--dplus-phone` formalise cette convention pour les futures intégrations.

## Validation et lot B

DA-01 est validé par le propriétaire le 4 décembre 2026. Ses tokens, sa grille, ses motifs, sa typographie et ses états sont intégrés dans la landing. Le lot B DA-02 (Header et réassurance) et DA-03 (Hero validé) est livré dans la PR #909 et reste soumis à validation propriétaire via les issues ouvertes [#917](https://github.com/Znybnl/growth/issues/917) et [#918](https://github.com/Znybnl/growth/issues/918). Les arbitrages et la recette sont documentés dans [le compte rendu DA-02/DA-03](../da-02/README.md). Aucun lot DA-04 ou ultérieur n’est engagé.

## Finitions suivies pour les prochains chantiers

| Lot | Point de contrôle |
|---|---|
| DA-04 | Rendre plus visible la découverte de la fiche Google. Proposer le partage d’expérience sans condition de participation ou de gain. Conserver la précision dans la FAQ. |
| DA-06 | Harmoniser titre, sélecteurs et équilibre vertical desktop en conservant les six combinaisons. |
| DA-08 | Identifier chance et stock, nettoyer les extraits Gains et clarifier les réglages de Personnalisation. |
| DA-14 | Vérifier sur téléphone physique et au lecteur d’écran. |

Les motifs orbitaux utilisent des formes CSS ou les SVG du prototype selon la composition. Réserver les formats WebP aux photos, préserver les proportions des captures et différer les images hors écran. Les ressources et leurs preuves restent dans le dossier D+.

## Lot B — DA-02 et DA-03

Le Header conserve ses destinations et son instrumentation. La barre d’essai répétitive est masquée uniquement sur l’accueil ; à 320 px, le CTA d’en-tête tient sur une ligne sans sa flèche décorative. Le Hero reprend le H1 validé, l’affiche statique Maison Botanique et le vrai rendu Beauty Pop. Le QR de la maquette reste non opérationnel. L’écran du jeu est cadré à 9:19,5 sans déformation ; le gain compact correspond à une remise affichée dans le jeu. La réassurance garde les engagements approuvés et précise l’absence d’application côté joueur ainsi que le contrôle des lots par le marchand.

Les détails, captures, commandes et résultats exacts sont disponibles dans [la recette DA-02/DA-03](../da-02/README.md).

## Recette

`npm run lint -w @okado/landing-page` et `npm run build -w @okado/landing-page -- --webpack` ont réussi. Le build a généré 73 pages statiques. `node docs/design/homepage-redesign/da-01/verify.mjs` confirme les polices chargées, les états au clavier, zéro débordement à 320, 390, 768 et 1440 px, zéro violation axe-core sur la planche et des cadrages Hero et Personnalisation au ratio 9:19,5. Les [mesures](captures/recette.json) et les captures de la planche et des deux cadres à 1440 et 390 px sont jointes. La matrice des 24 parcours de jeu appartient à DA-00 et n’a pas été relancée pour ces fondations. La recette physique et lecteur d’écran reste prévue en DA-14. L’audit de dépendances est suivi dans #916.
