# P1-02 — préparation consentements et préférences

Ébauche locale non livrable : aucune ingestion ni exposition. La preuve d'un consentement et celle du contrôle d'adresse sont distinctes ; une source externe fiable peut être admissible selon D08. L'opposition prévaut. La qualification juridique des preuves et des durées de conservation demeure requise avant utilisation marketing.

La projection conserve séparément la dernière action par date déclarée et l'existence d'une opposition, qui reste présente même après une nouvelle acceptation ; elle ne constitue jamais une autorisation d'envoi. Cette règle conservatrice n'établit pas de procédure de levée d'opposition. La fonction est réservée à service_role et sérialise par point de contact ; seuls les identifiants de preuve opaques y sont conservés. Une preuve référencée n'est pas considérée automatiquement comme juridiquement valable. Une procédure de suppression et de conservation adaptée reste à définir avant ingestion ; le refus de modification directe du registre n'annule pas les obligations de suppression.

Une adresse associée à un historique de consentement ne peut pas être remplacée sur le même point de contact. Une nouvelle adresse exige un nouveau point, sans transfert automatique de consentement. Les écritures de consentement et les modifications de point sont sérialisées par le verrou de la ligne concernée.

## Migration et contrôle

La migration est additive, crée une table et une vue vides ainsi qu'une fonction réservée au service, et ne reprend aucune donnée. Elle ne modifie aucun flag. Après validation du propriétaire et avant toute exécution : vérifier le projet, la migration contacts P1-02, l'absence des objets à créer et une sauvegarde restaurable ; une divergence interrompt la procédure. Exécuter `scripts/check-crm-consent-1033.sql` en lecture seule après application : RLS active, aucun accès anon/authenticated/PUBLIC, service_role en lecture seule sur le registre et exécution de la fonction, vue security_invoker et service en lecture, aucune politique permissive, contraintes et index présents, zéro événement après première application. Une erreur ou divergence impose l'arrêt. Aucun identifiant personnel ni contenu de preuve ne doit figurer dans les résultats.

## Retour arrière et limites

Privilégier les flags off et le retour du code ; conserver le schéma. Le rollback SQL refuse tout retrait si des événements existent et refuse les dépendances sans CASCADE. Sauvegarder et concevoir un plan spécifique si des données existent ; pas d'exécution en production sans accord. Les tests PGlite ne démontrent ni les droits de production ni les courses entre sessions PostgreSQL indépendantes : vérifier ces courses avant activation. La validation juridique et la procédure effective de suppression/conservation, les règles de normalisation, d'unicité et de déduplication restent des prérequis avant ingestion ou utilisation marketing selon leur portée ; les flags restent désactivés.
