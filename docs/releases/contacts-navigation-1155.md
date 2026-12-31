# Contacts #1155 — Reprendre sa visite et mesurer les lectures

## Retour à Contacts

Depuis Résultats, Mes jeux et les autres écrans marchands, le menu Contacts garde la dernière sélection confirmée. La recherche est relue depuis le cookie privé existant. Les filtres, le tri, la page et la position restent en mémoire dans la fenêtre courante pendant 30 minutes. Une saisie dont la recherche n’a pas encore abouti ne remplace pas la dernière sélection confirmée.

Le squelette s’affiche immédiatement pendant l’unique navigation vers la page. Aucun résultat précédent n’est mis en cache par ce dispositif. Le serveur vérifie la session, les droits et la visibilité des sources avant d’afficher les résultats. Un changement de compte, de site ou de rôle, une déconnexion ou un refus d’accès constaté met fin à cette réutilisation. La protection navigateur de B3 reste en place pour l’historique natif et la remise en mémoire d’un document.

## Diagnostic Production

Deux ouvertures authentifiées de la liste ont donné les mesures suivantes. Les durées imbriquées ou parallèles ne s’additionnent pas. L’échantillon ne permet pas de mesurer un percentile de production ni d’isoler un démarrage à froid.

| Étape | Lecture 1 | Lecture 2 |
| --- | ---: | ---: |
| Validation Auth | 135 ms | 129 ms |
| Contexte marchand | 412 ms | 605 ms |
| Contrôle CRM | 505 ms | 660 ms |
| Contrôle Fidélité | 645 ms | 795 ms |
| RPC Contacts | 168 ms | 365 ms |
| Rendu serveur de la page | 1 366 ms | 1 897 ms |

Avant ce changement, CRM et Fidélité relisaient six ensembles de preuves identiques, en deux vagues. Le candidat les partage à l’échelle de la requête. Le test d’intégration compte six lectures communes et un contrôle pilote Fidélité. Les permissions demeurent distinctes et les RPC métier maintiennent leurs propres verrous et vérifications. Le test refuse de réutiliser une preuve d’un autre site et relit les droits après suspension.

