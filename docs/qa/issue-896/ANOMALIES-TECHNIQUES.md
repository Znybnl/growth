# Observations techniques de recette

## Débordement du Wizard à 1 280 px

Sur `/dev/template-rendering-proof?mode=wizard-actions-empty&template=scratch-nude-classic`, ouvrir l’étape d’identité du ticket. La largeur de la page et du corps atteint 1 304 px pour un viewport de 1 280 px, lors d’un accès direct et après redimensionnement depuis 390 px. Le comparatif avec la base `6756c96` a mesuré 24 px dans les deux versions. La navigation du Wizard réussit dans les autres fixtures de recette. Le défaut est antérieur aux corrections de #896.

## Avertissement d’hydratation dans la fixture Campagnes

L’avertissement vu dans la première recette concernait l’attribut de style inline `caret-color: transparent` sur le champ de recherche. Le code livré par Playwright masque temporairement le curseur en appliquant exactement cette propriété aux champs lors d’une capture et restaure ensuite la valeur. Ce mécanisme explique vraisemblablement l’attribut transitoire si la capture chevauche l’hydratation. La recherche GitHub n’a pas trouvé de ticket spécifique pour cet attribut. [#894](https://github.com/Znybnl/growth/issues/894) concerne une structure HTML différente, avec l’infobulle du taux de consommation.

## Échecs Playwright reproduits sur la base

La relance comparative sur `4e91511` et la branche candidate reproduit des échecs dans `travel-wheels.spec.ts` et `wizard-polish-600.spec.ts`. Les modèles Voyage présentent des écarts de couleurs Road trip, des titres d’aperçu Tropical introuvables et une surface à gratter introuvable dans l’aperçu intégré. Le scénario d’enregistrement échoue en attendant le bouton « Enregistrer le brouillon » dans la barre du Wizard. Les assertions de couleur, de disposition, de navigation et de sauvegarde ont été conservées dans #896.
