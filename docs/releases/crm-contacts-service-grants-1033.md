# #1033 — Correctif des droits des tables Contacts

Le propriétaire a constaté que `service_role` disposait de `TRUNCATE`, `REFERENCES` et `TRIGGER` sur `public.crm_contacts` et `public.crm_contact_points`. La [migration corrective](../../supabase/migrations/20261229200000_crm_contacts_service_grants_1033.sql) retire ces six privilèges avec `RESTRICT`. Les droits `SELECT`, `INSERT`, `UPDATE` et `DELETE` restent inchangés. La migration historique #1033 reste inchangée.

1. Dans le projet vérifié, lancer le [contrôle en lecture seule](../../scripts/check-crm-contacts-service-grants-1033.sql). Les deux tables et les quatre droits CRUD doivent être présents. Si les deux résultats sont déjà conformes, le correctif de production est inutile. Si les droits attendus manquent, examiner l’écart avant intervention.
2. Après validation, exécuter uniquement la migration `20261229200000`. Ne rejouer ni #1033 ni #1043, et ne créer aucune entrée de migration artificielle.
3. Relancer le même contrôle. Les deux lignes doivent afficher `service_grants_conform = true`. Une valeur fausse peut signaler un droit hérité ou un droit `REFERENCES` accordé sur une colonne. La migration retire les grants de table visés ; elle ne révoque aucun rôle ni grant de colonne.

Le retrait est idempotent. Aucun rollback automatique ne rétablit ces privilèges excédentaires. Le Quality Gate vérifie le CRUD, le refus de `TRUNCATE` et l’isolation existante sous PGlite. La recette PostgreSQL reproduit les grants par défaut, applique le correctif deux fois puis compare les ACL avant et après. Les six grants visés sont la seule différence attendue.
