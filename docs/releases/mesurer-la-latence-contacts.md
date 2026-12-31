# Mesurer la latence de Contacts en production

Le test de référence utilise la liste de Boutique Démo et le déploiement qui sert réellement `app.okado.app`. Consigner son commit, son identifiant et la région des fonctions. Utiliser un compte déjà habilité. Ouvrir la liste, chercher un terme fictif, ouvrir une fiche, revenir à la liste puis revenir depuis Mes jeux. Garder les mêmes droits, filtres, volumes et paramètres de navigation lors d’une comparaison entre régions.

## Mesures navigateur

- Séparer l’ouverture de la page, la recherche et le retour après navigation. Chronométrer la première confirmation visuelle et le moment où la liste est utilisable. Relever le premier octet et le nombre de requêtes Contacts pour chaque action.
- Effectuer deux passages de chauffe puis viser 30 répétitions par parcours. Publier le nombre d’observations, la médiane, le P95 et les erreurs. Garder les premiers appels observés en dehors des percentiles à chaud. Employer la mention « démarrage à froid » uniquement si Vercel confirme ce type de démarrage.
- Vérifier que la recherche reste en dehors de l’URL. Les traces de recette ne doivent comporter ni adresse e-mail, ni texte de recherche, ni identifiant client, ni cookie.

## Lecture des traces serveur

Limiter les événements existants `server_stage_completed` au déploiement et à sa région. Rapprocher les étapes du même appel en mémoire, puis conserver uniquement les agrégats. Inclure les validations Auth, la résolution du contexte marchand et de l’établissement, les contrôles d’accès Contacts et Fidélité, les appels RPC et la durée serveur de la page ou de la recherche.

`contacts.read` comprend des étapes de droits et les appels RPC. `auth.context` comprend plusieurs lectures liées au compte. Certains contrôles s’exécutent en parallèle. Examiner les durées et leur recouvrement par appel avant de comparer deux régions. Sans séparation fournie par le prestataire, la durée RPC regroupe la latence réseau et le traitement Supabase. Un appel sans session et sa redirection mesurent uniquement l’accès anonyme.

La recette de disponibilité peut couvrir les écrans de Fidélité, des statistiques et de la caisse avec une session habilitée. Les actions de jeu et de caisse qui écrivent des données se mesurent avec les scénarios fictifs déjà approuvés.
