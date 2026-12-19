# P1-00/C — Produit et services

Référence `822ddb44`. Cette analyse identifie les principaux points d'intégration ; une recette visuelle complète et l'inventaire intégral des composants restent à faire aux issues correspondantes.

| Lot | Existant | À prévoir, dépendances et risque |
|---|---|---|
| F0 | Workspaces, sites, Auth, service_role, tests SQL | Scope légal, contrôles et flags séparés off ; risque legacy #1019. |
| F1 | Leads, consentements, Résultats/CSV, métriques privées | Clients et points de contact scoped, preuves, bridge et dédup conservatrice, import/export et effacement ; préserver unités et faits de jeu. |
| F2 | Wizard, QR, PLV et caisse | Programme versionné, registre atomique, récompenses distinctes ; concurrence et droits acquis. |
| F3 | Parcours publics et preview | Accès carte vérifié, QR, progression et préférences ; jamais de gain de jeu dans API client phase 1. |
| F4 | Pas de service Wallet établi par cet audit | Spike P1-14, comptes/contrats, certificats, révocation, mises à jour et tests appareils ; fallback web. |
| F5 | Resend transactionnel, outboxes et reprise Brevo B2B | Spike P1-17 : comparer Resend direct/Broadcasts, Brevo et SES ; preuve de désinscription scope A/B, séparation suppression technique et gains, BAT et état incertain. Aucun fournisseur choisi. |
| F6 | Memberships, rôles, sites | Capacités serveur, invitations et suspension effective ; ne pas déclencher nouvel essai. |
| F7 | Shell Accueil/Mes jeux/Résultats/Caisse/Mon compte ; QR/affiches | Étendre sans casser routes, menu mobile, états flag/rôle/scope ; démo sans faits réels et métriques cohérentes. |

Sources : `merchant-shell.tsx`, `merchant-dashboard-content.tsx`, `data-results-view.tsx`, `cashier-screen.tsx`, `account-settings-form.tsx`, `poster-editor.tsx`, `campaign-qr-download.tsx`, `campaign-experience.tsx`. Vérifier les rendus et autorisations à chaque lot.

`apps/web-app/vercel.json` déclare crons maintenance, reprise Brevo, notifications/rappels et Stripe. Le registre Brevo documente retries bornés, états incertains et supervision ; les patterns sont réutilisables, pas les flux B2B pour les contacts des commerçants. Supabase/Auth/Storage, Stripe, Resend, Brevo, Vercel et analytics sont documentés dans `docs/ARCHITECTURE.md`. PostHog : seul projet Okado 212872 EU ; aucun accès vérifié ici.
