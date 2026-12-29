# Continuité Contacts — chantier #1091

## État de ce premier commit

Ce commit ajoute un modèle de référence **synthétique**, exécuté uniquement par les tests. Il ne modifie ni la page Contacts, ni les routes, ni la base, ni les règles de consentement. Il ne démontre pas la sécurité ou la performance d'un futur service de production. La suite doit réaliser l'agrégation et la pagination dans PostgreSQL, après autorisation de chaque source et établissement ; ce modèle ne doit jamais être utilisé comme adaptateur de production.

Les participations appartenant au même établissement et à une même adresse canonique sont regroupées visuellement sans modifier les faits. La référence supprime les espaces périphériques puis réutilise `normalizeHistoricalEmail` de P1-03 : domaine ASCII en minuscules, partie locale conservée, aucun retrait de point ou suffixe. Cette suppression des espaces périphériques est propre à la vue ; les règles de reprise physique de P1-03 ne changent pas. Les variantes de casse de la partie locale restent distinctes ; elles peuvent désigner une même boîte mais ne prouvent pas la même identité. Une adresse invalide ou non reconnue reste isolée, sans effacer le fait. La comparaison et l'identifiant de groupe sont internes et ne constituent pas une preuve d'identité.

La dernière valeur de prénom non vide provient d'un seul fait ; la chronologie conserve les microsecondes et départage les égalités par identifiant de source décroissant. Les recherches examinent aussi les prénoms historiques, et les totaux portent sur les résultats filtrés avant pagination. Ces tests sont un oracle initial, pas le contrat final de toutes les colonnes, droits, préférences, exports ou sources CRM.

## Suite nécessaire avant toute PR livrable

- Protéger l'accès et les sources : Auth explicitement liée, adhésion/site à jour, rôle par source, lecture refusée en cas d'incertitude et contrôle transactionnel en base. Vérifier la compatibilité des droits 1.0 sans élargir le CRM.
- Concevoir requête SQL paginée et regroupée avant pagination, recherche de tous les anciens noms, performances/index, détail historique et export, données supprimées/archivées, autorisations, collisions, source CRM et états partiels. Évaluer les adresses partagées et les variantes de casse avec le propriétaire avant tout élargissement.
- Ne pas utiliser l'égalité d'adresse pour relier automatiquement une identité CRM ou fidélité, une récompense, une opposition ou une preuve ; conserver les sources séparées lorsque le lien n'est pas établi.
- Fournir les captures inspectées aux tailles demandées, tests navigateur, SQL et concurrence, migration additive si nécessaire, pré/postcontrôles et rollback, et les contrôles du Quality Gate. Ne pas modifier les règles des jeux de #1086.
- Le bridge #1038 reste distinct : pas de reprise physique, audience, ni synchronisation automatique dans cette étape. Aucune modification ni activation de production sans accord.
