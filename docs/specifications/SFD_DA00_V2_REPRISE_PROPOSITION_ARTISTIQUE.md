# OKADO — DA-00 V2 : reprise de la proposition artistique

## 1. Décision de recette

Le travail documentaire, l'audit, le benchmark, l'inventaire des ressources et le prototype statique DA-00 sont réceptionnés.

La maquette graphique B n'est toutefois pas approuvée comme référence définitive.

Elle reste trop proche de la page candidate de la PR #909 et ne traduit pas suffisamment les ambitions artistiques de la SFD.

Poursuivre le chantier DA-00 dans l'issue #914.

Ne pas commencer DA-01 ni modifier le code applicatif.

## 2. Références

- SFD_REFONTE_GRAPHIQUE_ACCUEIL.md
- Issue #914
- PR #909
- Commit de livraison DA-00 : a62ce97
- Dossier docs/design/homepage-redesign/

Conserver tous les livrables déjà produits et versionner les nouvelles propositions séparément.

## 3. Nouvelle direction artistique

La direction B, chaleureuse et commerciale, reste pertinente pour le positionnement d'Okado, mais sa traduction graphique est trop conventionnelle.

Explorer une direction hybride D : Créativité professionnelle.

Associer :

- Typeform : compositions éditoriales et typographie expressive.
- Shopify et Square : photographie humaine et crédibilité commerciale.
- Canva : valorisation des modèles, créativité et mise en scène du produit.

Conserver le violet historique d'Okado.

Le résultat doit être distinctif, professionnel, chaleureux et ludique, sans ressembler à un template SaaS générique.

## 4. Étape 1 — Arbitrage artistique

Avant de refaire toute la page, produire de véritables compositions graphiques comparatives pour les directions A, B, C et D.

Pour chacune, fournir :

- Une proposition de Hero à 1440 px.
- Une proposition de Hero à 390 px.
- Une proposition de présentation de l'espace marchand.
- Une palette appliquée.
- Une hiérarchie typographique.
- Une signature graphique.
- Un traitement des photographies et interfaces.

Les pistes doivent être réellement différentes.

Ne pas se contenter de descriptions textuelles, de variations de couleur ou de wireframes.

Fournir un comparatif visuel accessible au propriétaire.

Soumettre cette étape à validation avant de produire une nouvelle maquette complète.

## 5. Corrections à intégrer à la future maquette approuvée

### 5.1. Header

Supprimer le bandeau promotionnel supérieur lorsqu'il répète uniquement les informations de l'essai.

Alléger la navigation.

Conserver les destinations et comportements existants.

Réduire la réassurance à une composition compacte.

### 5.2. Hero

Ne pas reproduire l'assemblage de trois cartes inclinées superposées.

Créer une véritable composition graphique avec :

- Un smartphone dominant.
- Une roue de la fortune immédiatement identifiable.
- Une affiche QR distincte.
- Une confirmation de gain compacte.
- Un motif signature reconnaissable.

Utiliser les véritables ressources Okado.

Prévoir des compositions spécifiques au desktop et au mobile.

Ne pas masquer la mécanique du jeu par la confirmation du gain.

Conserver le H1 validé.

### 5.3. Bénéfices

Appliquer la composition asymétrique prévue dans la SFD.

Créer une grande composition principale dédiée à la fidélisation et deux compositions secondaires dédiées à l'animation et à la relation client.

Produire ou préparer les visuels VIS-10, VIS-11 et VIS-12.

Ne pas remplacer cette section par trois colonnes uniquement textuelles.

### 5.4. Fonctionnement

Remplacer la grande photographie et la liste par quatre étapes illustrées.

Chaque étape doit disposer de son propre visuel :

- Éditeur de jeu.
- Affiches et QR.
- Jeu sur smartphone.
- Gain et récupération.

Préparer les ressources VIS-13 à VIS-16.

Ne pas réutiliser une photographie unique pour représenter l'ensemble du parcours.

### 5.5. Démonstration

Recomposer l'environnement graphique pour que le jeu occupe une place dominante.

Présenter trois états de maquette :

- Roue de la fortune avant participation.
- Ticket à gratter avant participation.
- Confirmation du gain et CTA contextuel.

Garantir la cohérence du secteur sélectionné, du jeu, de la récompense et de la confirmation.

Corriger l'incohérence actuelle entre le secteur Beauté sélectionné et la capture du restaurant Le Bistro.

Préserver les fonctionnalités du composant existant lors de sa future intégration.

### 5.6. Galerie

Conserver la sélection des quatre modèles et la grille de deux colonnes sur mobile.

Poursuivre l'agrandissement et la valorisation graphique des modèles.

Éviter les légendes trop petites.

### 5.7. Espace marchand

Concevoir la véritable Bento Grid de six fonctionnalités prévue dans la SFD.

