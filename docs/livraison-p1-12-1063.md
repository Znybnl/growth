# Livraison P1-12 — issue #1063

Cette procédure est préparatoire. Aucune application, activation ou modification de production sans autorisation explicite. P1-11 doit être fusionné puis ses migrations nécessaires appliquées et vérifiées avant P1-12 ; l'intégration finale doit être retestée sur le modèle effectivement livré. Garder les flags fidélité et statistiques désactivés pendant les opérations. Utiliser uniquement une connexion PostgreSQL et un opérateur autorisés ; une clé API ne remplace pas une connexion PostgreSQL.

## Préparation

1. Vérifier la cible, la sauvegarde et le plan de retour arrière selon les procédures existantes ; confirmer qu'aucune migration ne porte déjà les versions ci-dessous dans `main` ou les branches actives. Les migrations sont gérées manuellement : ne pas créer de table d'historique artificielle.
2. Vérifier que les fondations P1-08 à P1-11 sont présentes, en particulier la table et les contraintes de validation de P1-11. Exécuter les contrôles de P1-11 selon `docs/livraison-p1-11-1062.md` sans réappliquer ses migrations. Contrôler que les quatre migrations P1-12 et leurs scripts proviennent du commit approuvé.
3. Les scripts de précontrôle et de postcontrôle ci-dessous doivent tous renvoyer uniquement des booléens vrais. Un échec arrête la procédure. Chaque migration inclut sa transaction ; n'exécuter aucune étape ultérieure si elle échoue. Vérifier l'unicité des versions à nouveau après intégration de P1-11.

## Ordre unique

1. `scripts/precheck-loyalty-statistics-1063.sql`, puis `supabase/migrations/20261224140000_loyalty_statistics_1063.sql`, puis `scripts/check-loyalty-statistics-1063.sql`.
2. `scripts/precheck-loyalty-statistics-cycles-1063.sql`, puis `supabase/migrations/20261224150000_loyalty_statistics_cycles_1063.sql`, puis `scripts/check-loyalty-statistics-cycles-1063.sql`.
3. `scripts/precheck-loyalty-dashboard-1063.sql`, puis `supabase/migrations/20261224160000_loyalty_dashboard_1063.sql`, puis `scripts/check-loyalty-dashboard-1063.sql`.
4. `scripts/precheck-loyalty-redemption-statistics-1063.sql`, puis `supabase/migrations/20261224170000_loyalty_redemption_statistics_1063.sql`, puis `scripts/check-loyalty-redemption-statistics-1063.sql`.

Contrôler les grants restrictifs et l'isolation sur un environnement synthétique avant toute activation séparément autorisée. Les nouvelles fonctions ne rendent que des agrégats ; `service_role` n'obtient aucun accès supplémentaire direct aux colonnes de traçabilité P1-11.

## Retour arrière

Garder les flags désactivés et conserver les faits de fidélité. Pour revenir avant P1-12, exécuter dans l'ordre inverse uniquement les rollbacks des migrations effectivement appliquées :

1. `supabase/rollback/20261224170000_loyalty_redemption_statistics_1063.sql` ;
2. `supabase/rollback/20261224160000_loyalty_dashboard_1063.sql` ;
3. `supabase/rollback/20261224150000_loyalty_statistics_cycles_1063.sql` ;
4. `supabase/rollback/20261224140000_loyalty_statistics_1063.sql`.

Vérifier après chaque étape le précontrôle correspondant et les grants du niveau précédent. Ces rollbacks retirent les fonctions et index P1-12 ; ils ne suppriment aucun fait ni aucune migration P1-11. Le retour arrière de P1-11 suit sa propre procédure protégée et ne fait pas partie de cette opération.
