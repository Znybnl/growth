# Arbitrages — modèles Okado et espace marchand

**Date :** 4 décembre 2026
**Périmètre :** prototype statique `mockup-complete` uniquement. Aucun fichier applicatif, parcours produit, déploiement ou contenu commercial n’a été modifié.

## A. Inventaire des modèles

L’inventaire croise l’union `GamePageTemplateId` avec les sélecteurs réellement présentés par le parcours guidé : le sélecteur commun, les galeries Beauté et Voyage, et les listes de thèmes saisonniers. La galerie montre les **39 modèles proposés dans ces sélecteurs**. Les images des 39 cartes proviennent du rendu existant `TemplateRenderingProof` / `CampaignLivePreview`, avec des textes et lots de démonstration explicitement signalés.

| Mécanique | Autres commerces | Beauté uniquement | Voyage uniquement | Total proposé |
|---|---:|---:|---:|---:|
| Roue de la fortune | 10 | 6 | 3 | 19 |
| Ticket à gratter | 12 | 5 | 3 | 20 |
| **Total** | **22** | **11** | **6** | **39** |

Les filtres affichent les modèles communs en plus des modèles propres à Beauté ou Voyage : 33 pour Beauté, 28 pour Voyage et 22 pour Restauration et autres commerces. « Toutes les activités » montre les 39 choix actuels.

### Roues

- **Tous secteurs (10)** : Dynamique (`classic`), Sunset Drive (`travel-sunset-drive`), Noël rose poudré (`christmas-rose`), Noël naturel (`christmas-natural`), Noël traditionnel (`christmas-traditional`), Halloween doré (`halloween-gold`), Moderne (`cocorico-wheel`), Bicolore (`cocorico-duo-wheel`), Éclat (`rose-institut`) et Signature (`restaurant-pop`).
- **Beauté (6)** : Rose poudré (`beauty-rose`), Nude & Or (`beauty-nude`), Botanical (`beauty-botanical`), Beauty Pop (`beauty-pop`), Noir & Or (`beauty-editorial`) et Beauty Tech (`beauty-tech`).
- **Voyage (3)** : Voyage élégant (`travel-elegant`), Vacances tropicales (`travel-tropical`) et Road trip (`travel-roadtrip`).

### Tickets à gratter

- **Tous secteurs (12)** : Halloween doré (`scratch-halloween-gold`), Noël rose poudré (`scratch-christmas-rose`), Noël naturel (`scratch-christmas-natural`), Noël traditionnel (`scratch-christmas-traditional`), Vert bouteille & rubans (`scratch-christmas-evergreen`), Ivoire & champagne (`scratch-christmas-champagne`), Satin noir & or (`scratch-christmas-noir-or`), Nude (`scratch-nude-classic`), Coffre néon (`scratch-vault`), Corail joyeux (`scratch-coral`), Cadeau lilas (`scratch-lilac`) et Sunset Drive (`travel-scratch-sunset-drive`).
- **Beauté (5)** : Nude Élégance (`beauty-scratch-nude`), Botanique Premium (`beauty-scratch-botanical`), Noir & Or Signature (`beauty-scratch-noir-or`), Lilas Soin Doux (`beauty-scratch-lilas`) et Corail Lumière (`beauty-scratch-corail`).
- **Voyage (3)** : Voyage élégant (`travel-scratch-elegant`), Vacances tropicales (`travel-scratch-tropical`) et Road trip (`travel-scratch-roadtrip`).

Noël rose poudré figure deux fois car le produit propose un thème distinct pour la roue et le ticket. Les filtres d’activité décrivent la disponibilité dans les sélecteurs, pas une exclusivité graphique.

### Modèles masqués des nouveaux sélecteurs

Le type produit contient 44 identifiants. Cinq ne sont pas proposés dans les sélecteurs actuels : Orbit néon (`cosmic-orbit`), Soleil pop (`sunburst-festival`), Rayons soleil (`scratch-sunburst`), Rayons rétro (`scratch-christmas-retro`) et Carte confettis (`scratch-confetti`). Cette dernière reste visible comme **exemple boutique d’une campagne existante**, conformément à l’arbitrage visuel antérieur ; elle porte un badge distinct et n’est pas comptée parmi les 39 choix de nouvelle création. Son visuel provient de la ressource marketing existante, pas d’une nouvelle illustration.

La définition statique et ses références source sont dans [`catalog.json`](mockup-complete/assets/gallery/catalog.json). La galerie conserve le défilement horizontal, ajoute des filtres par mécanique et activité, annonce le nombre de choix visibles et ouvre chaque aperçu en grand. Les mentions saisonnières restent descriptives ; aucune sélection automatique par saison n’est représentée.

