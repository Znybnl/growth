# P1-03 — Bridge historique CRM et procédure de restauration

Le bridge #1043 travaille sur un établissement et un scope explicite. Le projet Supabase, la base et les projets Vercel restent ceux d’Okado. La consultation historique de #1091 lit les sources à la demande. Elle ne dépend pas du bridge et ne nécessite aucune reprise.

## Quand matérialiser

Une fiche CRM persistante et son point de contact sont utiles lorsqu’une opération CRM approuvée exige un identifiant durable, par exemple pour tenir une correspondance réconciliable ou pour une intervention opérateur qui cible une fiche précise. La liste Contacts ordinaire exclut ces projections tant qu’elle ne dispose pas de vérification indépendante des effacements. En production, la consultation, la recherche, les exports historiques, les droits Fidélité, les lots, les retraits et les statistiques ne justifient aucune copie historique. Toute exposition ou utilisation aval d’une projection requiert un raccordement explicite au contrôle de visibilité.

Le parcours opérateur exige une habilitation propriétaire ou administrateur, l’établissement actif et le droit sur tous les sites rattachés au scope, y compris les rattachements historiques. Il vérifie l’association historisée à la microseconde. Un périmètre créé par #1092 peut servir aux nouveaux faits. Il ne rend pas les faits antérieurs admissibles rétroactivement. Le bridge tient à l’écart les preuves absentes, les collisions exactes ou de casse, les contacts CRM préexistants, les identités Fidélité et les restrictions. Les identités et les cartes Wallet ne sont jamais rattachées sur la seule adresse. Les noms, gains, retraits, dates et consentements d’origine ne sont pas écrits par le bridge.

## Opérations préparées

Depuis un hôte POSIX contrôlé, la commande opérateur utilise le rôle PostgreSQL de service et un contexte marchand dont l’identité a été vérifiée séparément. Elle relit les droits à chaque transaction. Le fichier d’entrée local est passé par chemin absolu et reste privé. Il contient `actorId`, `workspaceId`, `locationId`, `scopeId`, et `sourceId` pour une source individuelle. La qualification explicite ajoute `qualification` (`reviewed_real` ou `excluded`) et `evidenceRef` (référence opaque d’une preuve contrôlée). La qualification automatique déjà proposée par la branche repose sur une session de tirage réelle terminée et liée au même jeu. Une absence de provenance bloque la reprise.

| Commande | Effet |
| --- | --- |
| `npm run crm-history:operator -w @okado/web-app -- simulate /chemin/prive.json` | Examine une source et renvoie un état sans écriture métier. |
| `… -- qualify /chemin/prive.json` | Conserve la qualification approuvée. Un classement exclu ne peut pas être réouvert par cette commande. |
| `… -- materialize /chemin/prive.json` | Crée une fiche CRM, son point de contact et le lien dans une transaction. Une relance vérifie le lien existant. |
| `… -- audit /chemin/prive.json` | Compte les projections conformes, effacées ou incomplètes dans le scope. |
| `… -- erase-projection /chemin/prive.json` | Journalise puis efface la seule projection créée par le bridge. Une dépendance bloque la transaction. |
| `… -- reconcile-journal` | Réapplique les événements manquants d’un témoin vérifié, uniquement en procédure de restauration autorisée. |
| `… -- reconcile-projections /chemin/prive.json` | Retire les projections restaurées qui correspondent aux effacements prouvés. Les autres incohérences restent en attente. |

Aucun consentement, opposition ou contrôle d’adresse n’est déduit. #1086 peut continuer à enregistrer uniquement le choix explicite prévu par le jeu. Une opposition reste une préférence à appliquer dans son scope, distincte d’une restriction de compte, d’un archivage, d’une anonymisation ou d’un effacement. #1094 reste responsable de l’information et de la référence de preuve. Le bridge n’interprète aucune notice ni aucun consentement antérieur.

## Point de décision avant toute utilisation réelle

