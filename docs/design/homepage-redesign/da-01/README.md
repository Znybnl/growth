# DA-01 — Fondations D+

La landing utilise Tailwind CSS 4 et les tokens globaux de `globals.css`. Le layout charge Inter via `next/font`. Les chapitres mélangent utilitaires Tailwind et CSS Modules. PrimaryButton centralise navigation et attribution. Les champs et contrôles métier conservent leurs composants. L’application marchande est un workspace distinct.

Le fichier `apps/landing-page/src/app/dplus-foundations.css` ajoute des couleurs, surfaces, états, règles typographiques, rayon, ombre, grille Bento à douze colonnes et espacements fluides sous `.okado-dplus`. Il est importé par la feuille existante. Les pages actuelles gardent leurs sélecteurs. La planche HTML relit les mêmes règles et charge les polices locales du prototype. Playfair Display est fourni avec sa licence OFL dans les actifs D+. La landing garde le chargement optimisé d’Inter. L’adoption applicative de Playfair et le raccord de PrimaryButton relèvent des sections qui utiliseront réellement ces primitives.

Pour les cadres de téléphone décoratifs, le ratio retenu est 9:19,5. Les images du Hero et de Personnalisation utilisent un ajustement proportionnel dans ce cadre. Les captures déjà cadrées en téléphone et l’interface de jeu interactive conservent leurs dimensions natives. Le repère `--dplus-phone` formalise cette convention pour les futures intégrations.

## Suite

DA-02 peut reprendre les tokens de conteneur et les états des liens après validation de la planche. DA-03 peut reprendre la typographie, les surfaces et le cadre de téléphone du Hero validé.

## Finitions suivies pour les prochains chantiers

| Lot | Point de contrôle |
|---|---|
| DA-04 | Rendre plus visible la découverte de la fiche Google. Proposer le partage d’expérience sans condition de participation ou de gain. Conserver la précision dans la FAQ. |
| DA-06 | Harmoniser titre, sélecteurs et équilibre vertical desktop en conservant les six combinaisons. |
| DA-08 | Identifier chance et stock, nettoyer les extraits Gains et clarifier les réglages de Personnalisation. |
| DA-14 | Vérifier sur téléphone physique et au lecteur d’écran. |

Les motifs orbitaux utilisent des formes CSS ou les SVG du prototype selon la composition. Réserver les formats WebP aux photos, préserver les proportions des captures et différer les images hors écran. Les ressources et leurs preuves restent dans le dossier D+.

## Recette

`npm run lint -w @okado/landing-page` et `npm run build -w @okado/landing-page -- --webpack` ont réussi. Le build a généré 73 pages statiques. `node docs/design/homepage-redesign/da-01/verify.mjs` confirme les polices chargées, les états au clavier, zéro débordement à 320, 390, 768 et 1440 px, zéro violation axe-core sur la planche et des cadrages Hero et Personnalisation au ratio 9:19,5. Les [mesures](captures/recette.json) et les captures de la planche et des deux cadres à 1440 et 390 px sont jointes. La matrice des 24 parcours de jeu appartient à DA-00 et n’a pas été relancée pour ces fondations. La recette physique et lecteur d’écran reste prévue en DA-14. L’audit de dépendances est suivi dans #916.
