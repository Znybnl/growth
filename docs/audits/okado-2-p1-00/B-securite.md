# P1-00/B — Sécurité, données et facturation

État : constats et matrice des routes pertinentes pour les fondations ; pas d'audit exhaustif de toutes les routes historiques. Référence `822ddb44` ; ni accès ni état de production vérifié.

| Capacité observée | owner | admin | manager | cashier | analyst |
|---|---|---|---|---|---|
| Recherche/retrait caisse : garde de rôle | oui | oui | oui | oui | non |
| Duplication multi-sites : garde de rôle | oui | oui | oui | non | non |
| Affiliation, garde de rôle | oui | oui | non | non | non |

Cette matrice décrit les gardes citées, pas toutes les capacités effectives ; les valeurs absentes de rôle peuvent passer le repli legacy. `auth.ts` vérifie l'utilisateur Supabase ; `merchant-account-repository.ts` filtre l'adhésion active mais retourne owner en cas d'erreur ou d'absence et retombe sur le site historique si liste vide ; `merchant-access.ts` autorise un rôle absent. Voir issue indépendante [#1019](https://github.com/Znybnl/growth/issues/1019). Bloquant avant ouverture effective CRM si la protection équivalente n'est pas prouvée, pas nécessairement avant PR P1-01 inactive.

## Matrice des routes et capacités pertinentes

| Route / capacité | Protection observée à la route | Limite et protection CRM requise |
|---|---|---|
| `/api/merchant/cashier/lookup`, `/redeem` | Session, rôle owner/admin/manager/cashier, site actif ; retrait avec clé d'idempotence | Revalider membre actif/site et droit à la prochaine mutation ; aucun accès nominatif CRM par le rôle caisse. |
| `/api/campaigns/[id]/duplicate-sites` | Session, rôle owner/admin/manager, destinations dans le contexte de sites | Le repli de contexte doit être distingué de l'autorisation prouvée. |
| `/api/merchant/leads`, `/leads/[id]/email` | Session et merchant actif transmis au stockage | Aucun contrôle de rôle CRM explicite observé dans ces routes ; ne pas réutiliser comme autorisation CRM. |
| `/api/merchant/leads/[id]/redeem`, `/reset` | Session et recherche du lead au site actif | Préserver le retrait existant ; contrôler capacité explicite pour nouvelles opérations. |
| `/api/campaigns/setup`, `/api/campaigns/[id]` | Session et site actif transmis à la logique de jeu | Contrôle d'un site ≠ permission nominative CRM. |
| `/api/campaigns/[id]/qr`, `/poster`, `/visual-supports`, `/email-settings` | Session et vérification de propriété du jeu par site actif | Conserver routes et PLV ; ne pas étendre le scope implicitement. |
| `/api/merchant/locations`, `/locations/[id]` | Session ; validation supplémentaire dans repository de membership | Tester owner/admin actifs, site archivé et membership suspendu. |
| `/api/account/details` | Session ; affiliation owner/admin avec fallback owner ; PIN limité aux sites du contexte | #1019 ; ne pas prendre un contexte incomplet pour une preuve. |
| `/api/merchant/gain-notifications`, `/reward-reminders` | Session et logique de préférence utilisateur / marchand | Flux transactionnels séparés des préférences marketing. |
| `/api/stripe/checkout-session`, `/portal-session` | Session, résolution du titulaire de facturation | Préserver Stripe et ses droits acquis, sans invitation facturable. |

Matrice cible CRM proposée : owner/admin habilités lisent, importent/exportent et administrent le scope ; manager lit les seules fiches et faits autorisés pour ses sites ; caisse reçoit une vue carte minimale, jamais export ou campagne ; analyste reçoit uniquement des agrégats ; aucun accès anonyme. Ce sont des recommandations à valider avec IAM-01 et les contraintes légales, non des droits déjà démontrés. Sur chaque requête : identité Auth vérifiée, membership actif, workspace et site explicitement autorisés, scope et finalité vérifiés côté serveur ; les RPC service_role et FK doivent refuser les croisements. En cas d'erreur ou suspension, refuser les nouvelles capacités ; pas de fallback owner. Ne pas modifier automatiquement les permissions historiques des jeux.

Le propriétaire maintient le comportement actuel du consentement pré-jeu ; cette décision ne vaut pas validation juridique ni règle future pour fidélité/marketing. Le code `campaign-experience.tsx`, `/api/public/contact`, `capture_pre_game_contact` et `campaign-repository.ts` impose actuellement l'opt-in si collecte pré-jeu active. Aucun correctif de ce parcours ne fait partie de P1-00. Les contacts historiques ne deviennent jamais automatiquement éligibles ; booléen, preuve de texte, contrôle d'adresse, opposition et délivrabilité sont distincts.

La reproduction PGlite isolée de `purge_personal_data` avec contact synthétique de plus de trois ans, statut NULL : erreur 23502 sur `archived_leads.status`, transaction annulée ; voir [#1020](https://github.com/Znybnl/growth/issues/1020). Ce n'est pas une constatation de production. `DATA_PROCESSING_REGISTER.md` signale la nécessité de traiter aussi archives, exports, sauvegardes et copies fournisseurs ; politique par finalité et preuves d'effacement restent à valider. Une suppression CRM exige une protection contre la recréation par backfill et restauration.

Stripe #1008 est fusionnée : titulaire `merchants.billing_user_id`, dates `merchant_user_billing`, état Stripe synchronisé et contrôles de `getStripeBillingTarget` / `sync_stripe_merchant_billing`. L'accès combine statut et essai applicatif (`billing.ts`). Ne pas créer de nouvel abonnement ou écraser les dates. État de production et contrat réel non vérifiés.

Risques : critique, frontière inter-tenant et permissions ; élevé, consentement/provenance et reconstitution après effacement ; élevé, intégrité des gains et concurrence ; modéré, panne d'archivage reproduite seulement localement ; modéré, divergence métriques ; élevé à l'activation marketing, suppression fournisseur globale et retries ambigus. Les statuts sont des évaluations de risque, pas des incidents constatés.
