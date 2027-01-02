# Indicateurs Contacts standard dans R10 (#1188)

Le RPC serveur `contacts_home_standard_indicators_r10` utilise le site actif de la session et contrôle l’habilitation en base. Le serveur transmet `p_crm_verified` après validation de l’identité marchande explicite. Le résultat porte sur les Jeux ou sur les Jeux et les ajouts manuels selon les rattachements et les droits en vigueur. Fidélité garde son propre circuit. Aucune donnée individuelle ne figure dans la réponse.

Le stock correspond aux groupes actuellement accessibles. Les 30 journées civiles terminées utilisent la première collecte admissible de chaque groupe, calculée avant de limiter la période. Les groupes déjà présents avant la période restent dans le stock. Les jours antérieurs à la borne connue restent à `null`. La preuve prend en compte l’ouverture et le rattachement de l’établissement, les réaffectations de campagnes, le début du rattachement CRM applicable et les dates de collecte antérieures incertaines. Une journée couverte sans nouveau groupe vaut zéro. Une création de campagne sans réaffectation ne déplace pas la borne du site. La série décrit les contacts encore accessibles, ce qui exclut les faits effacés ou purgés.

Le RPC conserve les protections de Contacts standard et refuse les données en dehors du mode courant prévu par #1184. La suspension opérateur avant restauration et les vérifications avant réouverture restent obligatoires.

## Ordre et retour

1. Exécuter le [précontrôle SQL](../../supabase/checks/20270102140000_contacts_home_standard_r10_pre.sql) et vérifier les trois résultats. La migration exige la définition du lecteur #1184 attendue.
2. Après autorisation, appliquer la [migration](../../supabase/migrations/20270102140000_contacts_home_standard_r10.sql) en une transaction avant le déploiement de l’adaptateur R10. Le [postcontrôle SQL](../../supabase/checks/20270102140000_contacts_home_standard_r10_post.sql) vérifie les définitions et les privilèges. Vérifier aussi l’égalité avec une liste Contacts de référence et le refus interétablissement.
3. En cas de retour, désactiver l’appel R10 avant le [retour SQL](../../supabase/rollback/20270102140000_contacts_home_standard_r10.sql). Le script restaure le lecteur précédent et s’arrête si sa définition a changé entre-temps.

Le lot #1187 réécrit aussi le lecteur privé. Pour livrer les deux migrations sur la même base, réconcilier d’abord cette définition en conservant les garanties CSV et les fonctions de filtrage communes. Le garde d’installation empêche d’écraser un lecteur déjà modifié par #1187.
