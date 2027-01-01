# Indicateurs Contacts de l’accueil R10

## Interface pour D

`readContactsHomeIndicators(request)` reçoit la session marchande déjà vérifiée. Le lecteur serveur choisit l’établissement actif et résout les droits Contacts et Fidélité. Le composant d’accueil peut lancer la lecture dans son propre `<Suspense>`. Les autres sections rendent indépendamment et le lecteur renvoie un état `unavailable` en cas d’erreur.

| Champ | Sens |
| --- | --- |
| `state` | `complete` si le total et les 30 jours sont connus, `partial` si la couverture est partielle, `unavailable` si la lecture est impossible ou si aucune preuve ne permet d’afficher un résultat, `absent` si Contacts est hors périmètre pour l’établissement. |
| `total` | Nombre de groupes actuellement visibles si les sources applicables sont toutes couvertes. `null` sinon. Un total de zéro confirme que le périmètre couvert est vide. |
| `totalStatus` | Présent avec `updating` uniquement si la preuve du périmètre signale un changement ordinaire en cours de traitement. `total` vaut alors `null`. Une indisponibilité sans preuve de traitement n’inclut pas ce champ. |
| `sources` | État de couverture pour `game`, `manual` et `loyalty`. `loyalty: absent` indique que la source est hors périmètre selon les réglages Contacts et Fidélité. `unavailable` couvre aussi les droits Fidélité insuffisants. Pour attester `manual: complete`, la preuve doit aussi confirmer qu’aucune autre provenance CRM admissible et non prise en charge ne manque au total. |
| `verifiedAt` | Horodatage réel du point de contrôle vérifié. `null` si aucun point vérifié ne peut être publié. |
| `timeZone` | Fuseau IANA de l’établissement. `null` lorsque la lecture n’a pu le résoudre. |
| `days` | Jusqu’à 30 jours civils locaux clos, jour courant exclu, dans l’ordre croissant. Les vues 7 et 14 jours reprennent les dernières entrées. `count: 0` confirme qu’aucun nouveau groupe n’a été observé pour un jour couvert. `count: null` indique un jour inconnu. Quand la lecture est fermée avant la résolution du fuseau, le tableau est vide et l’état indique la raison générale. |
| `stockVersion`, `seriesVersion` | Versions opaques de la représentation, présentes uniquement si la preuve de stock ou de série les atteste. Le fuseau et le jour civil font partie de la version de série. Les versions ne contiennent ni le bail, ni le reçu, ni un identifiant d’autorisation. |

Un groupe compte à la première source admissible. Une collecte admissible avant un résultat compte, y compris si sa participation reste à zéro. Une nouvelle participation d’un groupe connu ne change pas sa date d’entrée. Une carte seule compte comme groupe distinct. Une carte liée peut avancer la date du groupe par la relation CRM existante. Une adresse commune ne crée ni lien ni identité. Après un effacement, la date peut changer ou le groupe disparaître. La date civile est déterminée par les bornes locales de l’établissement et tient compte des changements d’heure.

## Lecture et dépendance de couverture

La RPC `contacts_home_indicators_r10` est réservée au serveur. Elle vérifie et verrouille l’habilitation courante et le périmètre monosite. En mode journal armé, elle compare le bail à l’état du segment via `crm_source_recovery.lock_segment`. En mode sources courantes, elle exige un journal désarmé avec l’historique suspendu et une capture active sur le site pilote. Le bail et les sélecteurs techniques restent côté serveur. Un bail invalide ferme la lecture. Le mode courant reste soumis au contrôle opérationnel de restauration de C.

La requête lit les groupes et leurs dates dans la projection B1/B2 existante. Elle réutilise la relation explicite de carte B2 sans lire l’historique des récompenses, des tampons ou des jeux. L’index borne la série à 30 jours et le total exact compte les entrées de la projection autorisée. La requête ne lance ni rapprochement exhaustif, ni réveil, ni reprise, et n’utilise aucun résultat paginé.

