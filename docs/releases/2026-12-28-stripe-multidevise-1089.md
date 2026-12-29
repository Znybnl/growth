# Livraison Stripe multidevise #1089

L’offre Pro fixe les prix à 20 EUR, 29 CAD et 20 CHF par mois hors taxes. Le tarif historique EUR reste actif et les deux tarifs sont éligibles aux commissions. Le Checkout confirme le marché côté serveur, vérifie le nouveau tarif et fixe la devise Stripe. Stripe Tax calcule selon l’adresse fournie et les immatriculations configurées.

## Configuration et ordre d’activation

1. Sur le projet Vercel **growth** qui sert `app.okado.app`, conserver le tarif historique dans `STRIPE_PRICE_ID_MONTHLY`, le nouveau dans `STRIPE_PRICE_ID_MONTHLY_MULTICURRENCY` et dans `STRIPE_AFFILIATE_ELIGIBLE_PRICES`. Le tarif historique est inclus automatiquement. Le nouveau Price ID live déclaré est `price_1Urm4BAKYfnFtdkRKlVqXgVh`. Le tarif Sandbox de recette est différent. Conserver Stripe Tax actif via `STRIPE_CHECKOUT_TAX_ENABLED=true`. La recette locale avec clé Stripe test utilise un backend synthétique sur loopback.
2. Vérifier en lecture dans Stripe live que le nouveau tarif est actif, mensuel, sur le même produit, avec EUR principal et options CAD/CHF à montant fixe, tous hors taxes. Conserver les immatriculations existantes. Aucune inscription canadienne ni suisse n’entre dans cette livraison.
3. Après validation propriétaire, appliquer `20261228120000_stripe_checkout_attempts_1089.sql` avec le [runbook Supabase](../MIGRATION_RELEASE_RUNBOOK.md). La réservation est privée et par espace de travail. Elle réutilise la même demande Stripe sous une clé d’idempotence. Une nouvelle demande incompatible attend l’expiration de la précédente. Les sessions expirent après 45 minutes, avec une minute de garde locale.
4. Construire et déployer **growth** avec `STRIPE_MULTICURRENCY_ENABLED=true`. Valider le Checkout et le portail. Activer ensuite la présentation sur **okado-index** qui sert `www.okado.app`, via `NEXT_PUBLIC_STRIPE_MULTICURRENCY_ENABLED=true` dans son build. Les variables de configuration ne changent pas les déploiements déjà construits.

## Recette

- Tester les trois pays et comparer le prix HT annoncé à la devise de Checkout. En France, contrôler le cas standard à 24 EUR TTC et l’essai. Pour Canada et Suisse, vérifier les résultats de taxe attendus selon les territoires réellement configurés.
- Revenir depuis une session ouverte et confirmer la réutilisation pour la même offre. Vérifier le refus d’une offre concurrente et d’une nouvelle souscription si Stripe possède déjà un abonnement au produit. Vérifier droits, échéance, portail et commissions sur l’ancien abonnement EUR comme sur le nouveau.
- Exécuter `npm run test:stripe-billing -w @okado/web-app`, le lint et les deux builds. Les tests navigateur `e2e/billing-offers.spec.ts` et `e2e/billing-market.spec.ts` couvrent Mon compte et Tarifs, avec captures à 1280 × 720 et en mobile. Le test Landing utilise un build avec la présentation multidevise activée.

## Retour arrière

Couper l’affichage public multidevise, puis remettre `STRIPE_MULTICURRENCY_ENABLED=false` sur le déploiement SaaS. L’offre historique EUR reprend pour les nouvelles sessions. Conserver les deux références d’affiliation, les webhooks et la migration additive. Une session déjà ouverte peut rester payable jusqu’à son expiration. Les abonnements déjà souscrits poursuivent leur cycle dans leur devise. Si une restauration du schéma devient nécessaire, traiter d’abord les sessions ouvertes et vérifier que tous les déploiements utilisant la réservation ont quitté le trafic.