Utiliser une grille explicite de 12 colonnes :

- Première rangée : tableau de bord 8 colonnes, éditeur 4 colonnes.
- Deuxième rangée : récompenses, affiches et gains, 4 colonnes chacun.
- Troisième rangée : contacts et consentements sur 12 colonnes.

Rétablir une proposition de fond prune.

Coordonner la production des cinq captures authentiques avec l'issue #910.

Ne pas inventer d'interface.

Les captures manquantes peuvent faire l'objet d'emplacements provisoires lors de l'arbitrage, mais la maquette complète définitive devra permettre d'évaluer leur véritable composition.

### 5.8. Récompenses

Présenter d'abord trois exemples de récompenses avec leurs photographies.

Présenter ensuite la bibliothèque, les coûts, les probabilités et les conditions.

Préparer VIS-30, VIS-31 et VIS-32.

### 5.9. Secteurs

Créer une direction photographique commune aux trois secteurs.

Préférer des compositions éditoriales plutôt que trois cartes blanches conventionnelles.

Conserver le principe intéressant de photographie et texte côte à côte sur mobile.

Coordonner les ressources avec l'issue #912.

### 5.10. Rentabilité et prix

Créer un véritable chapitre économique commun.

Sur desktop, placer le simulateur et l'offre tarifaire côte à côte dans un même environnement visuel.

Sur mobile, les empiler avec une transition courte.

Conserver les quatre champs, les résultats, les conditions commerciales et la localisation.

Un simple wrapper HTML autour des deux sections existantes n'est pas suffisant.

### 5.11. CTA final

Créer une conclusion graphique forte.

Utiliser :

- Un fond violet ou prune.
- Un titre de grande taille.
- Un motif signature rappelant le Hero.
- Un CTA principal contrasté.
- Une réassurance compacte.

Ne pas conserver la petite carte lavande actuelle.

## 6. Typographie et responsive

Appliquer réellement les tailles définies dans la SFD.

Corriger notamment :

- CTA principaux à 11 px sur mobile.
- Textes des fonctionnalités à 10 px.
- Libellés du simulateur à 9 px.
- Questions de FAQ trop petites.
- Légendes et informations importantes insuffisamment lisibles.

Cibler :

- Texte courant : 16 px.
- CTA principal : 16 px.
- Informations secondaires : 14 px lorsque possible.
- Zones tactiles confortables.

Ne pas chercher à réduire la hauteur de la page en miniaturisant le contenu.

Vérifier la composition aux largeurs 1440, 768, 390 et 320 px.

## 7. Ressources graphiques

Mettre à jour l'inventaire VIS-01 à VIS-38.

Identifier les ressources indispensables à la validation artistique.

En particulier :

- Les captures marchandes #910.
- Les photographies #912.
- Les motifs de marque.
- Les quatre illustrations de fonctionnement.
- Les trois photographies de récompenses.
- Les états de la démonstration.

Les issues #910 et #912, non bloquantes pour la refonte fonctionnelle de la PR #909, constituent des dépendances importantes pour la future direction artistique.

Préparer leur réalisation sans modifier l'application de production.

## 8. Exigences de recette

La recette ne doit pas se limiter :

- Au chargement des images.
- À l'absence d'erreurs JavaScript.
- À l'absence de débordement horizontal.
- À la présence de toutes les sections.

Évaluer également :

- La qualité artistique.
- La hiérarchie visuelle.
- La taille réelle des éléments.
- La cohérence des compositions.
- La lisibilité mobile.
- Le respect de la SFD.
- La différenciation par rapport à la version précédente.
- La qualité des ressources.

Fournir les captures individuelles des compositions à leur résolution native, en complément des captures pleine page.

## 9. Livrables de la prochaine intervention

Livrer prioritairement :

1. Les quatre directions artistiques comparées visuellement.
2. Les quatre propositions de Hero desktop.
3. Les quatre propositions de Hero mobile.
4. Les quatre compositions marchandes.
5. Les propositions de motifs graphiques.
6. La recommandation argumentée.
7. Le plan de production des ressources manquantes.
8. La liste des décisions à soumettre au propriétaire.

Ne pas entreprendre une nouvelle maquette complète avant l'arbitrage artistique.

## 10. Contraintes

- Conserver les acquis fonctionnels de la PR #909.
- Ne pas modifier le code applicatif.
- Ne pas inventer de fonctionnalités ou de résultats commerciaux.
- Ne pas fusionner automatiquement la PR.
- Ne pas clôturer l'issue #914.
- Ne pas engager DA-01 sans approbation explicite.

Le travail de documentation initial est conservé. Le prochain objectif est exclusivement d'obtenir une proposition artistique suffisamment ambitieuse et convaincante pour servir de référence aux développements futurs.