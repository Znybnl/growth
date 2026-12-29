# Voir une carte Google Wallet existante

Le bouton « Voir dans Google Wallet » est proposé après chargement de la carte web uniquement si Google indique qu'au moins un compte a enregistré l'objet associé. « Ajouter à Google Wallet » reste disponible : le compte Google actif peut être différent, ou la carte avoir été supprimée. Un état indisponible, une erreur, une réponse inattendue ou un délai dépassé conserve le bouton d'ajout et la carte web. Le statut est rafraîchi au retour sur la page. Apple Wallet reste indépendant.

La lecture du statut est asynchrone et n'attend pas l'API Google pour rendre la carte web. La requête fournisseur est bornée à 1,5 seconde ; les appels de vérification de session/base peuvent avoir leur propre latence, mais ne bloquent pas le rendu. Le serveur lit uniquement `hasUsers` avec un appel GET, ne journalise pas la réponse et recontrôle l'association après cet appel. L'indicateur Google ne prouve pas l'identité du compte actif.

## Migration et retour arrière — aucune opération autorisée par ce document

La table d'associations est privée. La fonction existante de récupération de matériel peut créer une carte : elle ne doit pas servir à la détection. La migration additive `20261226130000_google_wallet_view_lookup.sql` ajoute donc une lecture limitée à une session, un workspace, un scope et un programme, avec les contrôles Wallet existants et sans création ni modification de données. Le rôle service seul peut l'appeler ; les rôles publics ne peuvent pas accéder directement au registre. Le badge français officiel est un fichier statique, sans nouvelle variable d'environnement.

Après validation du propriétaire et vérification de la cible, exécuter `scripts/precheck-google-wallet-view-lookup.sql`, contrôler toutes les colonnes, appliquer la migration, puis exécuter `scripts/check-google-wallet-view-lookup.sql`. Stopper sur toute erreur. Tenir compte de l'historique des migrations SQL appliquées manuellement, sans rejouer les migrations existantes. Une sauvegarde et un plan de retour arrière suivent la procédure Supabase habituelle.

Pour un retour arrière autorisé, retirer d'abord l'appel applicatif ou laisser son repli neutre gérer l'absence de fonction, puis exécuter `supabase/rollback/20261226130000_google_wallet_view_lookup.sql`. Ce retrait ne supprime aucune association, carte ou récompense ; il ne valide pas les flags Vercel.

## Validation

`npm run test:google-wallet -w @okado/web-app` inclut les tests SQL isolés, l'isolation des sessions, la révocation, l'absence de création lors d'une lecture, le délai fournisseur et la validation des réponses. Le test navigateur `e2e/loyalty-card-1058.spec.ts` couvre l'état inconnu, la carte enregistrée, le retour après suppression, la disponibilité du bouton d'ajout et d'Apple Wallet, l'affichage non bloquant et les captures à 1280 × 720 et mobile. Les assertions ne remplacent pas l'inspection des captures ni la recette réelle Android.
