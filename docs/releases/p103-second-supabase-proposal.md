# P1-03 — proposition : second projet Supabase

## Recommandation unique

Utiliser un second projet Supabase dédié comme journal append-only et borne authentifiée, avec base, sauvegardes, identifiants et droits indépendants de ceux du projet principal. Il ne contient que des jetons opaques cloisonnés par workspace et scope, aucune adresse ni identifiant de lead en clair. Les deux clés distinctes (dérivation des jetons et authentification du journal) restent dans le gestionnaire de secrets serveur existant, avec sauvegarde sécurisée indépendante et procédure de rotation ; ne jamais les insérer dans une migration, un navigateur, une PR ou un log.

Le second projet doit rester disponible pour toute suppression et toute reprise. Accès exclusivement serveur : rôle dédié au journal, fonction dans un schéma privé et droits minimaux, aucune exposition anonyme ni authenticated, secrets et rôles distincts du projet principal. Les jetons restent des données pseudonymisées : rétention, accès et effacement font l'objet d'une validation juridique et contractuelle. Une restauration d'un des deux projets ne doit pas restaurer l'autre au même instant par accident ; protéger les deux projets contre suppression et restauration simultanées, et tester les modes de panne communs.

## Atomicité et restauration

Le second projet détient le journal et sa borne dans **une seule transaction PostgreSQL** : une fonction privée verrouille la borne, vérifie la révision attendue, ajoute l'événement et la borne HMAC correspondante, puis commit. Identifiant de commande stable ; une nouvelle tentative avec même commande et contenu retourne le même résultat, un contenu divergent est refusé. Les erreurs, délais et réponses ambiguës déclenchent une relecture vérifiée ; aucune suppression n'est confirmée sur une réponse incertaine.

Les deux projets n'ont pas de transaction distribuée atomique. Ordre recommandé : commit durable dans le second projet, écriture idempotente dans le journal du principal, puis suppression conditionnelle transactionnelle après revalidation du scope et de la version de la cible. Tant que les révisions ou les HMAC divergent, le bridge et l'exposition restent bloqués. Après interruption ou restauration de l'ancien principal, authentifier le journal et la borne du second projet, vérifier que le journal principal en est un préfixe et réappliquer les événements manquants avant tout accès CRM ou reprise. Une divergence, une clé perdue, un second projet indisponible ou une restauration simultanée sans témoin plus récent ferment la barrière ; ne jamais réinitialiser automatiquement la borne.

Le contrat générique de #1042 traite actuellement la réplique et la borne comme deux écritures séparées. Il ne faut pas le raccorder tel quel au second projet : l'adaptateur et l'orchestration doivent être adaptés afin que l'append et l'avancement de la borne soient une unique transaction distante, puis testés avec des pannes à chaque frontière. Les prototypes de cette branche sont non raccordés et n'autorisent aucune écriture de production.

La lecture utilise uniquement les leads actifs du principal ; archives, exports et sauvegardes ne sont pas des sources. Un effacement doit être enregistré avant toute suppression ; retrait du consentement, opposition marketing et archivage ne sont pas des effacements. L'absence d'opposition n'est pas un consentement. Les suppressions ou oppositions antérieures inconnues restent une limite historique documentée.

## Coût et limites à confirmer

[Supabase facture le compute par projet](https://supabase.com/docs/guides/platform/manage-your-usage/compute) ; un Micro supplémentaire coûte environ 10 USD/mois avant taxes et dépassements, avec 10 USD de crédits compute par organisation payante, souvent déjà absorbés par le premier projet. Le coût marginal exact dépend du plan, des autres projets, crédits et quotas réellement disponibles. [La grille officielle](https://supabase.com/pricing) indique un plan Pro à partir de 25 USD/mois et des projets supplémentaires à partir de 10 USD/mois. Aucun projet ni service n'est créé ici.

Le plan gratuit autorise au plus deux projets gratuits selon le quota applicable aux propriétaires/administrateurs, mais les projets peu actifs peuvent être mis en pause et les sauvegardes automatiques Pro ne sont pas promises ; ne pas le considérer comme garantie de disponibilité d'un registre de sécurité. [Facturation](https://supabase.com/docs/guides/platform/billing-on-supabase), [mise en pause](https://supabase.com/kb/faqs/platform/free-project-pausing), [sauvegardes](https://supabase.com/docs/guides/platform/backups).

## Prérequis avant toute activation

Vérifier le plan et le devis effectifs, région et contrat, sauvegardes, accès et capacité d'isolation des projets. Implémenter la transaction privée et les adaptateurs, l'effacement conditionnel et le raccordement des leads actifs ; tester deux vraies bases isolées, courses, interruptions à chaque frontière, redémarrage, retry ambigu, restauration du principal et du second, perte de clé, refus et détection de données de test. L'absence de registre historique exhaustif n'est pas requalifiée en preuve de consentement. Aucune souscription, création de projet, configuration, migration ou reprise réelle sans autorisation du propriétaire.

## État de cette branche et restauration simultanée

Le témoin secondaire et l'ordre journal avant effacement sont des composants préparatoires : les callbacks de lecture et suppression ne sont pas branchés aux parcours de production et le verrou de remise en service n'est pas encore implémenté. Les tests PGlite ne démontrent pas les courses entre deux serveurs PostgreSQL. Aucun de ces éléments ne permet une reprise réelle.

Pour une restauration des deux projets, désactiver les fonctions CRM et interdire la reprise avant toute restauration. La remise en service exige la comparaison du journal restauré avec une preuve authentifiée de sa dernière borne, conservée hors des deux domaines de restauration. En l'absence de preuve indépendante, si elle est plus récente que le journal, si sa fraîcheur ne peut être démontrée ou si sa vérification échoue, maintenir le blocage et ne jamais réinitialiser automatiquement la borne. La conservation durable et la vérification effective de cette preuve externe restent à réaliser et éprouver ; une simple variable d'environnement modifiable ne prouve pas la fraîcheur du journal.
