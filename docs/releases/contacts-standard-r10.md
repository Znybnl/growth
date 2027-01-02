# Indicateurs Contacts standard dans R10 (#1188)

Le RPC serveur `contacts_home_standard_indicators_r10` utilise le site actif de la session et contrôle l’habilitation en base. Le serveur transmet `p_crm_verified` après validation de l’identité marchande explicite. Le résultat porte sur les Jeux ou sur les Jeux et les ajouts manuels selon les rattachements et les droits en vigueur. Fidélité garde son propre circuit. Aucune donnée individuelle ne figure dans la réponse.

Le stock correspond aux groupes actuellement accessibles. Les 30 journées civiles terminées utilisent la première collecte admissible de chaque groupe, calculée avant de limiter la période. Les groupes déjà présents avant la période restent dans le stock. Les jours antérieurs à la borne connue restent à `null`. La preuve prend en compte l’ouverture et le rattachement de l’établissement, les réaffectations de campagnes, le début du rattachement CRM applicable et les dates de collecte antérieures incertaines. Une journée couverte sans nouveau groupe vaut zéro. Une création de campagne sans réaffectation ne déplace pas la borne du site. La série décrit les contacts encore accessibles, ce qui exclut les faits effacés ou purgés.

Le RPC conserve les protections de Contacts standard et refuse les données en dehors du mode courant prévu par #1184. La suspension opérateur avant restauration et les vérifications avant réouverture restent obligatoires.

## Ordre et retour

1. Vérifier la présence de #1184 et l’état du lecteur privé. Le SQL `20270102140000_contacts_home_standard_r10.sql` ne s’installe que sur la définition #1184 attendue.
2. Appliquer la migration avant le déploiement de l’adaptateur R10. Vérifier l’appel avec le rôle serveur, le refus interétablissement, les droits SQL et l’absence de changement sur une liste Contacts de référence.
3. En cas de retour, retirer l’appel R10 avant le SQL homonyme dans `supabase/rollback/`. Le script restaure le lecteur précédent et s’arrête si sa définition a changé entre-temps.

Le lot #1187 réécrit aussi le lecteur privé. Pour livrer les deux migrations sur la même base, réconcilier d’abord cette définition en conservant les garanties CSV et les fonctions de filtrage communes. Le garde d’installation empêche d’écraser un lecteur déjà modifié par #1187.
