# Recette de conception — maquette D+

> Archive des itérations précédentes. La version interactive et ses preuves figurent dans la [recette finale DA-00](recette-finale-da00.md).

**Date :** 4 décembre 2026 · **Support :** prototype statique isolé `mockup-complete/`.

> **Portée historique.** Les mesures, captures de galerie et résultats axe-core ci-dessous proviennent du passage précédent à 11 cartes. Pour l’état actuel à 39 modèles, consulter le [rapport d’arbitrages](rapport-arbitrages-modeles-espace-marchand-2026-12-04.md) et le [manifeste des captures visuelles](mockup-complete/screenshots/capture-manifest.json). La dernière mise à jour des captures n’a pas relancé cette recette ou axe-core.

## Vérifications exécutées

Depuis la racine du dépôt :

```powershell
node docs/design/homepage-redesign/d-plus/mockup-complete/scripts/prepare-assets.mjs
node docs/design/homepage-redesign/d-plus/mockup-complete/scripts/render-mockup.mjs
```

Les deux commandes ont réussi. La préparation produit 50 images optimisées (4,64 Mo au total). Playwright/Chromium a exporté les pages, les 28 captures de section, les états de démo et les états de galerie et de zoom. Aucun échec de requête locale ni erreur JavaScript n’est consigné dans le [manifeste de rendu](mockup-complete/screenshots/render-manifest.json).

| Largeur | Hauteur de page | Débordement horizontal | Images chargées | Inter / Playfair | Taille minimale des CTA principaux |
|---:|---:|---|---:|---|---:|
| 1440 px | 10 907 px | Aucun | 42/42 | Chargées | 16 px |
| 768 px | 13 331 px | Aucun | 42/42 | Chargées | 16 px |
| 390 px | 15 605 px | Aucun | 42/42 | Chargées | 16 px |
| 320 px | 15 913 px | Aucun | 42/42 | Chargées | 16 px |

Les captures mobiles sont désormais également en WebP. Les pages complètes sont dans `mockup-complete/screenshots/full/`; les captures de sections sont dans `mockup-complete/screenshots/sections/`.

## Interactions du prototype

- Les trois onglets de démo affichent la roue restaurant, le ticket boutique et la confirmation du gain. L’interface indique explicitement qu’il s’agit d’états visuels statiques ; elle ne prétend pas faire tourner un jeu ni envoyer un e-mail.
- La galerie compte 11 captures complètes tirées des exemples marketing actuels : six roues et cinq tickets. Le filtre, le rail horizontal, les flèches et l’aperçu Confetti ont été exercés.
- Le zoom d’une capture de l’espace marchand s’ouvre. Le menu mobile s’ouvre avec son état ARIA visible.
- Les quatre sliders et champs numériques sont synchronisés. Le test modifie le panier par le slider puis par le champ numérique et vérifie le recalcul. Les valeurs d’offre et la formule préexistantes sont conservées ; le retour aux valeurs initiales rend deux achats supplémentaires par mois.
- Les interactions ne testent que le prototype local. Elles ne valident pas le moteur de jeu, les inscriptions, les événements analytiques, l’envoi de courriels ni les services de production.

## Accessibilité statique

axe-core **4.12.1** a analysé le document à 1440, 768, 390 et 320 px avec les règles WCAG 2.0/2.1/2.2 A et AA et les bonnes pratiques : **aucune violation remontée** aux quatre largeurs. Le manifeste conserve le résultat pour chaque largeur.

Il s’agit d’un contrôle automatisé de prototype, pas d’une certification WCAG ni d’une recette manuelle au clavier ou au lecteur d’écran. L’intégration devra être testée dans l’application.

## Contrôle visuel

Le contrôle des captures finales a porté sur le Hero, la séquence affiche → jeu → gain, la section Relation client, les affiches A4/A5, la galerie, le Bento marchand, les sections de prix et le mobile. Le recadrage de Relation client a été resserré sur les seules lignes de consentement utiles ; le contenu blanc sans information a été retiré du rendu. Les états de consentement restent ceux des captures locales d’origine.

## Hors périmètre

Cette livraison ne modifie aucun fichier d’application et ne relance donc ni lint/build produit, ni les suites E2E produit, ni Lighthouse. Elle n’est pas une preuve de fonctionnement de la PR applicative #909 ou d’un déploiement. La galerie représente les 11 exemples marketing rendus en entier disponibles dans `marketing-examples.ts`; elle ne prétend pas recenser chaque thème et fond de personnalisation de l’application. La génération de sélections saisonnières dynamiques demeure l’issue distincte #913.
