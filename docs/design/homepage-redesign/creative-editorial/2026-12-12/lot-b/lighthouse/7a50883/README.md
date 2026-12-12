# Lighthouse DA-14 — `7a50883`

Mesure de comparaison à trois cibles : production (`727bdf3f8b16e78ade10d3ff5673741a8c96d903`), référence avant lot B (`802e0163121e6d2decbd3579ce9a00f030011296`) et candidat (`7a50883e38d2a8e83444e41c6f9cf8d0e5fb7d5d`). Le commit candidat contient la livraison applicative du lot B et le correctif de workflow DA-14; aucune modification de l’application n’a été faite entre `7044ca6` et `7a50883`.

- Workflow : [DA-14 Lighthouse diagnostic, run 49009948529](https://github.com/Znybnl/growth/actions/runs/49009948529), résultat **success**.
- Environnement CI : GitHub Actions `ubuntu-24.04`, Node `22.23.5`, Chrome for Testing `152.0.7977.82`, Lighthouse `13.4.1`.
- Méthode : builds isolés depuis les lockfiles, cibles alternées, cinq premières visites par profil mobile/desktop et cible, puis trois contrôles mobiles distincts par cible avec cookie de consentement refusé. Les séries ne sont pas fusionnées.
- Résultat : 39 audits complets. Le `summary.md` adjacent est le résumé produit par le workflow. L’archive complète des rapports JSON, traces et mesures se trouve dans l’artefact `da14-lighthouse-49009948529-1`, conservé par GitHub jusqu’au 11 janvier 2027.

Les premières tentatives sur la révision précédant `7a50883` ont échoué avant la création des jobs à cause d’une erreur de structure YAML. Elles ne constituent pas une mesure. Le workflow corrigé a été relancé sur la révision exacte indiquée ci-dessus.
