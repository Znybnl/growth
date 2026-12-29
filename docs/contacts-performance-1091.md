# Performance Contacts — protocole et limites

## Point de départ

Le Quality Gate `52537194618` a rapporté, sur PostgreSQL 16 et données synthétiques, un scénario de 69 583 ms et un plan exécuté en 14 475 ms pour 10 000 participations, puis 28 384 ms et 1 420 ms pour 100 000. Le scénario additionne plusieurs lectures ; ce n'est pas le temps d'une seule page. Ces mesures uniques ne permettent pas de conclure que 100 000 lignes sont intrinsèquement plus rapides que 10 000 : les statistiques, choix de plan, caches, compilation JIT et charge du runner peuvent varier.

Sur PGlite local, un plan synthétique de 1 000 participations a montré une jointure imbriquée produisant environ un million de comparaisons avant de vérifier l'existence des événements ; l'exécution observée était d'environ 11 s. Après séparation des clés de participation et des preuves de session, un passage comparable était d'environ 0,38 s et cette comparaison croisée a disparu du plan observé. Ces valeurs locales sont indicatives : PGlite n'est pas le serveur PostgreSQL de référence et ces deux passages ne sont pas une distribution statistique.

## Modification candidate

La lecture résout les clés de lead et les correspondances de session avant de les joindre à la vue canonique des participations. Pour une fiche, elle réduit les faits au groupe autorisé avant les agrégations. Les autorisations, verrous, filtrage des archives et barrière d'effacement sont inchangés. Les tests comparent les résultats avant/après, notamment les doublons d'événements, les anciens prénoms, les consentements, les fiches et les sites non autorisés.

La normalisation est toujours calculée à la lecture pour chaque adresse admissible ; la recherche d'un ancien prénom et les totaux exigent encore de considérer les faits du périmètre. La vue canonique peut lire plus largement que l'établissement avant filtrage selon le plan choisi. Les sous-requêtes de préférences CRM et le verrou de scope peuvent également coûter ou sérialiser des lectures. Aucun index n'est ajouté sans mesure de son utilité et de son coût d'écriture. Les index existants comprennent notamment ceux sur les campagnes des leads, les événements par campagne et type, et les événements de consentement par point de contact. Ils ne constituent pas une preuve d'atteinte des objectifs de la liste complète.

## Mesures CI préparées

Quatre jobs PostgreSQL 16 isolés comparent le SQL initial et le candidat sur 1 000, 10 000, 100 000 et 300 000 faits. Pour chaque volume et version, ils mesurent séparément liste, deuxième page, recherche, ancien prénom, fiche, export de 1 000 lignes et indicateurs ; ils comparent aussi les résultats fonctionnels. Ils publient trois premiers passages sur des sessions neuves, puis la médiane et un p95 **indicatif sur cinq passages** dans une même session, ainsi qu'un résumé `EXPLAIN ANALYZE` sans données personnelles avec JIT activé puis désactivé. Les durées excluent l'ouverture des connexions. Les réglages JIT et mémoire sont enregistrés. Aucun seuil de temps ne rend le CI aléatoirement rouge sur la base d'un runner partagé.

Une session neuve n'efface pas les caches du système et de PostgreSQL. Il ne faut donc pas la présenter comme une mesure de disque véritablement à froid. Cinq passages sont insuffisants pour un p95 de production fiable ; la charge partagée et l'ordre avant/après restent des limites. L'export testé est la lecture bornée qui l'alimente, sans temps réseau ni téléchargement. Les indicateurs ne sont pas aujourd'hui une opération indépendante dans le produit : le protocole mesure leur agrégation extraite du même SQL et la liste inclut déjà ses propres totaux.

Les objectifs de 500 ms pour liste, recherche et pagination, 300 ms pour fiche et 3 s pour export doivent être évalués sur les résultats PostgreSQL obtenus, puis sur un environnement de référence représentatif. Ne pas les déclarer atteints avant mesures ; aucune mesure CI ne prouve à elle seule une performance de production. Une projection persistante est discutée séparément dans `contacts-architecture-1091.md` et n'est pas mise en œuvre ici.
