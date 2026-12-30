# Fidélité D2 — mesures locales et limites

## Protocole reproductible

Windows local, Next.js en mode développement Webpack, Chromium sans interface à 1280 × 720, serveur et navigateur sur la même machine, compilation préchauffée. Vingt navigations documentaires successives par vue, sans bridage réseau ou CPU ; données et réponses API synthétiques. Le script `node scripts/measure-loyalty-d2.mjs` permet de répéter les mesures (`D2_BASE_URL` choisit le serveur et `D2_SAMPLES` le nombre d'essais). L'avant utilise le code D1 et l'après la branche D2. Le premier octet est relevé avec Navigation Timing ; le contenu visible correspond au champ Récompense ou à l'indicateur Clients actifs. Ces vues ne passent pas par la résolution d'une authentification marchande réelle ni par PostgreSQL.

| Mesure locale, ms | Avant médiane / p75 / p95 | Après médiane / p75 / p95 | N par version |
| --- | --- | --- | --- |
| Fidélité, premier octet | 36 / 38 / 49 | 35 / 38 / 53 | 20 |
| Fidélité, champ visible | 106 / 110 / 118 | 107 / 111 / 149 | 20 |
| Statistiques, premier octet | 43 / 48 / 52 | 39 / 41 / 45 | 20 |
| Statistiques, indicateur visible | 1073 / 1086 / 1123 | 1043 / 1053 / 1094 | 20 |
| Carte cliente mobile, premier octet | 149 / 163 / 175 | 159 / 166 / 184 | 20 |
| Carte cliente mobile, progression visible | 1971 / 2314 / 2364 | 2269 / 2390 / 2583 | 20 |
| Statistiques sans programme, premier octet | 135 / 146 / 156 | 121 / 135 / 146 | 20 |
| Statistiques sans programme, contenu visible | 2081 / 2198 / 2389 | 285 / 320 / 330 | 20 |
| Statistiques avec activité, premier octet | 42 / 46 / 54 | 49 / 56 / 88 | 20 |
| Statistiques avec activité, indicateur visible | 1012 / 1088 / 1448 | 976 / 1010 / 1655 | 20 |

Ces chiffres ne démontrent ni une amélioration statistiquement significative, ni les objectifs en production. Ils ne mesurent pas la navigation interne ou les autres scénarios. La réponse API est simulée et ne représente pas les latences réseau, les contrôles d'habilitation ni la charge d'une base réelle.

Pour le cas sans programme, l'avant détecte le premier indicateur que l'ancienne interface affichait malgré l'absence de programme ; l'après détecte l'invitation à créer. Les contenus ne sont donc pas équivalents. Pour le cas avec activité, la réponse simulée contient 18 tampons, 7 clients actifs et dix points de graphique ; le délai mesuré est celui du premier indicateur, pas du graphique. Ces séries ont été réalisées alors que la charge de la machine variait : elles servent au diagnostic, pas à une estimation fiable du gain.

La carte cliente est mesurée séparément avec `node scripts/measure-loyalty-card-d2.mjs` : route cliente réelle, scope et contrôles fournisseur simulés localement, identité et projection interceptées, délai artificiel de 100 ms pour la réponse de carte et viewport 390 × 844. Le temps de progression inclut la détection par Playwright, pas uniquement le rendu navigateur. Chaque série utilise un seul serveur de développement à la fois. Les réponses affichent un programme et un tampon fictifs. Le p75 dépasse deux secondes dans les deux séries ; il ne valide pas l'objectif. Une première série avant, dans une charge machine différente, donnait 946 ms de p75 : cette dispersion impose de répéter sur un environnement et une charge contrôlés.

Une nouvelle série après modification a également relevé directement l'apparition de la progression dans le DOM : médiane 2 127 ms, p75 2 226 ms, p95 2 358 ms (20 essais). Cette mesure ne dispose pas encore d'une série avant comparable. L'objectif de 2 secondes n'est donc pas démontré, même sans le délai de détection Playwright.

Le script PostgreSQL `apps/web-app/scripts/loyalty-pilot-merchant-1066.mjs`, lancé avec `OKADO_D2_SQL_BENCHMARK=true` et `P1051_PG_PACKAGE_DIR`, mesure séparément 20 exécutions `EXPLAIN ANALYZE` du tableau de bord sur une base PostgreSQL locale jetable. Avec un programme, une identité et trois tampons : médiane 62,798 ms, p75 65,077 ms, p95 67,549 ms. Avec un programme sans activité : médiane 68,967 ms, p75 176,146 ms, p95 304,543 ms. Le SQL du tableau de bord n'a pas été modifié dans D2 : ce n'est pas une comparaison avant/après ni une mesure de production. Elle exclut le transfert réseau et le rendu ; ces résultats varient selon la charge locale.

Le script `node scripts/measure-loyalty-navigation-d2.mjs` mesure, sur 20 essais par sens, le délai entre un clic synthétique et le squelette visible, avec une réponse de destination volontairement retardée d'une seconde. Statistiques vers Fidélité : médiane 23 ms, p75 26 ms, p95 31 ms ; Fidélité vers statistiques : médiane 20 ms, p75 22 ms, p95 25 ms. L'interface de départ est une fixture, pas une session marchande complète. Aucun chiffre avant n'a été obtenu avec ce même protocole ; ces résultats ne suffisent pas à certifier les seuils en production.

## Mesures restant nécessaires

- Scénarios sans programme, programme sans activité et programme avec données, avec authentification et stockage représentatifs, et nombres d'exécutions suffisants.
- Navigations dans les deux sens et retour sur une page déjà visitée : retour visuel, titre/squelette, disponibilité effective et stabilité de la mise en page.
- Carte cliente et délais séparés : serveur, PostgreSQL, transfert réseau, rendu navigateur et disponibilité des actions, hors API simulées.
- Validation aux p75 demandés sur ordinateur, tablette et mobile. Les tests navigateur actuels vérifient la présence d'un squelette sous réponse retardée, mais ne constituent pas une preuve du seuil de 100 ou 200 ms.

Le cadre marchand conserve les contrôles existants et lance leurs lectures indépendantes en parallèle. Le contrôle de présence d'un programme intervient après validation du scope ; en cas d'erreur de lecture, la page échoue au lieu d'afficher à tort l'absence de programme. Aucun cache de données ou de permission n'est ajouté.
