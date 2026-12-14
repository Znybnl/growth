# Audit visuel — production et candidat PR #909

**Capture :** 2 décembre 2026. **Parcours observé :** navigateur Chromium, polices et images chargées avant capture.  
**Scope :** observation visuelle uniquement ; aucune fonctionnalité ni donnée de marchand n’a été modifiée.

## Versions comparées

| Environnement | Version | Résultat observé |
|---|---|---|
| Production | www.okado.app, SHA main bed20628f0f623f33907ed5d0474fe334846e449, déploiement READY | Page actuelle centrée sur la démo, galerie de six modèles, 9 sections principales. Le panneau de choix de mesure est affiché avant décision. |
| Candidat PR | Déploiement Vercel du SHA 3c38483d09537dca1bab41f366432847f624c876 | Page marketing remaniée, 12 sections et une bande de réassurance, soit 13 blocs visuels. Démonstration, galerie de quatre modèles, espace marchand, suggestions de lots, secteurs, simulateur, tarif, FAQ et CTA. |
| Prototype DA-00 | HTML statique du dossier mockups | Nouvelle composition de référence uniquement ; ne remplace ni la production ni la PR. |

La maquette B complète a été rendue aux largeurs cibles 1440, 768 et 390 px. Elle fait 10 142, 10 500 et 11 534 px de hauteur respectivement ; un contrôle complémentaire à 320 px mesure 12 478 px. Les 13 images se chargent, Inter est chargé et aucune erreur de rendu ni largeur horizontale excédentaire n’a été relevée à ces quatre tailles. Les valeurs sont dans [le manifeste du rendu](mockups/render-manifest.json). Elles décrivent une composition locale et ne sont pas des scores de performance.

La production et la PR présentent des structures différentes. Les écarts entre ces captures sont donc une différence de version et non une régression détectée dans ce chantier.

## Captures du candidat PR #909

Captures complètes : 1920, 1440, 1280, 1024, 768, 390 et 320 px dans le dossier baseline. Les 13 blocs principaux sont également capturés séparément à 1440 et 390 px ; l’en-tête fixe est masqué uniquement dans ces extraits isolés pour empêcher qu’il ne recouvre la section.

| Largeur | Hauteur totale | Largeur document | Débordement horizontal | H1 |
|---:|---:|---:|---|---:|
| 1920 | 10 011 px | 1920 px | Non | 68 px |
| 1440 | 9 998 px | 1440 px | Non | 64,8 px |
| 1280 | 9 921 px | 1280 px | Non | 57,6 px |
| 1024 | 10 108 px | 1024 px | Non | 46,08 px |
| 768 | 11 680 px | 768 px | Non | 40 px |
| 390 | 15 787 px | 390 px | Non | 36 px |
| 320 | 16 334 px | 320 px | Non | 36 px |

Le calcul compare documentElement.scrollWidth et la largeur du viewport après le chargement des polices. Il constate l’absence de débordement horizontal global ; il ne remplace pas un contrôle d’accessibilité ni une recette interactive.

## Captures de production et mesure

Sur www.okado.app, le composant de préférences est visible avant le choix. L’état ouvert a été capturé à 1440 et 390 px. Le bouton **Refuser** a été actionné afin de produire une capture de l’état sans panneau. Le choix de refus est mémorisé par le site ; il n’a pas été traité comme une absence de stockage. Aucun formulaire n’a été rempli.

La décision #862 documente un flux cookieless indépendant du choix, sans cookie, stockage local/session ni profil. Le refus porte sur la mesure complémentaire avec cookies et Vercel Analytics ; la mesure cookieless demeure distincte. L’audit n’a ni inspecté de données privées PostHog, ni envoyé de coordonnées ou de contenu libre, ni modifié la configuration de mesure.

Le composant de préférences n’est pas rendu sur le déploiement preview actuel. Cette différence est notée dans la capture et ne doit pas être « corrigée » en simulant une bannière : la production fournit les deux états authentiques requis. La mesure cookieless de la preview peut demeurer indépendante du consentement conformément à #862.

## Lecture visuelle du candidat PR

- **Hero :** promesse, explication, CTA d’essai et lien vers la démo sont immédiatement visibles. La scène est une photo de comptoir portant une affiche avec deux petites interfaces superposées. La future composition demandée par le SFD doit montrer un smartphone dominant, l’affiche et une confirmation cohérente plutôt que deux téléphones de taille réduite.
- **Réassurance :** les trois informations sont concises. La bande forme une transition nette sous le Hero.
- **Bénéfices :** trois cartes illustrées expliquent fidélisation, animation du commerce et relation client. Les photos et composants partagent beaucoup de surfaces blanches arrondies.
- **Fonctionnement :** les étapes sont lisibles avec une photo d’affiche réutilisée du Hero. La réutilisation est claire mais réduit la variété visuelle.
- **Démonstration :** les sélecteurs sont visibles avant la simulation ; le téléphone et les panneaux de résultat gardent une hiérarchie. Dans l’état initial, le panneau de parcours à droite a beaucoup d’espace libre ; sur mobile, le parcours devient long en empilant téléphone et panneau. La fonctionnalité n’est pas modifiée dans DA-00.
- **Galerie :** les quatre modèles sont correctement nommés, deux roues et deux tickets. À 1440 px, quatre colonnes rendent les écrans de téléphone petits ; la direction proposée leur réserve plus de place. Les quatre modèles restent statiques et aucune saisonnalité n’est ajoutée.
- **Espace marchand :** la capture du tableau de bord est identifiée comme interface Okado avec données fictives. Les cinq autres bénéfices sont des cartes textuelles. Il manque cinq captures marchandes authentiques ; elles restent dans #910. Les captures non authentiques ne seront pas maquettées comme des interfaces réelles.
- **Suggestions de lots :** le secteur, les suggestions, coûts estimés, probabilités et conditions sont visibles. La proposition conserve exactement ces données et leurs limites.
- **Secteurs :** trois cartes facilitent le choix du métier. Les images actuelles proviennent de ressources éditoriales et d’illustrations ; elles ne sont pas présentées comme des clients Okado. La diversification est suivie par #912.
- **Simulateur et tarif :** ils restent deux chapitres distincts, dans le même wrapper de composition, et gardent les calculs, valeurs, prix et avertissements existants.
- **FAQ :** les questions repliées et les liens juridiques sont sobres et lisibles. Le principe d’accordéon est conservé.
- **CTA final et footer :** le CTA final détache la dernière conversion ; le pied de page reste compact et répartit les liens en colonnes.

## État de la preuve

Les captures ont été produites sur les déploiements réellement servis ; aucune maquette ou bannière n’a été injectée dans l’application. Les images peuvent servir au comparatif avant/après de la direction choisie. Elles ne constituent pas une mesure Lighthouse, une recette fonctionnelle complète ou une validation d’indexabilité.

Sources de version : [PR #909](https://github.com/Znybnl/growth/pull/909), [commit main bed2062](https://github.com/Znybnl/growth/commit/bed20628f0f623f33907ed5d0474fe334846e449), [commit PR 3c38483](https://github.com/Znybnl/growth/commit/3c38483d09537dca1bab41f366432847f624c876).
