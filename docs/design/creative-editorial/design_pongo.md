# OKADO — Référentiel de design et identité de marque

**Creative Editorial · V2.0 — 16 décembre 2026**  
**Point d’entrée :** [design_pongo.md](design_pongo.md)

**Statut :** référentiel de travail V2, établi à partir de la V1 du 11 décembre 2026, des arbitrages propriétaire et d'une lecture ciblée de `main` le 16 décembre 2026. La validation de ce document ne vaut pas autorisation de modifier le site.
**Destinataires :** propriétaire, designers, Codex, développeurs front-end, prestataires de communication.
**Périmètre :** marque Okado, landing marketing, principes de déclinaison des pages marketing et réseaux sociaux. L’application marchande et les jeux clients conservent leurs propres systèmes fonctionnels.

## 1. Lecture impérative en une minute

- Okado est une solution de jeux marketing pour les commerces de proximité, créative, professionnelle et accessible en libre-service.
- Direction Creative Editorial : grands titres Manrope, encre prune, fonds clairs chauds, violet officiel `#6C00F6`, lilas, vert acidulé. Photographies publicitaires originales, contraste, échelle, rythme et composition asymétrique.
- Hey Pongo est une référence de méthode (qualité photographique, mise en scène produit, impact éditorial), pas un modèle à copier ni une source de fonctionnalités.
- La refonte n'est plus un projet Hero à lancer. Les PR #909 et #1006 sont fusionnées (GitHub vérifié). Préserver le socle actuel ; améliorer uniquement le périmètre explicitement demandé.
- Les largeurs de page, tailles de titres, navigation et design system actuels ne doivent pas être modifiés globalement sans arbitrage.
- Démo interactive immédiatement après le Hero. La démo marketing est simplifiée et distincte du produit réel ; jamais de vraie collecte ni d'envoi d'e-mail.
- Une seule galerie de modèles sur fond prune, sans fonds individuels ni bandes blanches parasites. 46 entrées constatées dans le JSON marketing (40 entrées non marquées marketing et 6 entrées `kind: marketing`) : nombre historique, compteur dynamique. Ne pas transformer les 6 inspirations en nouveaux modèles fonctionnels.
- L'espace marchand utilise des illustrations SVG premium, des vrais rendus de jeux et des textes HTML. Aucune fausse fonctionnalité ni résultat commercial présenté comme réel.
- Préserver les photographies récentes, les quatre SVG d'étapes et les compositions approuvées. Ne pas régénérer les ressources parce qu'une tâche touche leur section.
- Identité Okado, décor publicitaire et identité personnalisée des jeux sont trois couches distinctes.
- Le fonctionnement produit, le consentement, les événements analytiques, PostHog, les conditions commerciales et les règles métier sont des acquis hors périmètre graphique. Préserver leurs comportements ; ne pas relancer un chantier juridique ou fonctionnel à l'occasion d'une retouche visuelle.
- Aucune mise en production, fusion, clôture automatique d'issue, modification de prix ou nouvelle promesse n'est autorisée par le référentiel seul.

## 2. Sources de vérité et priorité

1. Instruction explicite la plus récente du propriétaire ; vérifier son périmètre.
2. Règles produit, sécurité, accessibilité, conditions réelles et fonctionnement en vigueur ; instructions `AGENTS.md` et guides locaux.
3. Acquis validés du présent référentiel et ressources maîtres identifiées ; état réel du code pour les valeurs CSS et comportements déjà livrés.
4. Maquette approuvée du lot courant et critères d'acceptation applicables.
5. SFD et rapports historiques pour les exigences non remplacées. L'archive V1 est en lecture seule.
6. Références externes, dont Hey Pongo : inspiration seulement.

En cas de conflit, signaler la différence ; ne pas écraser un acquis ni traiter une proposition comme validée. Un fichier importé, une capture de maquette ou une déclaration de livraison ne prouve pas à lui seul un rendu en production. Une vérification de code n'est pas une recette navigateur.

## 3. Statuts normatifs

| Statut | Signification |
|---|---|
| VALIDÉ | Arbitrage explicite du propriétaire, dans son périmètre. |
| IMPÉRATIF | Règle de réalisation à respecter ; ne pas la contourner. |
| CONSTATÉ MAIN | Présence dans le code lu à la date du relevé ; ne vaut pas validation visuelle ni vérification du déploiement. |
| EN PRODUCTION | Déploiement et rendu public effectivement contrôlés, avec preuve et date. |
| CIBLE | Direction ou valeur recommandée ; ne remplace pas automatiquement le CSS existant. |
| PROPOSITION | Piste non arbitrée ; ne pas implémenter sans instruction. |
| À VÉRIFIER | Information incomplète ou à contrôler sur le vrai dépôt / rendu. |
| HISTORIQUE | Prescription remplacée ou preuve d'une étape passée, non active. |

## 4. Sommaire de consultation ciblée

