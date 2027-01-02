# E-mails marketing et CSV Contacts

Le statut courant et les choix passés ont des usages différents. Le marchand filtre les groupes accessibles avec les mêmes trois états que dans la liste et la fiche. Une opposition applicable prime. Un retrait ou un refus explicite actif sur un point accessible donne « Refusés ». La case facultative laissée vide pendant un jeu ou une inscription ne crée aucun retrait. La fiche montre la date et l’origine quand elles sont accessibles.

La recherche d’un choix se fait après autorisation de la source, du site et de l’adresse. Le registre CRM est la source des actes. Le parcours Fidélité qui confirme l’adresse et atteste l’acte fournit les accords utilisables aujourd’hui. Les anciens booléens Okado 1.0 et les choix Jeux versionnés restent dans l’historique. La collecte par un jeu ne vérifie pas la possession de l’adresse et la qualification d’une participation ne valide pas un accord marketing. Aucun accord ni refus n’est transféré à une autre identité. Le regroupement concerne la présentation et l’adresse du fichier.

## CSV

Un propriétaire ou administrateur autorisé à exporter peut télécharger les groupes de sa sélection appliquée. Les noms, e-mails, téléphones disponibles, sources, dates, participations, gains et choix marketing sont issus de la même lecture. Le filtre « Acceptés » utilise le même calcul qu’à l’écran. Un poste réglé pour Excel en français peut ouvrir le fichier UTF-8 avec BOM, séparateur point-virgule et fin de ligne CRLF. Les cellules interprétables comme formules sont neutralisées.

Le bouton transmet par POST un jeton de sélection expirant lié à l’établissement, à la session et au rôle. Les droits et les sources sont relus avant le téléchargement. La requête SQL renvoie l’ensemble des groupes de la sélection dans un seul instantané, même si plusieurs pages sont affichées. Le flux CSV est construit après contrôle du total. Une lecture indisponible ou incomplète renvoie une erreur avant tout téléchargement. Les journaux, URL et en-têtes ne contiennent ni la recherche ni les coordonnées.

Contacts standard et son CSV utilisent Jeux et CRM autorisé, sans contrôle d’abonnement Fidélité. Le pilote conserve son propre contrôle des droits Fidélité pour les cartes affichées. Ses exports unifiés s’appuient sur les mêmes droits lorsqu’un CSV complet peut être servi. Les exports Résultats gardent leur fonctionnement actuel.

## Installation et suspension

1. Livrer #1186 et sa migration dédiée. Le présent lot réutilise ses clés de regroupement et ne dépend pas de R10.
2. Après approbation, appliquer [la migration de lecture](../../supabase/migrations/20270102130000_contacts_email_marketing_and_csv.sql), puis livrer le candidat avec `OKADO_CONTACTS_CSV_EXPORT_ENABLED` absent ou `false`. Les fonctions sont remplacées sans reprise historique ou écriture dans les registres.
3. Vérifier la liste, la fiche et le filtre avec le marchand de recette. Après accord distinct, mettre `OKADO_CONTACTS_CSV_EXPORT_ENABLED=true` et vérifier un export propriétaire et le refus pour un manager et un autre site. En cas d’incident, couper ce réglage puis redéployer. [Retour SQL](../../supabase/rollback/20270102130000_contacts_email_marketing_and_csv.sql) à exécuter après suspension et validation du retour applicatif si nécessaire.

La recette de vérification comprend un accord vérifié, un accord sans preuve suffisante, une ancienne collecte, une case décochée, un retrait, une opposition, une restriction, un effacement et un export de 1 101 groupes. Les mesures de disponibilité sur les plus grands établissements restent à relever sur un périmètre autorisé. Le téléchargement est en flux côté HTTP après la lecture complète PostgreSQL.