## B. Arbitrages des captures de l’espace marchand

Les six visuels restent des captures de l’interface réelle issue des ressources D+. Aucun écran produit n’a été remplacé par une illustration : ils apportent une preuve plus précise des fonctions évoquées. La section affiche maintenant une mention commune « Captures Okado · données de démonstration » afin de distinguer l’interface des noms, dates et valeurs synthétiques.

| Carte | Source et traitement | Décision et justification |
|---|---|---|
| Vue d’ensemble | `vis-24-dashboard-desktop.png`, recadrée sur les quatre indicateurs et le tableau (`dashboard-overview.webp`), et `vis-24-dashboard-mobile.png`, cadrée sur l’interface étroite (`dashboard-mobile.webp`). | **Capture conservée avec deux cadrages responsives.** Le crop desktop est resserré à `left 323, top 238, width 1200, height 470` pour retirer le grand espace blanc sous le tableau et garder les indicateurs et les trois lignes de jeux. Sur mobile, la capture native en portrait garde une taille de texte lisible sans simuler une adaptation de l’interface desktop. La carte et son zoom sélectionnent le cadrage selon la largeur d’écran. Le titre de la carte donne le contexte ; les valeurs sont signalées comme démonstration. |
| Apparence | `vis-25-appearance-step-mobile.png`, crop portrait `editor-appearance-mobile.webp` dans la carte ; `vis-25-appearance-step-desktop.png` (`editor-appearance.webp`) dans le zoom de bureau. | **Capture conservée, avec une vue de carte et un détail distincts.** Le format portrait remplit la carte verticale avec le choix de modèles et l’aperçu de roue, sans réduire la preuve produit à une vignette illisible. Le zoom de bureau permet d’examiner l’écran large qui montre plusieurs modèles et l’aperçu téléphone. Sous 600 px, le zoom utilise aussi la vue mobile. Les deux vues montrent le même écran existant, sans ajouter de fonctionnalité. |
| Récompenses | `vis-26-rewards-config-complete-desktop.png`, crop complet `rewards-config.webp`. | **Capture conservée.** Elle prouve les réglages réellement visibles : répartition des chances, lots, stocks, coûts et règles de validité. Une illustration aurait masqué la densité fonctionnelle ; le zoom de la carte conserve la lecture des petits champs. |
| Supports | `vis-27-poster-generator-desktop.png`, crop `poster-builder.webp`, avec les exports A4/A5 déjà présents dans les autres étapes de la page. | **Capture conservée.** L’écran montre les modèles et leur panneau d’aperçu ; les exports déjà fournis montrent le résultat imprimable. Cette composition apporte à la fois le contrôle réel et son résultat sans ajouter d’écran. |
| Gains | `vis-28-gains-results.png`, crop `gains-status-redeem.webp` sur statut, lot, e-mail et retrait. | **Capture conservée, crop limité aux colonnes utiles.** Il montre les statuts et commandes de retrait tout en écartant les colonnes participant et adresse e-mail présentes dans la capture complète. |
| Contacts et consentements | Deux rangées issues de `vis-29-contacts-mobile.png` : consentement enregistré et absence de consentement (`consent-row-opted-in.webp`, `consent-row-no.webp`). | **Captures conservées, recadrées au champ utile.** Le diptyque montre les deux états sans exposer l’adresse e-mail. Les prénoms et l’horodatage sont des données de démonstration, comme l’indique la mention de section. |

**Remplacement par illustration : aucun.** Le tableau de bord a bénéficié d’un cadrage desktop resserré et d’un cadrage mobile natif ; les autres captures ont été conservées parce qu’elles démontrent chacune un écran existant. La galerie, elle, remplace l’ancien sous-ensemble de 11 images par des aperçus du rendu produit des 39 choix actuels ; Confetti conserve son visuel marketing existant et son statut d’exemple historique.

## Production et portée des vérifications

- `prepare-assets.mjs` a régénéré les crops statiques, dont le nouveau cadrage du tableau de bord.
- `capture-template-catalog.mjs` a exporté les 39 aperçus du rendu de jeu existant et l’exemple Confetti. Aucun nouvel actif n’a été ajouté aux sources produit.
- Le prototype reste autonome après capture : il ne charge ni API, ni moteur de jeu, ni analytique, ni e-mail. La route de rendu a été utilisée localement avec une fixture de démonstration pour produire les images.
- Cette livraison ne constitue pas une recette de l’application, une preuve CI ou une preuve de déploiement. Aucun changement de fonctionnalité produit, de direction artistique validée, de tarif ou de contenu commercial n’est inclus.