| Document | Usage |
|---|---|
| [01 — Identité de marque](01-brand-identity.md) | Logos, palette, Manrope, langage de marque |
| [02 — Design system web](02-web-design-system.md) | Grilles, composants, motifs, responsive, pages secondaires |
| [03 — Référence homepage](03-homepage-reference.md) | Composition actuelle, règles spécifiques des sections |
| [04 — Photographies et visuels](04-photography-and-visuals.md) | Familles visuelles, SVG, briefs et prompts |
| [05 — Registre des ressources](05-assets-registry.md) | Chemins réels, variantes, statut et provenance |
| [06 — Social Media](06-social-media.md) | LinkedIn, Instagram, gabarits, Reels et Stories |
| [07 — Qualité et performance](07-quality-and-performance.md) | Recette proportionnée, métriques, rapport de livraison |
| [08 — Décisions et traçabilité](08-design-decisions.md) | Arbitrages, relevé de main, propositions, historiques |
| [Archive V1](archive/design_pongo-v1-2026-12-11.md) | Historique intégral ; ne pas appliquer ses prescriptions dépassées |

### Routage Codex (économie de contexte)

| Demande | Lecture minimale après ce fichier |
|---|---|
| Remplacer une image | 03 (section concernée), 04 (famille), 05 (entrée VIS) |
| Galerie / démo | 03 (section concernée), 05 si images, 07 pour la recette |
| UI ou responsive | 02 (règle concernée), 03, 07 |
| Nouvelle page métier | 01, 02 (déclinaison), 04, 05 ; exigences de la route |
| Carrousel / publication / Reel | 01, 06, 05 (ressources utiles) |
| Performance | 07 et composant concerné ; 05 pour ressources |
| Arbitrage incertain | 08, puis section précise du document spécialisé |

Ne pas lire l'archive, les fichiers annexes ou toutes les SFD par défaut. Rechercher un titre ou un identifiant précis. Ne pas dupliquer ces règles dans chaque prompt.

## 5. Processus pour chaque lot

1. Identifier la demande, la route, le composant, la branche et le HEAD réels. Lire les instructions locales ; préserver les changements existants et fichiers non suivis.
2. Lire uniquement les modules et sections pertinents. Consulter le registre et les décisions. Réutiliser les ressources exactes.
3. Comparer avec le rendu actuel. Conserver les ancres, interactions, événements et fonctionnalités. Si un écart entre le code et un arbitrage validé existe, le signaler et corriger seulement si cela entre dans le périmètre.
4. Réaliser le changement demandé sans refonte opportuniste. Ne pas modifier d'autres sections, ni des styles globaux pour un problème local.
5. Inspecter le rendu réel, exécuter les contrôles proportionnés et les checks imposés par le dépôt (voir 07).
6. Livrer un rapport concis : périmètre, SHA, preuves avant/après, tests, limites, preview protégée si pertinente, réserves. Mettre à jour uniquement les entrées documentaires touchées.
7. Respecter les décisions propriétaire concernant la PR, le merge et le déploiement. Si la fusion publie automatiquement, l'indiquer avant autorisation.

## 6. Acquis à ne pas remettre en chantier

| Chapitre | Base à préserver |
|---|---|
| Hero | Photo humaine actuelle, vrai clipPath, halo lilas, courbe basse remontant à droite, surlignage acidulé, navigation |
| Démo | Fond violet profond, cadre stable, sélecteurs, parcours simplifié, e-mail simulé plein écran |
| Bénéfices | Trois grands visuels carrés, alternance, contenu équilibré, sans séparateurs de section |
| Quatre étapes | Quatre SVG premium, vrais textes et parcours |
| Modèles | Rail unique, fond prune continu, filtres communs, proportions homogènes |
| Marchand | Six familles en cinq compositions, SVG premium, aperçu L’Institut |
| Récompenses | Brownie, cosmétiques et bougie en photographie produit ; bibliothèque réelle |
| Secteurs | Institut lilas, restaurant rouge/inox, boutique cobalt ; liens réels |
| Conversion | Visibilité locale, simulateur, tarifs, FAQ, CTA final, footer et destinations |

La référence détaillée figure dans 03. Ne pas appliquer globalement une ancienne valeur proposée dans la V1. Pour toute évolution envisagée, voir 08.

## 7. Mise à jour du référentiel

- Une modification approuvée : mettre à jour le chapitre correspondant et, si nécessaire, le registre et le journal 08. Ne pas réécrire tous les modules.
- Une nouvelle proposition : ajouter uniquement sous PROPOSITION, avec objet et condition de validation.
- Une preuve de production : préciser URL, date, SHA si établi, méthode et limites.
- Une ressource : enregistrer le vrai chemin et son statut ; ne pas deviner de chemin ni déclarer un fichier livré s'il n'est pas présent.
- Versionner le dossier avec le code et conserver les références historiques. L'archive V1 n'est pas une instruction active.

**Emplacement actif :** `docs/design/creative-editorial/`. L'ancien point d'entrée de `docs/design/homepage-redesign/` renvoie vers cette V2. Voir [le README du référentiel](README.md) pour le périmètre documentaire de l'intégration.
