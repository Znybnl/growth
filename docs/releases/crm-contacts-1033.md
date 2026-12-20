# P1-02 — Contacts et points de contact (#1033)

## Décisions validées D07/D08

Le propriétaire valide D07 : aucune reprise historique automatique en audience commerciale ; classification des données et preuves par scope avant reprise. Il valide D08 : adresse exploitable, preuve de consentement pour le scope et preuve fiable de contrôle de l'adresse ; l'opposition prévaut et un booléen historique seul ne prouve pas le consentement. Pas d'exception client existant en V1. Une preuve fiable d'un système externe peut être admissible sans nouvelle vérification systématique par Okado. La qualification juridique des preuves et durées de conservation reste nécessaire avant utilisation marketing effective. Ne pas confondre déclaration, contrôle d'adresse et délivrabilité.

## Portée

Cette PR crée uniquement deux tables vides, sans ingestion, reprise, route, RPC, autorisation métier, consentement ou activation de flag. Le workspace et le scope du point de contact doivent correspondre à ceux du contact, et le scope à son workspace. RLS est active ; aucun accès PUBLIC, anon ou authenticated ; service_role dispose de CRUD et contourne RLS : tout futur accès doit appliquer les contrôles serveur et #1019 ou une protection équivalente. Aucun accès CRM n'est exposé par cette PR.

Seuls les points de type email sont modélisés. La valeur est conservée telle que fournie, sans prétendre vérifier la validité, la propriété, la délivrabilité ou le consentement. Aucun rapprochement ni dédoublonnage automatique : plusieurs contacts et scopes peuvent porter la même valeur. Les règles de normalisation et de résolution d'identité seront précisées avant tout flux d'ingestion ; ne pas utiliser ce modèle comme preuve d'éligibilité marketing. Aucune durée de conservation n'est déduite de ce schéma.

## Avant et après migration autorisée

Après validation distincte du propriétaire, vérifier le bon projet, la présence de la migration #1022 et de ses contraintes, l'historique des migrations, l'absence des deux nouvelles tables et une sauvegarde restaurable. Ne pas forcer ni rejouer si l'état diffère. Appliquer manuellement uniquement après autorisation. Exécuter `scripts/check-crm-contacts-1033.sql` en lecture seule : deux tables, RLS active, accès anon/authenticated et PUBLIC faux, service CRUD vrai, aucune politique ; clés étrangères et index présents ; les deux comptes à zéro après première application. Une différence impose de s'arrêter. Ne pas publier de données personnelles.

## Retour arrière

Privilégier les flags désactivés et le retour au code précédent, en conservant le schéma. `supabase/rollback/20261220170000_crm_contacts_1033.sql` refuse tout retrait si l'une des tables contient des données ; sans CASCADE il refuse aussi les dépendances. Sauvegarder et préparer un plan spécifique si des données existent. Aucun rollback de production sans autorisation.

## Tests et limites

Les tests PGlite exécutent les migrations et le contrôle réels avec des données synthétiques : FK inter-workspaces et inter-scopes, ACL, RLS, doublons sans fusion et rollback vide/non vide. PGlite ne prouve pas l'état de la production ni la concurrence entre sessions PostgreSQL ; cette dernière reste à vérifier avant activation CRM. La deuxième PR traitera séparément consentements et préférences, après qualification des règles applicables.
