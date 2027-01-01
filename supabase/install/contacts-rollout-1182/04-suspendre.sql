-- Généré par scripts/build-contacts-rollout-install-sql.mjs. Copier le fichier entier.
update crm_source_recovery.contacts_rollout_control_1182 set mode='off' where singleton returning mode;
