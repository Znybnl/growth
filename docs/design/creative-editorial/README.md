# OKADO — Référentiel Creative Editorial V2

**Creative Editorial · V2.0 — 16 décembre 2026**  
**Point d’entrée :** [design_pongo.md](design_pongo.md)

## Livraison

Le dossier contient neuf modules actifs Markdown (point d'entrée et huit annexes), ce README, la V1 archivée à l'identique, ainsi que des références utiles : planche des neuf photos, maquette sociale, cinq SVG dont les octets correspondent exactement aux blobs de main (dashboard, cadeau V3, contacts, étapes 02 et 04), archive source des étapes et kit de logos. Les photos HD et l'archive de 43 Mo d'aperçus de jeux ne sont pas dupliquées ici. Aucun fichier applicatif n'est modifié.

## Emplacement dans le dépôt

Le référentiel actif est installé dans `docs/design/creative-editorial/`. Ce dossier conserve ensemble les modules Markdown, `archive/` et `references/` afin de préserver les liens relatifs. L'ancien point d'entrée de `docs/design/homepage-redesign/` renvoie vers cette V2 ; son audit, ses SFD, ses maquettes, ses captures et ses preuves de recette restent en place à titre historique.

L'intégration et les vérifications associées sont documentaires. Elles ne changent aucune page ni ressource utilisée par l'application et ne réalisent aucune proposition du module 08.

## Contrôles de cohérence

Vérifications documentaires effectuées sur `main` au commit `146e7ed3e8fca771f01c84174d22b218556242d7` :

- Les 36 liens Markdown relatifs du dossier V2 et les liens des anciens points d'entrée résolvent vers des fichiers présents.
- Les 25 chemins actifs recensés dans le registre existent dans le dépôt. Le JSON source contient 46 entrées, dont 40 sans `kind` et six `kind: marketing`.
- Les cinq SVG copiés dans `references/svg/` correspondent aux fichiers de `main`. Dans l'archive source des quatre étapes, les SVG 02 et 04 correspondent à `main`, tandis que les SVG 01 et 03 diffèrent. Le registre signale déjà cet écart ; les fichiers de production n'ont pas été remplacés.
- La planche photographique et la maquette sociale sont des références documentaires. Les photos HD d'origine et l'archive de 43 Mo des aperçus du catalogue restent hors de ce dossier, comme indiqué dans le registre.

Ces contrôles n'incluent pas de vérification navigateur ou de comparaison visuelle de la production.

## Lecture courante

Commencer par [design_pongo.md](design_pongo.md), suivre son routage vers le seul chapitre utile. Pour toute évolution visuelle, vérifier le code et comparer au rendu réel ; ne pas relire toute l'archive V1 par défaut.

## Réserves explicites

Les statuts et limites sont détaillés dans [08-design-decisions.md](08-design-decisions.md). Les gabarits Social Media sont spécifiés, non créés comme fichiers Canva/Figma éditables. Les références sociales ne sont pas des exports prêts à publier. Les exports de logos sont dérivés du composant existant et doivent être comparés au master avant normalisation définitive. Les fichiers SVG historiques éventuellement différents de main ne doivent pas être réimportés sans contrôle.
