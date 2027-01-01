# Indicateurs Contacts de l’accueil R10

## Interface pour D

`readContactsHomeIndicators(request)` reçoit la session marchande déjà vérifiée. Le lecteur serveur choisit l’établissement actif et résout les droits Contacts et Fidélité. Le composant d’accueil peut lancer la lecture dans son propre `<Suspense>`. Les autres sections rendent indépendamment et le lecteur renvoie un état `unavailable` en cas d’erreur.

| Champ | Sens |
| --- | --- |
| `state` | `complete` si le total et les 30 jours sont connus, `partial` si la couverture est partielle, `unavailable` si la lecture est impossible ou si aucune preuve ne permet d’afficher un résultat, `absent` si Contacts est hors périmètre pour l’établissement. |
| `total` | Nombre de groupes actuellement visibles si les sources applicables sont toutes couvertes. `null` sinon. Un total de zéro confirme que le périmètre couvert est vide. |
| `sources` | État de couverture pour `game`, `manual` et `loyalty`. `loyalty: absent` indique que la source est hors périmètre selon les réglages Contacts et Fidélité. `unavailable` couvre aussi les droits Fidélité insuffisants. Pour attester `manual: complete`, la preuve doit aussi confirmer qu’aucune autre provenance CRM admissible et non prise en charge ne manque au total. |
| `verifiedAt` | Horodatage réel du point de contrôle vérifié. `null` si aucun point vérifié ne peut être publié. |
| `timeZone` | Fuseau IANA de l’établissement. `null` lorsque la lecture n’a pu le résoudre. |
| `days` | Jusqu’à 30 jours civils locaux clos, jour courant exclu, dans l’ordre croissant. Les vues 7 et 14 jours reprennent les dernières entrées. `count: 0` confirme qu’aucun nouveau groupe n’a été observé pour un jour couvert. `count: null` indique un jour inconnu. Quand la lecture est fermée avant la résolution du fuseau, le tableau est vide et l’état indique la raison générale. |

Un groupe compte à la première source admissible. Une collecte admissible avant un résultat compte, y compris si sa participation reste à zéro. Une nouvelle participation d’un groupe connu ne change pas sa date d’entrée. Une carte seule compte comme groupe distinct. Une carte liée peut avancer la date du groupe par la relation CRM existante. Une adresse commune ne crée ni lien ni identité. Après un effacement, la date peut changer ou le groupe disparaître. La date civile est déterminée par les bornes locales de l’établissement et tient compte des changements d’heure.

## Lecture et dépendance de couverture

La RPC `contacts_home_indicators_r10` est réservée au serveur. Elle vérifie et verrouille l’habilitation courante et le périmètre monosite, puis compare le bail d’effacement au journal via `crm_source_recovery.lock_segment`. Comme pour la porte historique du candidat C, les segments ne s’ouvrent qu’avec les flags Contacts applicables et le droit existant. Une suspension, une restauration, un bail expiré ou une génération divergente ferme les chiffres. Le bail et les sélecteurs techniques restent côté serveur.

La requête lit les groupes et leurs dates dans la projection B1/B2 existante. Elle réutilise la relation explicite de carte B2 sans lire l’historique des récompenses, des tampons ou des jeux. L’index borne la série à 30 jours et le total exact compte les entrées de la projection autorisée. La requête ne lance ni rapprochement exhaustif, ni réveil, ni reprise, et n’utilise aucun résultat paginé.

Le contrat de C est suivi dans [#1170](https://github.com/Znybnl/growth/pull/1170). Le point d’intégration privé `crm_source_recovery.contacts_home_evidence_r10` doit attester dans le même instantané le périmètre et la génération du bail, l’initialisation, la réconciliation et l’absence de mutation pertinente non appliquée. Les bornes `first_seen_from` et `first_seen_until` certifient les premières entrées sur l’intervalle. La preuve doit aussi garantir qu’une source admissible antérieure manquante ne déplacerait aucun des groupes comptés. Un marqueur d’initialisation et une date d’écriture de file ne suffisent pas.

Le point d’intégration livré renvoie `unavailable` jusqu’à ce qu’un point de contrôle opérationnel satisfasse ce contrat pour chaque source pertinente. Le test PGlite fournit une preuve synthétique uniquement dans sa base éphémère. Le résultat de ce test démontre le calcul à partir des groupes B2, pas l’existence d’une preuve en production.

## Vérification et retour arrière

`npm run test:contacts -w @okado/web-app` inclut les contrôles R10. Le scénario utilise les entrées projetées B2, des cartes fictives, les deux fuseaux, les droits et le verrou de restauration. Le SQL de retour arrière retire seulement la lecture et ses deux index en conservant la projection existante. L’interface d’accueil et la production sont hors du périmètre de cette livraison.