Les requêtes contrôlées auprès de Vercel traversent Paris (`cdg1`) et la région de Washington (`iad1`). Le pooler Supabase précédemment vérifié appartient à `eu-west-1`. Les en-têtes REST et Auth publics ne donnent pas la région d’exécution des requêtes authentifiées. La dimension transatlantique est donc une piste plausible pour les allers-retours serveur, sans ventilation fiable du réseau et de PostgreSQL. [Régions Vercel](https://vercel.com/docs/regions) · [En-têtes de réponse Vercel](https://vercel.com/docs/headers/response-headers#x-vercel-id)

## Objectif PostgreSQL à 300 000 faits

L’expérience précédente du même brouillon a ramené la liste de 756 à 678 ms en médiane sur un runner apparié. La recherche est restée à 680 ms et l’export a pris environ 53 ms de plus. Le classement page par page reste un essai du benchmark.

Le benchmark ajoute une variante isolée au tri expérimental, avec une enveloppe de mémoire par opération de 24 Mo, afin de mesurer le coût des tris et agrégations temporaires. Chaque variante doit rendre le même résultat complet et conserver les preuves de cohérence. L’expérience mesure aussi l’export, qui peut évoluer différemment des premières pages. Une éventuelle adoption en production demanderait de vérifier le coût mémoire sous concurrence et les preuves de couverture. Le test garde ses protections GitHub Actions, loopback et base synthétique.

## Recette du candidat

Appliquer une recherche et des filtres avec plusieurs pages, aller à Résultats puis revenir depuis le menu Contacts. Pendant une réponse retardée, vérifier le squelette et l’absence de données précédentes. Après réponse, vérifier les sélecteurs, la position, une seule requête de navigation et l’absence de recherche dans l’URL. Simuler un refus pour vérifier la disparition de la liste et la réinitialisation des filtres au retour.

## Recette B3 et historique Fidélité

Le blocage vient du traitement du validateur de fiche. Le client exigeait un `ETag` HTTP exactement identique à l’empreinte métier du rendu initial. Un succès HTTP dont le validateur de transport est absent ou différent effaçait donc la fiche. Le rafraîchissement Next.js conservait ensuite l’état React masqué lorsque l’empreinte recalculée était inchangée. Le scénario Chromium reproduit le défaut de transport et la récupération après changement d’empreinte. Les traces disponibles n’établissent pas quel validateur est parvenu au navigateur lors de l’incident de production.

La fiche et l’API gardent les mêmes contrôles de session, d’établissement, de périmètre et d’effacement. L’empreinte métier est désormais un champ de la réponse privée, calculé sur les valeurs de la fiche et le rôle courant, indépendamment du filtre et de la pagination de l’historique. Une empreinte différente ou un refus d’accès masque l’ensemble de la fiche. Une panne technique de l’historique masque ce panneau et propose de réessayer. Une actualisation relit la fiche côté serveur avant de rouvrir le panneau. Le test vérifie les cinq filtres, une réponse tardive, une erreur récupérable et une révocation.

## Recherche et coût du contexte marchand

La dernière saisie attend 120 ms au lieu de 275 ms. L’effacement déclenche la lecture sans temporisation. Une requête identique en cours ou déjà aboutie n’est pas répétée, les saisies intermédiaires sont ignorées et une navigation sortante annule la lecture du navigateur. Sur la même page, les POST restent séquentiels pour empêcher une réponse antérieure de réécrire le cookie privé après une nouvelle recherche. La lecture autorisée précède toujours l’affichage du résultat, même pour une liste courte. Les tests vérifient le curseur, la restauration après navigation et l’absence de données personnelles dans les URL.

Les choix de navigation ignorent les lignes et ne vivent que dans la fenêtre. La recherche reste dans le cookie privé existant. Les preuves de droits sont partagées à l’échelle de la requête. Une éventuelle mise en cache de référentiels publics ou de ressources statiques peut avoir sa propre durée de vie. Résultats Contacts, preuves d’autorisation et références privées de la fiche n’ont pas de cache partagé ni de nouvelle durée de grâce. Une recherche locale à partir d’une liste complète ne sait pas constater un effacement, une restriction ou une révocation intervenus entre deux lectures.

Le contexte marchand ramène la lecture du titulaire et de ses échéances de deux allers-retours Supabase à un. Sur sept paires alternées en lecture seule depuis le poste vers le Supabase de production, la médiane de cette étape sur Boutique Démo passe de 143 à 77 ms. Les quatre champs sont identiques pour chaque paire. Cette mesure couvre le transport REST et l’exécution du service, avec des connexions réutilisées. Elle ne mesure pas un gain Vercel de bout en bout. Les accès restent vérifiés avant cette lecture et les objectifs à 300 000 faits restent mesurés dans le banc PostgreSQL. `contacts.filter-response` et `contacts.history-response` ajoutent deux durées serveur aux journaux existants sans identifiant ni donnée personnelle.

## Région des fonctions

Le déploiement SaaS observé exécute ses fonctions en `iad1`. Le pooler Supabase contrôlé se trouve en `eu-west-1`. Hobby permet de remplacer Washington par une seule région choisie, dont Dublin (`dub1`, même région de référence AWS), sans abonnement supplémentaire. La région CDN et la région des fonctions peuvent différer. Deux rendus de Résultats observés ont pris 1,42 s et 1,84 s côté serveur. Contacts, Fidélité et Résultats partagent une partie de la résolution marchande. L’échantillon ne mesure ni l’effet causal de la distance sur chaque page, ni la part des démarrages à froid.

Si une comparaison autorisée économise 60 ms par vague de dépendance, cinq à sept vagues représenteraient 300 à 420 ms. C’est une simulation, en attendant une mesure à SHA, volume, session et séquence identiques. Mesurer aussi des connexions neuves et réutilisées, le navigateur, les webhooks, les tâches planifiées et les marchands hors Europe. Le changement de région affecte les fonctions du projet et peut rendre les premiers appels plus lents le temps de chauffer la nouvelle région. Après accord, comparer les régions sur un candidat protégé et contrôler la région réellement exécutée. Le retour arrière rétablit le réglage `iad1` et le déploiement de production précédemment vérifié. Aucun réglage d’infrastructure n’est modifié dans #1155. [Configuration des régions](https://vercel.com/docs/functions/configuring-functions/region) · [Liste des régions](https://vercel.com/docs/regions)

## Recette métier courte du pilote

En cinq à huit minutes, ouvrir Contacts depuis le menu, rechercher un contact puis effacer la recherche, ouvrir sa fiche et passer de Tous à Fidélité, changer rapidement de filtre deux fois, puis revenir à la liste et vérifier la position. La création et la présentation déjà validées sont couvertes par les tests de non-régression. Les tests synthétiques exercent aussi l’erreur réseau et la perte d’accès sans introduire ces pannes sur Boutique Démo.
