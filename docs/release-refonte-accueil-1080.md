# Refonte accueil — écarts à arbitrer (#1080)

Cette proposition reprend l’ordre, la palette, les photographies et les grands principes de composition de la maquette. La vérification est en cours : ne pas fusionner ni déployer avant correction et passage des tests.

## Différences avec la maquette

- **Hero et démonstration :** le moteur de démonstration existant est conservé, avec les six combinaisons métier/mécanique, ses étapes, son accessibilité et les cadeaux réellement simulés. La maquette montre trois jeux et des lots prédéfinis ; l’habillage du téléphone, ses modèles et les commandes diffèrent. Les scènes utilisent les images du dépôt, mais pas les variantes responsive ni le préchargement proposés dans l’archive.
- **Repères :** les trois repères existants sont conservés. La maquette en montre quatre, dont un prix français et un compteur de modèles ; le tarif reste localisé dans sa section.
- **Étapes :** les quatre panneaux utilisent les contenus du produit et trois photos de la maquette. Le premier conserve l’illustration de l’éditeur existante. Les panneaux ne s’empilent pas au défilement.
- **Avis Google :** le panneau reprend le plan mais conserve une illustration existante, le libellé et la mention d’indépendance validés. Il ne présente pas le parcours fictif de la maquette. Les règles et le paramétrage du jeu ne changent pas.
- **Cadeaux :** les trois photos et exemples reprennent les données existantes ; les conditions complètes et la bibliothèque interactive sont conservées sous les cartes. Les textes et les espacements diffèrent de la maquette.
- **Modèles :** le catalogue complet et les filtres existants restent accessibles, avec une présentation sombre et des téléphones légèrement inclinés. Il ne s’agit pas de l’éventail limité à neuf modèles.
- **Espace marchand :** les illustrations et tous les éléments informatifs existants restent présents dans une mosaïque ; les quatre tuiles simplifiées et les écrans fictifs de la maquette ne sont pas repris à l’identique.
- **Tarif et FAQ :** calculateur, tarification localisée et quinze questions existantes restent disponibles. La FAQ n’est pas repliée après sept questions ; le simulateur et le tarif gardent les informations et contrôles existants.
- **Appel final :** la roue de l’archive et une composition centrée sont utilisées ; les proportions et les boutons ne sont pas identiques à la maquette.
- **Mesure :** les événements existants sont conservés. Les nouveaux noms d’événements proposés dans l’archive ne sont pas ajoutés ; la barre mobile utilise l’événement d’inscription existant avec l’emplacement `mobile_bar`.
- **Navigation et cookies :** composants partagés existants conservés. La barre mobile se masque lorsque la fenêtre de consentement est ouverte ou que les sections de tarif et d’appel final sont visibles.

## Vérification

Le lint et le build de l’application passent. Une campagne Playwright desktop sur les tests `homepage*.spec.ts` a obtenu 18 succès, 11 échecs et un test ignoré. Plusieurs échecs concernent des attentes de l’ancienne présentation, mais ils ne sont pas tous analysés. Les tests adaptés et les contrôles visuels complets aux largeurs demandées restent à terminer. Aucun contrôle n’a été désactivé pour masquer ces échecs.
