# Livraison manuelle P1-11 — issue 1062

Cette procédure prépare une livraison inactive. Elle ne constitue pas une autorisation de migration, de merge, de déploiement ou d'activation. Confirmer la cible et les autorisations avant toute opération ; maintenir `OKADO_LOYALTY_ENABLED` et `OKADO_LOYALTY_CHECKOUT_ENABLED` désactivés jusqu'à validation distincte. Ne pas rejouer les migrations existantes ni créer artificiellement `supabase_migrations.schema_migrations`.

## Ordre SQL

Dans Supabase SQL Editor, après autorisation explicite, contrôler les objets réellement présents et l'unicité des versions par rapport à `main` et aux branches actives. Les scripts de contrôle sont en lecture seule : chaque résultat booléen doit être vrai. En cas d'objet déjà présent ou d'écart, arrêter et analyser ; ne pas supposer que la migration est absente d'après un historique.

1. Exécuter `scripts/precheck-loyalty-checkout-1062.sql`. Appliquer uniquement `supabase/migrations/20261224110000_loyalty_checkout_stamp_1062.sql`, puis exécuter `scripts/check-loyalty-checkout-1062.sql`.
2. Exécuter `scripts/precheck-loyalty-reward-redemption-1062.sql`. Appliquer uniquement `supabase/migrations/20261224120000_loyalty_reward_redemption_1062.sql`, puis exécuter `scripts/check-loyalty-reward-redemption-1062.sql`.
3. Exécuter `scripts/precheck-loyalty-checkout-api-1062.sql`. Appliquer `supabase/migrations/20261224100000_loyalty_presentation_1062.sql`, puis `supabase/migrations/20261224130000_loyalty_checkout_api_1062.sql`. Exécuter `scripts/check-loyalty-checkout-api-1062.sql`.

Cet ordre manuel place volontairement la présentation `100000` après les migrations P1-11A : le précontrôle de l'API exige l'absence de présentation et la présence de la mutation de récompense. Les postcontrôles sont à exécuter immédiatement après leur étape : le dernier retire délibérément au rôle service les droits directs sur les mutations P1-11A. Vérifier les grants directs et effectifs avec les scripts fournis. Aucune migration P1-11 ne modifie les gains, stocks ou retraits de jeux.

## Retour arrière

Désactiver les flags et les routes avant tout retour arrière. En l'absence de données, l'ordre inverse est `scripts/rollback-loyalty-checkout-api-1062.sql`, puis `scripts/rollback-loyalty-reward-redemption-1062.sql`, puis `scripts/rollback-loyalty-checkout-1062.sql`. Chaque script verrouille sa table et refuse de détruire les traces ou présentations existantes. Si un contrôle refuse, conserver les données et préparer une migration corrective ; ne pas vider les tables pour forcer le retour arrière. Les premiers rollbacks restaurent des droits internes historiques : ne pas exposer les fonctions correspondantes depuis une route.

## Recette et activation

Avant activation commerciale, effectuer la recette avec Supabase Auth et les services réellement configurés : rôle nominatif, accès au site, QR et rotation, révocation, expiration, tampon et récompense, répétition réseau, caisse et retraits de jeux, et lecture de la carte. Vérifier HTTPS et l'autorisation de caméra sur les appareils visés ; un lecteur USB peut également saisir le jeton dans le champ protégé. Une réponse perdue doit être reprise avec la même clé ; l'interface bloque les autres opérations tant que le résultat est incertain. Une fois la carte expirée ou l'interface quittée, vérifier la progression avec le client avant toute nouvelle action. Sans connexion à une caisse externe, deux achats distincts ne peuvent pas être rapprochés automatiquement. Les modalités contractuelles applicables aux récompenses acquises après expiration restent à préciser avant activation commerciale.

Les tests locaux de référence sont les scripts PostgreSQL P1-11 dans `apps/web-app/scripts/`, les suites P1-07 à P1-10, les tests de routes et `npm run test:visual-1280 -w @okado/web-app -- e2e/loyalty-checkout-1062.spec.ts e2e/loyalty-camera-1062.spec.ts`. Les captures synthétiques des états scan, carte reconnue, erreurs, tampon et récompense utilisée sont générées dans `apps/web-app/test-results/` et doivent être inspectées, sans approbation automatique de référence.
