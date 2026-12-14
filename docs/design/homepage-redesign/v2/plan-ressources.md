# Plan de production des ressources DA-00

## Dépendances importantes

| Dépendance | Ressource attendue | Exigences avant usage | Lien |
|---|---|---|---|
| Espace marchand | Cinq captures authentiques : éditeur/personnalisation, lots/récompenses, génération des affiches, gestion des gains, contacts/consentements | Environnement et données approuvés ; aucune donnée personnelle ; légendes fidèles à la fonctionnalité ; validation par le propriétaire | Issue [#910](https://github.com/Znybnl/growth/issues/910) |
| Photographies | Scènes distinctes pour beauté, restauration et boutique ; clients en situation et remise de récompense ; trois exemples de lots photographiés | Droits d’utilisation, représentativité et description exacte ; ne pas présenter une image illustrative comme client ou marchand Okado | Issue [#912](https://github.com/Znybnl/growth/issues/912) |

Les deux issues restent des évolutions distinctes et non bloquantes pour les corrections fonctionnelles de la PR #909. Elles sont cependant des dépendances de qualité pour la maquette complète DA-01 : les captures actuelles peuvent suffire à arbitrer la composition de principe, pas à évaluer une page finale riche en preuves visuelles.

## Séquence proposée

1. Arbitrer A/B/C/D et les choix photo, prune et motif.
2. Obtenir les captures marchandes #910 et les ressources visuelles photo #912 selon les droits et règles de confidentialité applicables.
3. Vérifier fidélité, contexte, lisibilité et cohérence des fichiers fournis ; actualiser les descriptions alternatives et les légendes.
4. Produire les visuels dédiés au fonctionnement (VIS-13 à VIS-16) et aux récompenses (VIS-30 à VIS-32), en réutilisant des captures ou photographies authentiques plutôt qu’en inventant des écrans ou résultats.
5. Préparer alors la maquette DA-01 complète pour validation, sans intégrer le code applicatif avant le processus d’approbation prévu.

## Ressources secondaires

- Les témoignages/études de cas authentiques restent sous #911. Ne pas écrire de témoignages de substitution.
- La sélection saisonnière dynamique reste sous #913. La planche n’emploie aucun modèle saisonnier.
- Les captures fonctionnelles de démonstration et les modèles existants peuvent être réutilisés avec un contexte de secteur exact.
- Le tableau de bord actuel peut rester dans les propositions, accompagné de la mention « vraie capture Okado · données fictives ».

## Inventaire provisoire des motifs

Les quatre motifs V2 sont des SVG vectoriels locaux et des propositions de composition, pas des assets approuvés de marque. Le fichier d’arbitrage [directions.md](directions.md) les décrit. Si une piste est choisie, faire valider les proportions, l’usage décoratif, le contraste et les déclinaisons avant intégration.
