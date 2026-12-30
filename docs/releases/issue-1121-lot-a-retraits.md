# Lot A — Retraits et contrôle de l’achat

Suivi de la [PR #1124](https://github.com/Znybnl/growth/pull/1124) et de l’[issue #1121](https://github.com/Znybnl/growth/issues/1121).

## Migration de production

- Version `20261230110000` exécutée manuellement par le propriétaire dans le SQL Editor Supabase sur le projet `aeespnvqrfgzuuhchnnp`. Le propriétaire confirme que les sept contrôles SQL post-migration sont conformes.
- Le fichier SQL correspond au candidat `e39438f079940a658b5cdaf1539e9cb9055acb6c`. La migration ajoute la RPC de retrait et de réinitialisation. Son exécution ne modifie aucune donnée métier et reste compatible avec l’application en service.
- Les migrations Supabase de ce projet sont historiquement appliquées manuellement dans le SQL Editor. Pour cette version, la confirmation du propriétaire et les contrôles du runbook font foi dans le présent suivi. La version est appliquée et validée.
- Le SQL a été exécuté manuellement et ne doit pas être rejoué. La création ou la mise à jour d’une table d’historique Supabase ne fait pas partie de cette livraison. L’heure UTC d’application et la référence de sauvegarde restent à renseigner dans ce suivi.

## Livraison et retour arrière

Le code applicatif reste en attente de validation de la PR. Le compte rendu de la PR consigne les résultats de `check:supabase`, du smoke sécurité et du Quality Gate. En cas de retour arrière après livraison du code, rétablir d’abord une version applicative qui n’appelle plus la RPC. Le [script de rollback](../../supabase/rollback/20261230110000_merchant_prize_mutation_1121.sql) retire la fonction ajoutée. Les retraits métier effectués depuis la migration sont conservés.
