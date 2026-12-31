# Recette Contacts B3 — #1151

## Incident et périmètre

Chromium a reproduit la combinaison en cause. Avec `Referrer-Policy: no-referrer`, le formulaire HTML de recherche envoyait `Origin: null`, que le contrôle d’origine rejetait. La réponse texte devenait alors la page affichée. Dans les mêmes conditions, le POST `fetch` de même origine envoie l’origine attendue. La production consultée sans session présente également l’en-tête `no-referrer`. Les anciens journaux ne permettent pas d’attribuer chaque échec réel à cette seule condition.

Le contrôle d’origine reste strict. Une navigation directe vers `/contacts/filter` ou un ancien formulaire en échec revient à Contacts. Une recherche expirée ou liée à un autre établissement est ignorée. La saisie et le renouvellement du cookie restent privés. Les filtres et la pagination seuls sont publiés dans l’URL. Les fiches conservent leurs identifiants opaques. Les requêtes d’historique recontrôlent l’accès et n’exposent que les champs d’affichage.

Le pilote conserve ses contrôles de périmètre, de restriction et d’effacement. Les lectures historiques fermées et les exports du pilote restent fermés. Les onglets d’historique filtrent à la source sur les parcours disposant du lecteur indexé. Les fiches anciennes gardent les filtres qu’elles pouvaient déjà traiter intégralement.

## Refaire la recette isolée

