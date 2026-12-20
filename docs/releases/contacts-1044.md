# Contacts marchand — #1044

La navigation, la liste, la fiche, l'ajout manuel et l'export utilisent le scope de l'établissement actif. La recherche porte sur les adresses e-mail. Les filtres distinguent la source de l'état marketing ; une opposition prévaut et une preuve de consentement seule ne démontre pas le contrôle de l'adresse. Le schéma actuel ne permet pas de confirmer le contrôle ou la délivrabilité : les états « autorisé » et « injoignable » ne sont donc pas proposés comme filtres. L'ajout manuel crée un contact et une adresse sans consentement. Les contacts sans source sont affichés comme non renseignés. L'export est limité techniquement à 1 000 lignes et refuse les résultats plus volumineux ; les cellules pouvant être interprétées comme des formules sont neutralisées.

Les flags restent désactivés. Le lecteur de contexte exige une identité Auth liée explicitement et une adhésion active ; les instructions SQL vérifient à nouveau les droits au moment de l'opération. En l'absence de provenance par site, tout site historiquement associé au scope doit être autorisé pour le membre. Les rôles caisse et analyste ne lisent pas les contacts ; seuls owner et admin peuvent créer ou exporter. La migration est additive, sans reprise de données, et son rollback refuse de supprimer les sources si elles contiennent des valeurs.

## Livraison inactive

La livraison du code avec `OKADO_CRM_UI_ENABLED` et `OKADO_CRM_IMPORT_ENABLED` désactivés ne dépend pas de la reprise historique de P1-03. Les deux flags restent désactivés ; aucun ne doit être configuré ou activé par cette PR. La migration Contacts porte le numéro `20261221000000`, distinct des versions `20261220210000`, `20261220220000` et `20261220230000` de la PR #1043 ; aucune migration préexistante n'est modifiée. Une modification ultérieure du calendrier de migration doit être vérifiée contre l'historique réel du projet avant exécution.

La recette visuelle `/dev/contacts-proof` est réservée au développement et ne contient que des données fictives. Les tests des handlers réels, du repository et des fonctions SQL utilisent PGlite et une identité Auth simulée ; ils couvrent liste, fiche par identifiant, ajout, export, refus inter-site, rôle, flag et identité sans lien. Ils ne constituent pas une recette avec une session Supabase Auth réelle ni une vérification des droits du projet de production. Une instance PostgreSQL 17 locale jetable a exécuté neuf courses avec deux sessions indépendantes : suspension du membre, retrait d'autorisation d'établissement et fin d'association au scope, face à la lecture, l'export et la création. Dans chaque cas, l'opération attend la transaction de révocation puis refuse l'accès. Cela ne démontre pas toutes les courses possibles sur les modifications de configuration du scope ou une infrastructure réelle.

## Activation ultérieure

Avant toute activation, vérifier une session Auth réelle dans un environnement isolé, les permissions et associations effectives, les courses restantes et la procédure d'effacement/restauration adaptée. La reprise de données historiques nécessite séparément les garanties P1-03 ; elle ne conditionne pas la livraison inactive du code. Aucune migration ou activation en production n'est autorisée par cette PR.

## Scripts SQL

Après autorisation séparée et identification explicite du projet cible : exécuter d'abord `scripts/precheck-contacts-1044.sql` en lecture seule, qui vérifie l'historique de version, les fondations nécessaires et l'absence des objets à créer. Une divergence interrompt l'opération. La migration est `supabase/migrations/20261221000000_contacts_list_1044.sql` ; après application, `scripts/check-contacts-1044.sql` doit retourner six valeurs vraies, sans lire les fiches. Ces scripts ne constituent pas une preuve d'autorisation à les exécuter en production.

Retour arrière privilégié : flags désactivés et retour du code applicatif. Le script `supabase/rollback/20261221000000_contacts_list_1044.sql` n'est exécutable sans perte que si aucune source n'a été renseignée ; sinon conserver le schéma et préparer un retour arrière spécifique.