Le contrat de C est suivi dans [#1170](https://github.com/Znybnl/growth/pull/1170). Le point d’intégration privé `crm_source_recovery.contacts_home_evidence_r10` doit attester dans le même instantané le périmètre et la génération du bail, l’initialisation, la réconciliation et l’absence de mutation pertinente non appliquée. Les bornes `first_seen_from` et `first_seen_until` certifient les premières entrées sur l’intervalle. La preuve doit aussi garantir qu’une source admissible antérieure manquante ne déplacerait aucun des groupes comptés. Un marqueur d’initialisation et une date d’écriture de file ne suffisent pas.

Pour les sources courantes, [#1180](https://github.com/Znybnl/growth/pull/1180) fournit `crm_source_recovery.contacts_home_current_evidence_r10`. Le lecteur R10 appelle cette fonction privée dans le même instantané que les compteurs. Il transmet le scope Fidélité après validation du droit. La preuve courante permet de calculer le total lorsque toutes les sources applicables sont couvertes et la série pour les jours civils entièrement inclus dans les bornes certifiées. Le certificat de stock seul laisse les jours inconnus et l’état global `partial`. Une file en attente ou un certificat invalidé ferme les chiffres. La lecture ne renouvelle jamais le certificat.

Le booléen facultatif `stock_pending` de la preuve courante permet de signaler la mise à jour du total. Le producteur doit distinguer un changement ordinaire attesté d’une restriction, d’un effacement, d’une restauration ou d’une absence de preuve. Les jours restent chiffrables pendant une mise à jour uniquement si leurs bornes sont toujours attestées dans le même instantané. Le lecteur accepte aussi l’ancienne preuve à six champs, qui ne signale jamais cet état transitoire.

Sur `totalStatus: updating`, l’accueil peut effectuer au plus deux lectures isolées des indicateurs Contacts, vers une et trois secondes. Chaque lecture repasse par l’authentification et par les droits du site affiché. Arrêter si le marchand quitte l’accueil, change de périmètre ou si le serveur ne signale plus de mise à jour. Une lecture indisponible ne déclenche pas de relance et les panneaux voisins conservent leur rythme de chargement.

L’action serveur de relance utilise `readContactsHomeIndicators(request, true)` pour lire uniquement le stock. La même RPC vérifie les droits et la preuve, puis renvoie `days: []` sans calculer le calendrier. Quand le producteur fournit une version de stock couvrant toutes les sources applicables, l’action peut appeler `readContactsHomeStockConditionally(request, versions, expectedScope)`. Seule une relecture autorisée dans le périmètre attendu peut retourner `unchanged` sans nouveau comptage. En cas de changement, `current` renvoie le total certifié et sa nouvelle version si elle est disponible. `updating` masque le total et `closed` ferme tous les chiffres. La série reste affichable seulement si `seriesConfirmed` confirme sa version indépendamment du stock. Toute cadence continue exige une mesure de charge représentative.

Le producteur détermine `loyalty_applicability` pour le site. Une source absente permet un total Jeux et CRM seul. Une source applicable dont l’accès Fidélité est refusé laisse le total indisponible. Une applicabilité inconnue ne donne aucune version de stock pour la relecture conditionnelle.

## Vérification et retour arrière

`npm run test:contacts -w @okado/web-app` inclut les contrôles R10. Les fixtures couvrent les deux modes, les cartes fictives, les fuseaux, les droits et la suspension. Pour une recette intégrée, appliquer les migrations de [#1170](https://github.com/Znybnl/growth/pull/1170), le certificat de [#1180](https://github.com/Znybnl/growth/pull/1180) et la lecture #1172 sur une base synthétique. Le renouvellement par `refresh_contacts_home_checkpoint_r10` s’effectue hors lecture, après réconciliation. Vérifier la fermeture après mutation et en présence d’une file. Le SQL de retour arrière #1172 retire la lecture et ses deux index en conservant la projection et le certificat.

## Qualification du renouvellement

Avant de publier des chiffres réels sur l’accueil, vérifier sur données synthétiques que le circuit de maintenance appelle le producteur avec le rôle serveur et le périmètre monosite autorisé, après réconciliation. Tester une mutation simple, plusieurs écritures dans une même transaction et une reprise après interruption. Le total doit rester masqué tant que le certificat est invalidé ou qu’une file attend. Vérifier que le circuit publie ensuite la borne effectivement vérifiée et mesurer le délai de bout en bout, de la collecte à la lecture HTTP, avec l’objectif de cinq secondes.

Relever séparément la disponibilité de la projection après le `after()` de collecte, la disponibilité du certificat après son renouvellement effectif et l’affichage des chiffres dans le navigateur. Mesurer le total après une collecte du jour courant. Pour mesurer la série, utiliser une collecte synthétique datée d’un jour civil clos dans le fuseau du site. Lorsque la maintenance est nécessaire, compter également l’attente de son invocation.

Le candidat #1180 `b5b324e` renouvelle le stock depuis le réveil si le point de contrôle initial est encore utilisable. Sa recette HTTP synthétique porte sur 20 collectes. La médiane depuis l’écriture jusqu’à une lecture certifiée est de 55 ms (95e percentile de 72 ms), sans invocation de maintenance dans ces essais. Un lot de 21 collectes a masqué le stock jusqu’au second lot et l’a recertifié en 116 ms. Ces mesures locales précèdent le rendu navigateur. Le produit doit conserver les jours inconnus tant que le producteur ne fournit pas leurs bornes certifiées.

Le candidat #1180 `d3e31bc` certifie les jours Jeux et CRM manuel après l’ancrage attesté et une nouvelle maintenance. La recette isolée fait avancer l’horloge après l’ancrage. À J+7, elle obtient 6 jours chiffrés sur chaque fenêtre. À J+14, elle en obtient 7 sur 7, 13 sur 14 et 13 sur 30. À J+31, les trois fenêtres sont entièrement chiffrées. La collecte répétée n’ajoute aucun nouveau groupe. Les 30 jours restent inconnus lorsque Fidélité fait partie du calcul et que ses dates ne sont pas attestées.

Le renouvellement de R10 reste indépendant de la mise en service Contacts #1170.