La décision d’infrastructure et la procédure de suspension par segment sont consignées dans le [contrat #1098–1100](crm-source-erasure-recovery-1098-1100.md). L’adaptateur POSIX reste disponible pour la recette. Ce contrat ne qualifie aucun hébergement ni stockage en production.

La migration ne crée ni hébergement ni stockage. La procédure nécessite un témoin géré indépendamment des sauvegardes PostgreSQL, protégé contre l’effacement, le retour arrière et la restauration simultanée. Une option compatible avec le projet existant est un répertoire retenu sur un hôte d’exploitation POSIX déjà approuvé, avec contrôle d’accès, portée et rétention indépendantes. L’adaptateur utilise un ajout atomique par révision, un contrôle d’intégrité et une synchronisation disque. Une instance locale ou un fichier exporté ponctuellement ne démontre ni l’indépendance ni la capacité à retrouver la révision la plus récente après incident. Un système de fichiers éphémère Vercel ne convient pas à cette procédure.

Les variables privées de l’opérateur sont `P103_DATABASE_URL`, `P103_WITNESS_DIRECTORY`, `P103_TOKEN_KEY_HEX`, `P103_INTEGRITY_KEY_HEX` et `P103_RECOVERY_READY`. Les deux clés distinctes restent hors sauvegarde restaurée. L’identifiant de la clé de jetons est vérifié contre le témoin. Une rotation ou une perte exige une décision et un plan validé. `bootstrap-witness` n’est admissible que lors de la mise en service initiale, après vérification indépendante d’une base et d’un journal vierges. Il ne doit jamais recréer un témoin perdu ou servir à acquitter une restauration.

### Restauration ou interruption

1. Suspendre les commandes opérateur et toute lecture historique qui dépend de la preuve d’effacement. Conserver les flags désactivés.
2. Confirmer l’identité de la base restaurée et obtenir le témoin indépendamment du périmètre restauré. Si la dernière révision durable ne peut être démontrée, maintenir la suspension.
3. Vérifier la révision, le préfixe et l’intégrité du journal. Appliquer la réconciliation du journal autorisée, puis contrôler les projections par scope. Le témoin reçoit l’événement avant la validation PostgreSQL. Une interruption peut le laisser en avance et empêcher toute reprise ordinaire jusqu’au rapprochement.
4. Supprimer les seules projections couvertes par le journal après autorisation. Recontrôler les rapports. Une incohérence structurelle ou une couverture incomplète bloque l’exposition et doit être résolue.
5. Contrôler séparément la couverture des données sources. `erase-projection` efface la copie CRM et bloque sa recréation à partir de la source. Il ne constitue pas l’effacement du lead, de ses archives, d’une identité Fidélité ou des autres systèmes. La purge, les suppressions de campagnes et les éventuelles demandes antérieures restent des chemins distincts. Leur historique exhaustif et leur intégration à un témoin indépendant restent à établir avant d’affirmer qu’un lead restauré peut être exposé. Les fonctions de jeu et leurs règles de conservation restent inchangées.

## Contrat à reprendre dans #1091

- Autoriser chaque établissement avant de lire les données personnelles. Filtrer les sources actives dans les CTE d’origine. Appliquer les mêmes contrôles à la liste, au détail et à l’export avant regroupement, calcul des totaux et pagination.
- La branche CRM du SQL de #1091 lit `crm_contacts` directement. Exclure les projections référencées dans `crm_history_links_1038` ou les soumettre à un contrôle de preuve et de visibilité dédié. Garder la compatibilité avec l’absence de la table tant que #1043 n’est pas appliquée.
- La branche jeu lit `leads` directement. Pour écarter un identifiant source déjà journalisé, utiliser le jeton source dérivé avec le workspace et le scope de chaque événement authentifié. Cette comparaison ne requiert ni e-mail valide ni scope actuel sur la source lue. Un jeton d’adresse ne vaut que pour son scope démontré. À défaut de preuve de couverture d’un segment après restauration, suspendre ce segment et signaler explicitement l’indisponibilité. Ne pas publier des totaux partiels comme s’ils étaient complets.
- Exécuter le filtrage en base, avec un instantané cohérent des autorisations, des données et de la révision validée hors base. Aucun jeton, secret ou identifiant journalisé ne doit parvenir au navigateur. Les restrictions et oppositions sont des états distincts et ne peuvent pas ressusciter une donnée réellement effacée. Les lectures anciennes, archives et exports ne sont jamais des entrées du bridge.

## Vérification et SQL Editor

La migration `20261229170000_crm_history_bridge_1038.sql` est additive. Les versions antérieures `20261220210000`, `20261220220000` et `20261220230000` sont celles proposées par #1043, après le journal de #1042. La nouvelle version suit Contacts #1045 et la restriction Fidélité #1066, ainsi que les versions identifiées sur #1086 et #1091.

Après accord explicite et vérification du projet, contrôler l’historique des versions avec l’opérateur Supabase. Vérifier `scripts/precheck-crm-erasure-journal-1038.sql` pour les décisions relatives au journal existant, puis vérifier les objets réels et appliquer uniquement les migrations de #1043 encore absentes, dans l’ordre. Le précontrôle `scripts/precheck-crm-history-bridge-1038.sql` doit être entièrement vrai juste avant la nouvelle migration. Après exécution autorisée, contrôler `scripts/check-crm-history-bridge-1038.sql`. Les deux scripts renvoient uniquement des booléens. Le rollback de la nouvelle migration restaure la RPC Contacts précédente et refuse le retrait si des correspondances sont présentes. Le journal de #1042 reste conservé. Pour un schéma utilisé, suspendre le traitement et garder les données et le journal jusqu’à définition d’un retour arrière spécifique.

La recette `test:crm-history-bridge-postgres` lance plusieurs connexions indépendantes, restaure une sauvegarde synthétique dans une autre base locale, et constate que la base restaurée reste bloquée tant que son journal diffère du témoin de test. Le test d’adaptateur POSIX vérifie la persistance du témoin, le refus d’une révision concurrente et d’un fichier manquant. Ces recettes ne démontrent pas la couverture des suppressions historiques ni la durabilité d’un hôte de production.