1. Ouvrir [Contacts B3 en local](http://127.0.0.1:3193/dev/contacts-sql-1091?live=1). Les contacts, cartes et événements sont fictifs. L’export de démonstration concerne uniquement ces données.
2. Saisir un nom, un ancien prénom et une adresse fictive existants. Saisir ensuite rapidement deux recherches différentes. Vérifier la dernière recherche, l’absence de rechargement et le maintien du curseur.
3. Choisir une source et un tri, puis effacer la recherche avec la croix native. Vérifier que les autres filtres restent actifs. Tester une recherche vide, une recherche sans résultat, la réinitialisation et la pagination.
4. Ouvrir Camille Martin. Maintenir le focus et la position lors du retour à la liste filtrée. Tester aussi le retour natif du navigateur. Sur la recette réelle, ce retour déclenche une nouvelle autorisation avant d’afficher les résultats.
5. Ouvrir à nouveau la fiche et alterner entre Fidélité, E-mails et Contact. La sélection et le squelette doivent apparaître pendant que la carte et les coordonnées restent en place. Vérifier le gain, le tampon et l’e-mail attesté quand les sources sont visibles. Une révocation constatée sur la requête masque la fiche entière.
6. Créer un contact fictif, puis modifier son nom et son adresse. Vérifier la transition directe vers la fiche, le message de réussite, la conservation de la saisie lors d’un échec et le lien vers le contact existant si l’adresse est déjà utilisée.
7. Réinitialiser les données de démonstration depuis la bannière. Répéter à 390, 768, 1280, 1440 et 1920 px. La largeur maximale reste applicable et le bord gauche s’aligne sur le contenu principal SaaS.

## Effet d’une modification d’adresse

L’édition marchande traite **les coordonnées CRM manuelles**. Le changement d’adresse d’une identité Fidélité vérifiée est un parcours distinct.

| Élément | Avant la correction manuelle | Après la correction manuelle |
| --- | --- | --- |
| Prénom et nom | Noms saisis sur le contact manuel et, dans un groupe, noms provenant éventuellement d’autres sources | Seuls les noms manuels transmis sont édités. Les prénoms saisis dans les jeux restent attachés à leur participation. |
| Date de création et historique CRM | Date et événements du contact d’origine | Même contact CRM et même date. L’ancien point de contact est retiré de l’usage courant et un nouveau point est créé. Les événements restent liés à leur source. |
| Participations, gains et retraits | Faits historiques attachés à leurs identifiants et dates d’origine | Faits et droits conservés à leur source. Un groupe visuel peut se séparer après le changement d’adresse. |
| E-mails envoyés | Historique attesté par les événements d’envoi et de distribution | Historique attaché à l’envoi initial. Une correction des coordonnées ne réécrit ni destinataire historique ni preuve de livraison. |
| Préférences et oppositions marketing | Événements attachés au contact ou au point de contact selon leur portée | Les oppositions restent conservées à leur portée d’origine. Un événement propre à l’ancienne adresse ne devient pas une autorisation à la nouvelle adresse. |
| Carte Fidélité, tampons, récompenses et Wallet | Droits et Wallet attachés à l’identité Fidélité. La fiche peut les présenter avec un rattachement autorisé. | Droits, carte, progression, récompenses et Wallet sont inchangés. La fiche peut continuer d’afficher un rattachement explicite autorisé. Un rapprochement visuel par adresse ne déplace ni la carte ni les droits. |

**Parcours proposé pour une identité Fidélité vérifiée.** Demander au client de confirmer sa session sur l’identité existante et appliquer une authentification renforcée si nécessaire. Vérifier qu’il contrôle la nouvelle adresse avant tout changement et vérifier les collisions dans le périmètre concerné. Sur collision, suspendre le changement et traiter le dossier avec des preuves des deux côtés. Mettre à jour l’adresse et les mécanismes de récupération dans une seule opération idempotente en gardant la même identité et les références aux historiques, à la carte, au registre des récompenses et à Wallet. Invalider les anciens liens de connexion, tracer l’opération et vérifier les règles d’opposition existantes. Un éventuel consentement pour la nouvelle adresse suit sa propre collecte. Ce parcours reste à valider avant implémentation.

## Lecture des performances

L’authentification vérifiée et la résolution du contexte marchand sont réutilisées sur un même rendu. Avant le correctif, les lecteurs Contacts et les contrôles de navigation pouvaient chacun appeler la validation Supabase et relire le périmètre. La liste partage la preuve CRM entre les décisions de lecture et d’édition, puis effectue la lecture protégée. Les vérifications CRM et Fidélité indépendantes démarrent en parallèle, sous réserve de l’autorisation requise avant la lecture des données. Dans le pilote indexé, la lecture de liste nominale effectue un seul appel au RPC du pilote. Le calcul d’abonnement propre aux exports reste écarté de ce parcours puisque les exports du pilote sont fermés.

Les journaux de diagnostic utilisent uniquement des noms d’étapes et des durées. Ils permettent de distinguer validation Auth, contexte et workspace, preuve CRM, preuve Fidélité, RPC Contacts et total du rendu serveur. Les mesures locales ne simulent ni la latence régionale Vercel–Supabase ni le coût réel de la session marchande. Le retour par le lien de la fiche préserve la recherche et la position et contrôle à nouveau le droit d’affichage. La mise en cache partagée de données clients est exclue.

Les benchmarks PostgreSQL du Quality Gate restent distincts des mesures navigateur. Ils couvrent les volumes de référence et les scénarios d’effacement sur des bases synthétiques isolées. Les latences authentifiées du pilote et un résultat après déploiement restent à mesurer lors d’une livraison autorisée. Aucune mesure locale ne valide ces deux points.

### Mesures navigateur

Chromium local, Next.js en mode développement, base SQL synthétique PGlite, mêmes données de référence, un seul contact affiché après recherche, cinq échantillons après préchauffage. Les p75 sont calculés par rang supérieur. Le temps utile va de la navigation à la ligne visible. Avant B3, le POST de recherche était une navigation et l’onglet provoquait une nouvelle lecture de page.

| Parcours | Avant, médiane / p75 | B3, médiane / p75 |
| --- | ---: | ---: |
| Rechargement, premier octet | 136 / 151 ms | 114 / 118 ms |
| Rechargement, DOM prêt | 173 / 194 ms | 165 / 195 ms |
| Rechargement, premier contact visible | 208 / 223 ms | 219 / 231 ms |
| Saisie, affichage de l’état de chargement | — | 30 / 30 ms |
| Recherche, envoi de la requête → résultat visible | — | 64 / 86 ms |
| Fiche, clic → titre visible | — | 231 / 253 ms |
| Historique, clic → onglet sélectionné | — | 40 / 42 ms |
| Historique, clic → événements affichés | — | 129 / 130 ms |
| Retour de la fiche, clic → contact visible | — | 145 / 176 ms |

Un retour a pris 258 ms. Le coût résiduel inclut le nouvel aller-retour et la vérification d’accès. Le chargement initial utile reste sous une seconde dans cet essai, avec une légère hausse mesurée de 11 ms en médiane malgré le premier octet plus rapide. Les chiffres sans mesure avant ne sont pas des gains comparatifs. La mesure de recherche démarre à l’envoi, après la temporisation de 275 ms.
