# Recette Contacts B2

La [démo locale](http://127.0.0.1:3191/dev/contacts-sql-1091) ouvre une base SQL fictive par session. Les modifications restent visibles après rechargement. **Réinitialiser mes données fictives** recrée les exemples de cette session.

La démo accepte six sessions locales. Quand la limite est atteinte, elle peut libérer la plus ancienne session inactive depuis plus de vingt minutes.

| Parcours | Essai |
| --- | --- |
| Ancien prénom | Rechercher **Jean-Pierre**. Ouvrir Jean et retrouver les prénoms d’origine, les participations et le gain. |
| Création | Ajouter **elise.exemple@example.test**, prénom Élise, nom Lefèvre. Vérifier la fiche après enregistrement, puis rechercher Lefèvre. Tenter un deuxième ajout avec la même adresse pour ouvrir la fiche existante. |
| Groupe mixte | Ajouter manuellement **person@example.test**. Rechercher Jean-Pierre et vérifier les deux sources dans un contact. Modifier le prénom ou le nom et vérifier que l’adresse e-mail est en lecture seule. Retrouver les deux sources et les participations sous la même adresse. |
| Jeu seul | Rechercher Inès. Vérifier le détail en lecture seule et l’accès à l’ajout manuel. |
| Carte seule | Sélectionner la source Carte de fidélité et rechercher **louise.robert@example.test**. Vérifier les 3 tampons sur 10, la récompense utilisée lors d’un cycle précédent et la lecture seule. Restreindre la carte via **Actions de recette**, puis vérifier que la recherche et l’ancien lien cessent de la restituer. |
| Jeu, contact et carte | Rechercher Camille Martin. La fiche doit afficher trois sources, 7 tampons sur 10 et les courriels fictifs attestés dans l’historique. Ajouter un tampon depuis **Actions de recette**. Le cycle conserve son seuil de 10 et sa récompense, même si le programme courant a un seuil de 12. |
| Recherche, retour et export | Filtrer, changer de page, ouvrir au clavier et revenir à la liste. Vérifier le focus, les filtres et l’exactitude du CSV exporté. |
| Effacement et couverture | Rechercher **efface@example.test**, puis simuler une couverture historique manquante. Vérifier le signalement de la lecture partielle, l’accès aux ajouts manuels admissibles et l’indisponibilité de l’export unifié. |

La liste et l’export utilisent les groupes de jeu et CRM persistants lorsque leurs contrôles de cohérence passent. Les cartes proviennent des liens et du registre Fidélité déjà persistants. Les opérations du cycle et les éventuels retraits sont vérifiés dans ce registre. Une adresse commune peut regrouper des faits de jeu et des coordonnées manuelles. Le rattachement d’une carte repose sur un lien d’identité vérifié.

L’historique affiche les envois horodatés et les événements de livraison enregistrés. Les corrections de tampons et la date d’attribution d’un gain sont uniquement affichables si une source métier les atteste. L’attribution d’un gain apparaît avec sa participation et son retrait est daté lorsqu’il est enregistré.

Les contrôles CI utilisent une base dédiée sur le service PostgreSQL existant. Les mesures de disponibilité navigateur incluent l’attente de la file pour le jeu et les changements CRM. La progression d’une carte est relue depuis le registre après le tampon. Les performances sont mesurées sur des données synthétiques, avec des sessions PostgreSQL distinctes et chaudes, en conservant le cache partagé du runner.

La mise en service nécessite les garanties opérationnelles d’effacement et de restauration des chantiers #1098, #1099 et #1100. Les contrôles synthétiques restent limités à leurs bases de recette. Voir la [recette intégrée et les conditions de réouverture](releases/contacts-b2-recovery-1098-1100.md).
