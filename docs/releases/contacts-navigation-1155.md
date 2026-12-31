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
