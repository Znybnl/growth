# Regroupement de présentation Jeu et Fidélité

Le lecteur pilote affiche une seule ligne lorsque des faits Jeux ou CRM manuel et une carte Fidélité autonome, tous autorisés pour le même établissement, correspondent à la même adresse selon le normaliseur Contacts existant. Les filtres, la recherche, la pagination et les compteurs lisent ce groupe. La fiche conserve les faits et la provenance de chaque source. Une adresse non regroupable ou une carte sans groupe standard admissible garde sa fiche. Les anciennes ancres de carte restent utilisables avec leurs droits propres.

La migration remplace deux lecteurs. Elle ne modifie aucun contact, lien d’identité, fait de jeu, tampon, récompense ou consentement. Les restrictions et effacements restent évalués avant toute présentation. Les liens établis par la Fidélité conservent leur chemin existant. Le lecteur Contacts standard et Résultats gardent leurs propres périmètres.

## Ordre de livraison

1. Vérifier la PR dédiée et appliquer la [migration](../../supabase/migrations/20270102120000_contacts_loyalty_presentation_groups.sql) après autorisation. Vérifier une participation et une carte autonome à la même adresse dans Boutique Démo, les onglets Jeux et Fidélité, le compteur à un groupe et la carte autonome sans participation. Une recherche de l’ancien prénom doit retrouver le groupe dans le filtre Fidélité si la carte est accessible.
2. Livrer R10 séparément. Le [candidat R10 #1176](https://github.com/Znybnl/growth/pull/1176) reprend la même clé de regroupement pour le stock multisource et la plus ancienne collecte admissible connue, même hors de la fenêtre affichée. Les jours inconnus restent sans nombre. Les versions multisources changent pour forcer une relecture des chiffres, et les versions standard restent distinctes. Activer les indicateurs seulement lorsque les deux lecteurs compatibles sont présents.
3. En cas de retour, suspendre les indicateurs Contacts R10 concernés avant d’exécuter le [retour SQL](../../supabase/rollback/20270102120000_contacts_loyalty_presentation_groups.sql). Le retour restaure les anciens lecteurs et ne supprime aucune donnée.

## Vérification

Le Quality Gate exerce le regroupement dans les tests Contacts, le runner PostgreSQL natif et les mesures de volume existantes. Les jeux de données fictifs couvrent le total avant pagination, la provenance, l’historique des deux sources, les droits Fidélité, l’isolation des établissements et l’effacement. Le retour suivi d’une réinstallation a été exécuté sur PostgreSQL 17 isolé. Le SHA de la branche R10 et son pack SQL restent suivis dans #1176.
