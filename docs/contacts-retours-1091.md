# Suivi des retours Contacts #1091

| Retour | Statut | Correction et preuve |
| --- | --- | --- |
| Titre sans icône, e-mail secondaire sans soulignement, sources lisibles | Fait sur le candidat | Liste et fiche unifiées ; test navigateur du nom, de l'e-mail et des sources. |
| Liste compacte, colonnes, état partiel et pagination | En cours | Réorganisation de la liste existante ; recette 1280, tablette et mobile sur données fictives. |
| Retour vers la liste et position de défilement | Fait sur le candidat | Position seule conservée dans l'onglet ; recherche conservée côté serveur ; test navigateur mobile. |
| Fiche compacte, première activité prouvée, historique chronologique | En cours | Deux blocs et tableau adaptatif sur les seules données existantes ; date de création CRM non distinguable, pictogrammes limités aux événements réellement disponibles. |
| Fidélité, programmes multiples, carte seule et récompenses | Non disponible | Aucun rattachement fiable/autorisé dans le lecteur actuel ; les origines Fidélité sont exclues avant regroupement, le filtre dédié est refusé et leur provenance n'est pas envoyée au navigateur. Lorsque le flag Fidélité global est actif ou qu'une source est exclue, le résultat est prudemment partiel et l'export consolidé est bloqué, y compris pour des commerces qui pourraient finalement être hors pilote ; l'export CRM est également suspendu s'il contient une origine non qualifiée. Ce comportement doit être affiné après disponibilité d'une preuve par établissement. |
| E-mails attribuables et événements horodatés | À inventorier | Aucun événement d'envoi n'est inventé ; identifier les preuves et droits existants. |
| Projection persistante et initialisation reprenable | En cours | File inactive et stockage SQL privé indexé candidats ; travailleur, alimentation, initialisation et lecture indexée restent à implémenter. |
| Effacements, restauration, révocations et segments incomplets | Bloqué pour la production | Les fonctions SQL de recette #1106 sont exercées avant regroupement sur sources fictives, y compris journal non vide et provenance inconnue ; preuve indépendante et couverture réelles non disponibles. |
| PostgreSQL isolé persistant, performances et fraîcheur | En cours | Une recette locale utilise le vrai lecteur SQL et PGlite sur fichiers temporaires ; elle persiste au rechargement, pas au redémarrage du serveur, et ne remplace ni PostgreSQL serveur multi-connexions ni la projection cible. Mesures et fraîcheur de la projection restent à réaliser. |
| Filtres d'historique, tri par création et position multisite | À réaliser | Nécessite contrat de données et tests de pagination stable. |

Aucune entrée ci-dessus n'autorise une activation, une migration de production ou un traitement réel.

La recette locale `/dev/contacts-sql-1091` n'est accessible qu'en développement. Elle crée une base fictive par session de navigateur dans un répertoire temporaire, utilise les fixtures et la fonction SQL de #1091, ne lit aucune variable de connexion et interdit l'ajout d'adresses hors `@example.test`. Les sessions utilisent un identifiant aléatoire en cookie HttpOnly limité à cette recette, sans preuve technique ni donnée personnelle ; quatre sessions fictives simultanées au maximum sont conservées. Son cadre de navigation est inerte et ne lance ni contrôles de session ni alertes marchand. Les e-mails, cartes, consentements et identités réels ne sont jamais simulés comme des preuves. Cette recette emploie la lecture dynamique actuelle : elle ne vérifie pas l'initialisation, la fraîcheur ou la sécurité de la projection cible.

## Inventaire initial des e-mails

- Les envois de gain utilisent `reward_email_deliveries`, rattachée à un lead et à une campagne. `getSupabaseLeadRewardEmailHistory` vérifie l'établissement via la campagne avant lecture. Le suivi existant contient un état de livraison et des identifiants fournisseur ; les droits Contacts et la couverture d'effacement doivent encore être vérifiés avant tout raccordement à la fiche unifiée.
- `reward_email_events` conserve les notifications fournisseur liées à une livraison. Le code distingue notamment `sent`, `delivered`, `failed`, `bounced`, `complained` et `suppressed` ; il peut aussi conserver un payload brut et des messages d'erreur. Ces champs bruts, identifiants, adresses et liens ne doivent pas être affichés. Les événements sans rattachement fiable doivent rester exclus et les reprises dédupliquées selon leur preuve propre.
- Le parcours de code Fidélité appelle Resend après émission d'un challenge. Le code consulté n'établit pas à lui seul un historique de distribution attribuable à exposer dans Contacts ; ne pas inventer d'événement ni afficher le code. Les autres catégories d'e-mails, leur rétention et leurs droits restent à inventorier.
- Aucun envoi ne constitue une preuve de consentement marketing. Aucun historique de ces sources n'est actuellement branché à la nouvelle fiche.
