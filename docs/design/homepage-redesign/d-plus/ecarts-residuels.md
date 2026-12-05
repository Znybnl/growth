# Écarts et limites résiduels — revue D+

## Évolutions distinctes, non bloquantes

- **#910 — captures authentiques des cartes marchandes :** les captures VIS-25 à VIS-29 et leurs recadrages sont maintenant fournis avec des données synthétiques, dont les variantes mobile de gains et consentements. L’issue reste ouverte comme suivi indépendant, conformément à la demande ; son état GitHub n’a pas été modifié.
- **#911 — témoignages et études de cas :** aucun témoignage, logo partenaire, résultat ou marchand réel n’a été inventé ni utilisé.
- **#912 — diversification photographique :** les images D+ sont illustratives et générées. Elles ne constituent pas des photos de clients ou commerces authentiques ; l’issue reste la voie de diversification.
- **#913 — sélection saisonnière des modèles :** la galerie statique inclut désormais les aperçus marketing complets Noël traditionnel et Halloween ainsi que Confetti pour le commerce. Elle ne sélectionne pas automatiquement les modèles selon la saison ; cette évolution demeure distincte.

Les quatre issues demeurent non bloquantes et ouvertes. Aucune issue n’a été fermée ni réécrite dans cette livraison.

## Limites de preuve

- La maquette et ses interactions sont statiques ; elles ne valident pas la fonctionnalité React/Next, les formulaires, la mécanique de grattage, les six combinaisons métier, l’analytics, les événements sans cookies, l’inscription ou les services d’e-mail.
- Les scènes photo, les lots, les contacts, les métriques et les adresses `.test` sont fictifs. L’URL de QR des exports d’affiche est réservée aux tests et ne doit pas servir en campagne.
- La recette d’accessibilité automatisée ne remplace pas un test manuel avec clavier et lecteur d’écran ni la recette de l’application après intégration.
- La balise de non-indexation du fichier de prototype est volontaire. Le prototype n’a pas été déployé sur Vercel ni publié comme route ; il se consulte localement ou depuis l’archive de revue.
- Le rapport Lighthouse de la page PR #909 reste dans la description de la PR. Aucun Lighthouse complémentaire n’a été lancé sur le prototype statique.
- Les 11 éléments de la galerie sont les exemples marketing rendus en entier disponibles dans `marketing-examples.ts`. Les identifiants de fonds et de personnalisation qui n’ont pas d’image complète de jeu ne sont pas reconstruits en aperçus.

## Décision de suite

Le [compte rendu des retours propriétaire du 4 décembre](rapport-retours-proprietaire-2026-12-04.md) et la [recette de conception](recette-conception.md) résument les corrections, arbitrages et mesures. La maquette D+ peut être soumise à l’approbation du propriétaire pour clôturer l’étape DA-00. Ne pas engager DA-01, fusionner #909 ou déployer en production avant l’autorisation requise. Une fois la maquette validée, les écarts visuels observés pourront être traduits en tâches d’intégration distinctes.
