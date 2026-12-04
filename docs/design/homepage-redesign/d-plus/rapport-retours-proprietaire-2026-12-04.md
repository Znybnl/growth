# Reprise de la maquette D+ — compte rendu

**Date :** 4 décembre 2026 · **Référence :** retours de revue de la maquette statique D+ liée à la PR #909.

> **Version historique du passage précédent.** Les mesures et le décompte de 11 images ci-dessous décrivent la première galerie marketing. Ils sont remplacés pour l’état courant par le [rapport final d’arbitrages des modèles et captures marchandes](rapport-arbitrages-modeles-espace-marchand-2026-12-04.md), qui inventorie les 39 choix actuels et sépare Confetti comme campagne existante. La recette responsive et axe-core de cette itération n’a pas été relancée dans ce passage.

## Périmètre

Seuls le prototype statique `mockup-complete/`, ses images, ses captures et les documents de revue/inventaire ont été travaillés. Aucun fichier de `apps/landing-page/` ou d’une autre application n’a été modifié. La direction D+ et les contenus commerciaux approuvés restent la base ; DA-01 n’est pas engagé.

## Corrections appliquées

- **Hero :** réchauffement du prune par des lumières plus claires ; titre en ivoire/champagne ; narration numérotée affiche QR → jeu sur téléphone → confirmation du gain. Le visuel conserve son QR de test, non utilisable.
- **Relation client :** composition rendue plus lisible avec deux lignes authentiques de l’interface de consentement (accord donné / « Non »), suivies d’une explication claire du caractère facultatif du consentement. Les lignes sont recadrées sans espace vide superflu.
- **Étapes :** centrage du titre et de l’introduction ajusté ; affiches A4 et A5 mises davantage en valeur.
- **Démonstration :** onglets numérotés et libellés, états cohérents et avertissement explicite que les captures sont statiques. Aucun moteur de jeu ou e-mail réel n’est suggéré.
- **Galerie :** rail horizontal accessible et filtrable, aperçu agrandi, 11 modèles complets issus des images marketing actuelles : 6 roues et 5 tickets. Confetti représente le secteur boutique ; les modèles saisonniers présents dans les sources (Noël traditionnel et Halloween) sont montrés comme modèles, sans sélection saisonnière dynamique.
- **Rentabilité et tarifs :** titres recentrés. Sliders et champs numériques sont synchronisés ; ni le prix ni la formule d’origine n’ont changé.
- **Captures :** pages entières et sections régénérées aux largeurs 1440, 768, 390 et 320 px.

## Arbitrages des cartes marchandes

| Carte | Arbitrage | Motif |
|---|---|---|
| Vue d’ensemble | Capture conservée et recadrée dans `dashboard-overview.webp`. | Garder les indicateurs et le tableau des jeux tout en excluant l’étiquette de démonstration visible dans l’ancien cadrage. Les valeurs sont toujours des données synthétiques, signalées dans l’alt et la documentation. |
| Personnalisation | Capture authentique conservée, cadrée pour montrer modèles et réglages. | Elle prouve visuellement l’étape Apparence existante sans inventer d’option. |
| Récompenses | Capture authentique conservée et ajustée au cadre. | Elle rend visibles les paramètres existants de lots et leurs règles ; aucune valeur n’a été ajoutée. |
| Supports | Capture authentique du générateur conservée ; exports A4/A5 réels agrandis dans le récit des étapes. | Montrer à la fois l’outil existant et ses livrables sans fabriquer une fonctionnalité. Les QR restent ceux de test. |
| Gains | Capture authentique du tableau conservée. | Elle montre les statuts, l’e-mail et les actions de retrait effectivement présents dans l’interface. |
| Contacts et consentements | Composition hybride à partir de deux recadrages de la même capture authentique : consentement enregistré et « Non ». | Cette vue plus courte rend la différence lisible dans le Bento et sur mobile. Aucun champ ni comportement CRM n’est ajouté. |

Aucune carte marchande n’a été remplacée par une illustration ; les recadrages et la composition des consentements améliorent la lecture tout en conservant l’interface réelle.

## Inventaire de la galerie

Les 11 éléments ci-dessous correspondent aux images complètes de la collection marketing de `apps/landing-page/src/lib/marketing-examples.ts` (exemples `gameModels`, `homeGameModels`, Hero et exemples saisonniers). Ils ne sont pas une affirmation d’exhaustivité de tous les fonds et identifiants de thème de l’application.

| Modèle | Mécanique | Source de l’image marketing |
|---|---|---|
| Nude Élégance | Ticket à gratter | `game-nude-elegance.webp` |
| Botanique Premium | Ticket à gratter | `game-botanique.webp` |
| Noir & Or Signature | Ticket à gratter | `game-noir-or-ticket.webp` |
| Lilas Soin Doux | Ticket à gratter | `game-lilas.webp` |
| Confetti | Ticket à gratter | `game-commerce.webp` |
| Classique | Roue | `game-restaurant.webp` |
| Beauty Pop | Roue | `game-beauty-pop.webp` |
| Noir & Or | Roue | `game-noir-or-wheel.webp` |
| Nude & Or | Roue | `game-nude-wheel.webp` |
| Noël traditionnel | Roue · saisonnier | `game-christmas.webp` |
| Halloween | Roue · saisonnier | `game-halloween.webp` |

Les images de carte existantes n’étant pas toutes des captures complètes d’un jeu rendu, aucun fond de catalogue isolé n’a été transformé en faux aperçu de modèle. La galerie saisonnière dynamique reste reportée dans #913.

## Résultats de vérification

- `node docs/design/homepage-redesign/d-plus/mockup-complete/scripts/prepare-assets.mjs` : réussi ; 50 images optimisées, 4,64 Mo.
- `node docs/design/homepage-redesign/d-plus/mockup-complete/scripts/render-mockup.mjs` : réussi ; aucune erreur JavaScript ou requête locale, aucune image manquante.
- Playwright : 14 sections exportées à deux largeurs (28 captures), quatre pages entières, trois états de démo aux formats desktop/mobile, filtres 6 roues/5 tickets, défilement/aperçu Confetti, zoom marchand, synchronisation/calcul des sliders et menu mobile.
- Responsive : aucune largeur supérieure au viewport à 1440, 768, 390 et 320 px ; Inter et Playfair chargées ; taille minimale des CTA principaux de 16 px.
- axe-core 4.12.1 : aucune violation détectée aux quatre largeurs testées.

La [recette détaillée](recette-conception.md) et le [manifeste](mockup-complete/screenshots/render-manifest.json) contiennent les mesures et interactions. Les résultats ne valent que pour la maquette statique ; aucun lint/build de l’application, E2E produit ou Lighthouse n’a été relancé dans cette tâche.

## Points non traités et blocages

- Aucun blocage à la livraison de cette itération de maquette.
- Les captures complètes des autres thèmes de la plateforme qui ne figurent pas dans la collection marketing ne sont pas reconstruites ; il faudrait des rendus de jeu complets validés pour les présenter sans spéculation.
- La sélection saisonnière dynamique, les photographies authentiques et les preuves clients restent des évolutions distinctes. Les issues #910 à #913 restent ouvertes et non bloquantes ; leur état GitHub n’a pas été modifié.
- Pas de changement produit, d’intégration DA-01, de merge ni de déploiement. La PR #909 reste ouverte pour la validation propriétaire.
