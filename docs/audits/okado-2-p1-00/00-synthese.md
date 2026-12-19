# P1-00 — Synthèse et état d'avancement

**Statut : P1-00 validée et close par le propriétaire.** D01/D14, la protection des nouvelles capacités et la première PR inactive ont été validés ; P1-01 est autorisée dans les limites de l'issue [#1022](https://github.com/Znybnl/growth/issues/1022). Cette autorisation ne vaut pas validation d'une migration, d'un merge ou d'un déploiement. Aucun code applicatif, migration finale, fournisseur ou production n'a été modifié pendant P1-00.

## Référence et décisions

Worktree `codex/okado-2-p100`, commit `822ddb44bb67ef2ba19d5a1eb42fd3c99130c246`, identique à origin/main lors de sa création. Le chantier Stripe #1008 est livré selon confirmation du propriétaire et inclus dans cette référence. Le comportement pré-jeu est maintenu par décision produit, sans validation juridique ; aucun correctif de ce parcours dans Okado 2.0. F3 reste limité à la carte et à l'espace client minimal, sans centralisation des gains. Les fichiers locaux résiduels de l'ancien chantier ne sont pas repris.

## Résultats

- [A — architecture et schéma](A-architecture.md) : carte physique et inventaire des objets, contraintes, index et grants pertinents pour les fondations ; pas une certification de toute la base.
- [B — sécurité et données](B-securite.md) : risques et matrice des routes pertinentes et capacités proposées ; les permissions effectives en production restent à vérifier avant exposition.
- [C — produit](C-produit.md) : écarts F0–F7, pistes de réutilisation et dépendances ; détails à confirmer aux issues concernées.
- [D — backlog et décisions](D-backlog-decisions.md) : registre D01–D22 et confrontation individuelle P1-00 à P1-28 aux recherches GitHub ciblées ; absence générale de doublons non garantie.
- [E — recette et PR](E-recette-premieres-pr.md) : correspondance G01–G29 et plan initial ; aucun scénario déclaré réussi.

## Maintenance indépendante

[#1019](https://github.com/Znybnl/growth/issues/1019) documente le repli permissif des droits et les preuves/limites ; sa correction ou un contrôle équivalent démontré est nécessaire avant exposition CRM concernée, pas nécessairement avant une PR inactive. [#1020](https://github.com/Znybnl/growth/issues/1020) documente l'incompatibilité de statut nullable reproduite sur PGlite isolé ; ne bloque pas la création de fondations CRM inactives. Aucune implémentation autorisée.

## Prérequis véritables P1-01

D01/D14 et le plan de la première PR inactive ont été validés par le propriétaire. Avant toute exposition effective, démontrer la protection serveur/base, préciser le traitement de l'absence de membership et conserver les flags off par défaut. Les contrats Wallet et l'évaluation fournisseur concernent les lots ultérieurs et ne bloquent pas cette préparation. Vérifier le schéma effectivement déployé, les permissions et la sauvegarde restaurable avant toute migration de production, pas pour l'analyse locale.

## Chemin vers pilote

P1-01 inactif → P1-02 modèle sûr → P1-03 bridge dry-run et réconciliation → P1-04 Contacts, P1-05 capacités → P1-07/08 identité et registre → P1-09/10/11 carte web et caisse → P1-12/13 reporting et pilote ; compléter P1-06 selon les rôles nécessaires. Wallet et marketing suivent leurs propres gates ; import avant campagne réelle. Chaque PR reste petite, additive, réversible et soumise à validation.

## Arbitrages validés avant P1-01

1. **D01/D14** : réutiliser workspace et sites, ajouter un scope client distinct et isoler par défaut les responsables dont l'identité légale n'est pas établie. Conséquence : aucune mutualisation automatique ; mapping partagé seulement après validation du responsable. Alternative site seul : plus simple, mais partage multi-sites à refaire.
2. **P1-01 et #1019** : accepter une première PR désactivée sans exposition de données CRM, et exiger la correction #1019 ou un contrôle serveur/base équivalent démontré avant toute exposition. Conséquence : la maintenance reste indépendante sans reporter la sécurité.
3. **Première PR** : autoriser uniquement le contrat de scope, les flags et tests décrits ci-dessous ; les valeurs D02–D22 restent aux gates de leurs issues, recommandées dans D. D07/D08 doivent être tranchées avant le modèle/preuve CRM et aucune adresse historique n'est automatiquement éligible.

## Première PR proposée

Objectif : définir et tester la résolution de contexte workspace/site/scope et une API de contrôle de capacité, flags nouveaux désactivés par défaut. Périmètre : module serveur de contexte/capacités, tests unitaires/API sur données fictives et documentation ; pas de table client, import, backfill, route CRM exposée ni changement des droits des jeux. Examiner `merchant-access.ts`, `merchant-account-repository.ts`, `auth.ts` et les tests associés ; ne modifier ces fichiers que si le plan autorisé le nécessite. Éviter de propager le fallback owner aux nouveaux contrôles.

Critères : rejet sûr des contextes incomplets et memberships suspendus pour les nouvelles capacités ; deux workspaces et deux sites isolés ; flag absent/false refuse ; compte legacy existant et caisse préservés ; aucune écriture de données réelles ou appel fournisseur ; tests unitaires/API et SQL lorsque pertinent, lint/build web et non-régression auth, caisse et Stripe. Aucun SQL final dans cette première PR si le contrat reste indépendant du stockage ; une PR ultérieure additive porte les tables de scope et ACL avec rollback documenté. Complexité moyenne à élevée, à réestimer après conception. Retour arrière : désactiver les flags et revenir au code antérieur ; aucune donnée nouvelle à supprimer dans cette PR.

## Limites de preuve

Les recherches GitHub sont ciblées ; l'absence de doublon ne peut être garantie. Les migrations dans Git ne prouvent pas les catalogues ni l'historique effectivement appliqués. La reproduction PGlite #1020 est locale et synthétique. Aucun scénario G01–G29 n'a été exécuté dans cet audit ; aucune certification de production, de restauration ou de provider n'est revendiquée. Ces contrôles sont des prérequis de l'activation ou de la livraison concernée, pas de la préparation d'une PR désactivée.
