# DA-00 — audit et maquettes de la page d’accueil OKADO

> **Archive historique.** Le référentiel actif est désormais [Creative Editorial V2](../creative-editorial/design_pongo.md). Les SFD, audits, maquettes, captures et preuves de recette de ce dossier sont conservés comme historique. La V1 du référentiel est archivée dans le dossier Creative Editorial V2. Ces documents n’autorisent pas à eux seuls une modification du site.

**État historique au 2 décembre 2026 :** V1/V2 conservées. La direction D est retenue et affinée en D+. Le Hero et la police de titre proposée sont soumis à validation.
**Issue :** [#914](https://github.com/Znybnl/growth/issues/914)  
**PR de rattachement :** [#909](https://github.com/Znybnl/growth/pull/909)  
**SHA candidat audité :** 3c38483d09537dca1bab41f366432847f624c876  
**Date des captures :** 2 décembre 2026.

Ce dossier traite uniquement DA-00. Il conserve l’audit, les directions V1/V2, l’inventaire VIS-01 à VIS-38 et les rendus antérieurs ; D+ est versionné séparément. Aucun composant, route, prix, simulateur, contenu commercial, événement analytique ou comportement de l’application n’a été modifié par les livrables DA-00. Aucune mise en production ni fusion n’a été effectuée. Les prévisualisations Vercel automatiques de la PR restent des contrôles de revue.

## Références historiques — DA-00 D+

À la date de ce dossier, la direction D — « Créativité professionnelle » — était retenue comme base artistique et affinée en D+. V2 était disponible comme historique comparatif. Le jalon présentait le Hero desktop/mobile et la comparaison Georgia / Playfair Display / DM Serif Display au propriétaire. La production des captures marchandes (#910), des photographies (#912) et de la maquette complète était séquencée après validation du Hero. Creative Editorial V2 remplace ces indications comme référentiel actif.

- [D+ — revue du Hero et des choix typographiques](d-plus/README.md)
- [Ouvrir la planche statique D+](d-plus/index.html)
- [Arbitrage D+](d-plus/arbitrage-dplus.md)
- [Recette responsive du Hero](d-plus/recette-hero.md)

- [Comparatif artistique DA-00 V2](v2/README.md)
- [Ouvrir la planche HTML statique](v2/comparatif.html)
- [Recette visuelle V2](v2/recette-v2.md)

La décision D+ n’approuve pas la page complète ni DA-01. Ne pas entreprendre l’intégration avant les validations prévues dans l’issue #914.

## À parcourir

- [Spécification complète archivée](../../specifications/SFD_REFONTE_GRAPHIQUE_ACCUEIL.md)
- [Audit visuel et mesures responsive](audit-visuel.md)
- [Trois directions et recommandation](directions.md)
- [Plan de composition par section](comparaison-sections.md)
- [Système visuel proposé](systeme-visuel.md)
- [Références SaaS et enseignements](benchmark.md)
- [Inventaire des 38 ressources](inventaire-visuels.md)
- [Comparaison des compositions par section](comparaison-sections.md)
- [Prototype statique](mockups/recommended.html)
- [Recette et limites restantes](recette-da00.md)

## Maquette complète V1 — direction B, référence archivée et non approuvée

- [Maquette complète desktop — 1440 px](mockups/recommended-1440.webp)
- [Maquette complète tablette — 768 px](mockups/recommended-768.webp)
- [Maquette complète mobile — 390 px](mockups/recommended-390.webp)

Les rendus ont été générés depuis le prototype statique local avec Inter et les ressources du dépôt. Voir les [mesures de rendu](mockups/render-manifest.json) et le [compte rendu de recette](recette-da00.md). Les CTA et commandes restent des éléments d’illustration, sans destination ni collecte.

Un [rendu de contrôle à 320 px](mockups/recommended-320.webp) complète les trois maquettes cibles ; il vérifie le confinement sans ajouter une quatrième direction à faire valider.

## Captures principales

### Candidat PR #909

- [Page complète — 1440 px](baseline/homepage-1440-full.webp)
- [Page complète — 768 px](baseline/homepage-768-full.webp)
- [Page complète — 390 px](baseline/homepage-390-full.webp)
- [Toutes les captures de sections — 1440 et 390 px](baseline/sections-manifest.json)
- [Mesures aux sept largeurs](baseline/layout-measurements.json)

### Production sur main

- [Page complète — 1440 px avec panneau de mesure](baseline/production/homepage-1440-full.webp)
- [Page complète — 390 px avec panneau de mesure](baseline/production/homepage-390-full.webp)
- [Panneau ouvert — 1440 px](baseline/production/consent-open-1440-viewport.webp)
- [Panneau ouvert — 390 px](baseline/production/consent-open-390-viewport.webp)
- [Page après le choix Refuser — 1440 px](baseline/production/no-preferences/homepage-1440-full.webp)
- [Page après le choix Refuser — 390 px](baseline/production/no-preferences/homepage-390-full.webp)
- [État des préférences](baseline/production/consent-states.json)

### Références observées le 2 décembre 2026

- [Typeform — 1440 px](baseline/references/typeform-1440.webp) · [390 px](baseline/references/typeform-390.webp)
- [Shopify — 1440 px](baseline/references/shopify-1440.webp) · [390 px](baseline/references/shopify-390.webp)
- [Canva — 1440 px](baseline/references/canva-1440.webp) · [390 px](baseline/references/canva-390.webp)
- [Square — 1440 px](baseline/references/square-1440.webp) · [390 px](baseline/references/square-390.webp)

Les aperçus Vercel sont protégés par authentification. Le candidat de la PR audité correspond au [déploiement du SHA 3c38483](https://okado-index-fmoom8a83-pierrehbrunelle-8100s-projects.vercel.app/). Le lien temporaire de partage n’est volontairement pas conservé dans le dépôt.

## Limites à valider

- La maquette détaillée représente la direction B ; les pistes A et C sont décrites et comparées, mais ne sont pas maquettées en pages complètes.
- Les captures marchandes authentiques manquantes restent suivies par [#910](https://github.com/Znybnl/growth/issues/910), les photographies par [#912](https://github.com/Znybnl/growth/issues/912), les témoignages par [#911](https://github.com/Znybnl/growth/issues/911) et les modèles saisonniers par [#913](https://github.com/Znybnl/growth/issues/913).
- Le panneau de préférences d’audience est absent du déploiement preview courant ; la production affiche les états ouvert et refusé. Ne pas extrapoler cette configuration preview au comportement de production.
- La confirmation de gain du Hero est une capture authentique de la démonstration locale, avec lot fictif et sans saisie de coordonnées.
- Cette proposition est en attente de validation propriétaire. Ne pas engager DA-01 ni modifier la page de production sur la seule base de ce dossier.
