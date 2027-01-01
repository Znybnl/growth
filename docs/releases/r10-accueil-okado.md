# Accueil Okado 2.0 — R10

Le HTML autonome validé est la référence visuelle. Ses blocs intégrés ne sont pas identiques aux fichiers CSS et JavaScript séparés. L’application reprend la composition avec ses composants, son cadre marchand et ses données serveur. Les exemples du scénario de revue sont limités à la route de développement existante.

- Les Jeux gardent leur historique et règles d’agrégation existants. Un taux sans gain est présenté sans pourcentage. Les fonctions de premier jeu, de diffusion, de stock, de retrait et de consultation restent disponibles.
- Contacts passe exclusivement par `readContactsHomeIndicators` (dépendance #1172). Son périmètre et ses droits sont vérifiés. Le rapprochement et la preuve de couverture restent chez B et C. Les valeurs inconnues restent nulles. Aucune lecture de la liste complète.
- Fidélité lit les intentions du registre, par établissement pour les opérations et au niveau du programme ou du périmètre partagé quand la carte web n’a pas de site de création. Un lien vérifié compte une fois, quel que soit le nombre de passes et d’appareils. L’onglet « Nouvelles cartes » compte les premières relations du périmètre, pas les installations Wallet.
- Les périodes du graphique laissent les indicateurs intacts. Contacts et Fidélité utilisent les jours civils clos. Jeux conserve ses limites existantes. La légende affiche les dates réellement utilisées.

Le compteur Contacts affiche « Mise à jour en cours » lorsque le lecteur signale une mutation en attente. L’accueil effectue au plus deux lectures isolées vers 1 et 3 secondes. Les lectures revérifient la session active, l’établissement et les droits. Si le compteur reste en attente au second essai, il devient temporairement indisponible et les relances s’arrêtent. Le total réapparaît après certification, y compris si certains jours restent inconnus. Le graphique conserve les jours déjà certifiés et sa période. Le délai cible de cinq secondes doit être qualifié sur le chemin complet, du producteur du certificat à la lecture par le navigateur.

Avant activation, valider la preuve de couverture Contacts avec C, les migrations de lecture #1172 et R10, et la recette de chaque type de compte. `OKADO_MERCHANT_HOME_R10_ENABLED` est désactivé par défaut. Son retrait rétablit l’accueil existant. La migration R10 est additive et peut se retirer en supprimant uniquement `public.loyalty_home_indicators_r10(text,text,text,uuid)`, après désactivation.

Pour rejouer les séries certifiées dans Chromium, fournir le JSON produit par le mode local `closed-days` du harnais PGlite via `OKADO_R10_CERTIFIED_DAYS_FIXTURE`. Le test compare les dates et chaque cellule des périodes de 7, 14 et 30 jours à trois étapes de la couverture et conserve deux captures.
