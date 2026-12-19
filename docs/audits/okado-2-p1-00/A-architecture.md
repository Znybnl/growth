# P1-00/A — Architecture et schéma

Référence : `822ddb44bb67ef2ba19d5a1eb42fd3c99130c246`, arbre Git ; production non vérifiée. Le commit ne modifie pas les migrations de `d4af443`. L'inventaire ci-dessous est centré sur les frontières utiles à Okado 2.0 ; il ne certifie pas l'état de tous les objets ni les migrations appliquées.

```mermaid
erDiagram
  merchant_workspaces ||--o{ merchants : sites
  merchant_workspaces ||--o{ merchant_workspace_memberships : membres
  merchant_users ||--o{ merchant_workspace_memberships : adhesions
  merchant_workspace_memberships ||--o{ merchant_membership_locations : autorisations
  merchants ||--o{ merchant_membership_locations : sites
  merchants ||--o{ campaigns : jeux
  campaigns ||--o{ campaign_actions : actions
  campaigns ||--o{ prizes : lots
  campaigns ||--o{ leads : contacts
  campaigns ||--o{ draw_sessions : sessions
  campaigns ||--o{ campaign_events : evenements
  prizes o|--o{ leads : gain
```

`20260611_init_full_project.sql` définit merchants, merchant_users, campaigns, actions, prizes, leads et événements ; les clés primaires sont text, les liens d'un jeu à son site et de ses contacts à son jeu sont explicites. Les stocks et probabilités ont des checks ; une action est unique par position dans son jeu. `20260719_multi_site_foundation.sql` ajoute les workspaces et memberships, l'unicité `(workspace_id, merchant_user_id)`, les rôles owner/admin/manager/cashier/analyst, les statuts active/suspended, la table de sites et ses index. Les trois tables activent RLS, refusent public/anon/authenticated et accordent service_role. Une association de site n'établit pas à elle seule une frontière légale entre responsables.

`20260619_public_draw_sessions.sql` crée draw_sessions. `20261211120000_pre_game_contacts_and_visits_981.sql` relie visite, capture et finalisation ; `20261216160000_pending_contact_without_outcome_981.sql` rend le statut des contacts provisoires nullable. `campaign_participations` est une **vue** security_invoker, pas une table physique ; `campaign_effective_redemptions` et les RPC de métriques sont des lectures distinctes des contacts. Les fonctions de capture et vues de métriques examinées sont réservées à service_role. Le verrouillage et les ACL applicatives restent essentiels car service_role contourne RLS.

Les tables privées concernent aussi archives, audits caisse, rate limits, identité joueur, notification de gains, rappels, Brevo, Stripe, affiliation et journaux. Les migrations peuvent remplacer des fonctions antérieures : les dernières définitions et grants doivent être vérifiés au moment de chaque changement. Ce document est limité aux objets pertinents pour les fondations ; il ne constitue pas un catalogue exhaustif des 89 migrations et de toutes les surcharges SQL.

## Inventaire pertinent pour P1-01 et P1-02

| Objet physique ou vue | Contrat observé dans les migrations de référence | Usage / restriction |
|---|---|---|
| `merchant_workspaces` | PK text, slug unique ; `20260719_multi_site_foundation.sql` | Tenant technique, pas preuve du responsable légal. |
| `merchants` | PK text ; FK workspace, workspace obligatoire ; code unique partiel dans workspace et index workspace/statut | Établissement, ne pas confondre avec workspace. |
| `merchant_users` | PK text, FK merchant, e-mail unique et index unique e-mail normalisé | Identité marchande reliée à Supabase Auth par résolution serveur. |
| `merchant_workspace_memberships` | FK workspace/user, unique workspace+user, rôles et statuts par check ; index user/statut | Adhésion, révocation à vérifier à chaque capacité. |
| `merchant_membership_locations` | PK membership+merchant, FK séparées, index merchant | La FK seule ne prouve pas l'égalité des workspaces ; invariant à garantir par contrôles transactionnels. |
| `campaigns`, `campaign_actions`, `prizes` | FK site/jeu ; action unique jeu+position ; checks stocks/probabilités | Sources canoniques des jeux et stocks. |
| `leads` | FK jeu et lot ; statut NULL depuis #981 ; index unique partiel jeu+visite | Contact et résultat potentiel, pas identité CRM globale. |
| `draw_sessions`, `campaign_events` | FK et traces de session/événements ; `campaign_participations` est une vue | Les participations ne sont pas un simple décompte de leads. |
| `archived_leads`, `archived_campaign_events`, `archived_cashier_redemption_audits` | Archives restreintes et index de purge ; statut archivé NOT NULL | Contradiction nullable reproduite, #1020. |
| `merchant_user_billing`, `stripe_billing_events`, `stripe_trial_operations` | Titulaire/date, registre événements, unicité partielle d'opération en attente | Facturation existante ; ne pas recréer ni changer les droits. |

Sur les trois tables multi-sites, la migration active RLS, révoque tous droits de public/anon/authenticated et donne tous droits à service_role. `capture_pre_game_contact`, `create_draw_session_with_visit`, `record_marketing_click_with_visit`, `get_campaign_metric_counts`, `get_merchant_metric_details`, `redeem_cashier_lead_prize` et `sync_stripe_merchant_billing` ont des restrictions explicites et sont destinées au service_role dans les migrations citées. Les vues `campaign_participations` et `campaign_effective_redemptions` utilisent security_invoker et sont réservées au service_role dans leurs migrations. `get_campaign_metric_counts` est remplacée par la migration `20261211130000_retroactive_visit_metrics_981.sql` : la définition la plus récente doit être utilisée. Le rôle service ne garantit pas le filtrage tenant : les routes et RPC doivent le faire explicitement.

Cette liste est l'inventaire de travail suffisant pour concevoir P1-01 ; elle ne certifie pas tous les objets historiques. Vérifier les versions réellement appliquées, ACL effectives, grants hérités et contraintes dans les catalogues PostgreSQL lors du préflight d'une migration autorisée ; les fichiers Git ne prouvent pas l'état distant.

## Écarts cible §12

Réutiliser workspace/site/membership, Auth, jeux et sources de métriques ; créer seulement après validation un scope client distinct, ses associations de sites historisées, clients, points de contact, consentements et liens aux faits. Les entités fidélité, Wallet et marketing sont de nouveaux lots, sans modification des identifiants historiques. Préférer FK composites sur scope/workspace ou contrôles transactionnels démontrés ; ne pas supposer qu'un identifiant global suffit à l'isolation. Il reste à comparer individuellement contraintes, index et grants à la version finale du modèle.
