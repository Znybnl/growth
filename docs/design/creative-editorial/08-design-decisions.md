# OKADO — Décisions, arbitrages et traçabilité

**Creative Editorial · V2.0 — 16 décembre 2026**  
**Point d’entrée :** [design_pongo.md](design_pongo.md)

## 1. Historique et statut des références

| Date / étape | Décision ou preuve | Statut |
|---|---|---|
| Avant le 11/12/2026 | D+ et SFD historiques : base fonctionnelle, inventaire VIS-01–38 | HISTORIQUE pour l'identité ; conserver les exigences non remplacées |
| 11/12/2026 | V1 de `design_pongo.md` : Creative Editorial, Manrope, Hero humain, conservation du header | HISTORIQUE pour les consignes de lancement ; principes pérennes conservés dans V2 |
| PR #909 | Refonte par lots A–D, corrections Hero/clipPath, démo sous Hero, galerie, espace marchand, récompenses, conversion | Fusion confirmée dans GitHub le 16/12/2026 |
| PR #909, dernière réception rapportée | Head `6fa7fe6`, code `18076b8`, 302 E2E réussis, 74 exclusions, aucun échec ; Quality Gate 4/4 ; réserve mobile | HISTORIQUE : preuve rapportée, pas le head final réel de merge ni les scores actuels |
| PR #1006 | Finitions visuelles : bénéfices, étapes, photos récompenses et secteurs, galerie unique enrichie et démo simplifiée | Fusion confirmée dans GitHub le 16/12/2026 |
| 15–16/12/2026 | Kit logos et campagne LinkedIn L’Institut, signature en haut à gauche | Direction visuelle retenue ; master vectoriel et QR/écran finaux à vérifier |
| 16/12/2026 | Recommandations de charte Social Media et audit de documentation ; demande propriétaire de produire la V2 | VALIDÉ pour rédaction documentaire ; propositions d'implémentation distinctes |

## 2. Arbitrages actifs à protéger

| ID | Décision | Statut / portée | Document |
|---|---|---|---|
| CE-01 | Direction Creative Editorial inspirée de Hey Pongo ; identité originale, Manrope | VALIDÉ | 01 |
| CE-02 | Pas de remise en cause globale du design system, largeurs ou tailles de titres | VALIDÉ | 02 |
| CE-03 | Hero : vrai clipPath, halo lilas, bas courbe remontant à droite, angles droits et photo actuelle | VALIDÉ ; code confirmé | 03 §1 |
| CE-04 | Démonstration interactive immédiatement sous Hero, pas de découverte statique redondante | VALIDÉ ; ordre confirmé | 03 §2 |
| CE-05 | Bénéfices : grands carrés, alternance, pas de séparateurs ; nouvelles photos | VALIDÉ ; références et ratio constatés | 03 §3, 05 |
| CE-06 | Quatre SVG premium à la place des illustrations enfantines | VALIDÉ ; fichiers récupérés | 03 §4, 05 |
| CE-07 | Tous les aperçus dans une même galerie ; pas de rail inspirations séparé | VALIDÉ ; code confirmé | 03 §5 |
| CE-08 | Galerie transparente sur fond prune ; pas de fonds individuels ou bandes blanches parasites ; cadres homogènes | VALIDÉ ; transparence et ratio CSS constatés ; visuel à retester si modifié | 03 §5 |
| CE-09 | Filtres 390 côte à côte, 320 empilés | VALIDÉ ; media queries constatées, comportement à vérifier au navigateur | 03 §5 |
| CE-10 | Dashboard SVG premium sur `#D9EF98`, menu et fenêtre superposée, sans quadrillage/mention « Indicateurs illustratifs » | VALIDÉ ; SVG identique vérifié | 03 §6, 05 |
| CE-11 | L’Institut dans Personnalisation et Supports ; Maison Sépia conservée comme affiche | VALIDÉ ; code confirmé | 03 §6 |
| CE-12 | Récompenses SVG V3 : cadeau contrasté ; Contacts SVG | VALIDÉ pour ressources ; blobs identiques vérifiés | 03 §6, 05 |
| CE-13 | Récompenses : trois natures mortes colorées ; secteurs : trois architectures contemporaines | VALIDÉ ; chemins constatés | 03 §7–8, 04, 05 |
| CE-14 | Démo : pas de scroll horizontal, texte explicatif supprimé, Camille et email readOnly, CTA courts et e-mail plein écran | VALIDÉ ; certains libellés et champs confirmés ; recette navigateur distincte | 03 §2 |
| CE-15 | Ne pas transformer la refonte visuelle en chantier juridique ; conserver fonctionnement, consentement et PostHog | VALIDÉ | 07 |
| CE-16 | Performance mobile : identifier les axes et optimiser séparément, sans dégrader les acquis | VALIDÉ comme chantier distinct ; objectifs et réserve dans 07 | 07 |
| CE-17 | Campagne L’Institut : fond lilas, socle violet, vrai écran, affiche, QR visible, signature Okado haut gauche | Direction retenue ; intégration des vrais éléments et vérification avant diffusion | 04, 06 |
| CE-18 | Nouveau référentiel modulaire et archive V1 ; ne pas relancer refonte globale | VALIDÉ pour la documentation | design_pongo.md |

## 3. Propositions — ne pas implémenter sans instruction propriétaire

| Priorité indicative | Piste | Critère de résultat |
|---|---|---|
| P1 | Moderniser la mise en scène Visibilité locale | Visuel publicitaire lisible, fiche stylisée et fenêtre flottante, aucun résultat ou avis fictif ; d'abord inspecter le SVG actuel |
| P1 | Finir la disposition des quatre étapes | Garder les quatre SVG ; retirer légendes redondantes et intégrer numéros si approuvé ; équilibrer les descriptions sans perdre les modalités de retrait |
| P1 | CTA à la fin de la démo | Mettre en valeur une action de conversion existante ou autoriser une nouvelle composition ; pas de doublon ni de nouvelle collecte |
| P1 | Mieux valoriser les tarifs | Tester un bloc plus affirmé, conserver simulateur, prix localisés et conditions ; pas de modification tarifaire |
| P2 | Affiner l'espace marchand | Plus de profondeur et de différence d'échelle ; garder six familles, ressources et fonctionnalités |
| P2 | Sélectionner les premiers modèles visibles | Équilibre beauté/restauration/ticket et modèle audacieux, sans supprimer ni dupliquer les entrées |
| P2 | Accents typographiques ponctuels | Tester quelques grands titres avec accent violet ; préserver H1 et surlignage validés sans accord distinct |
| P2 | Rééquilibrer le rythme éditorial | Étudier capture pleine page, espaces entre sections et juxtaposition des deux triptyques ; pas de changement global des largeurs |
| P2 | H2 bénéfices | « Un moment de jeu. Des opportunités qui durent. » ; formulation à valider, ne pas réutiliser le H1 |
| P2 | Harmoniser pages secondaires | Route par route selon 02 ; pages métiers et fonctionnalités, aucune refonte du back-office |
| P3 | Alléger la bibliothèque récompenses | Faire ressortir idées de cadeaux, paramètres toujours disponibles et lisibles |
| P3 | Photo du Hero à terme | Seulement si un audit du rendu actuel et un arbitrage concluent à un besoin ; conserver photo jusque-là |
| P3 | Preuves sociales authentiques | Témoignages et résultats réels, autorisés et vérifiables ; jamais de contenu fictif |
| P3 | Harmoniser les destinations métiers | Seulement si les pages correspondantes existent et sont approuvées ; conserver la démo boutique sinon |
| Social | Gabarits Canva/Figma, neuf posts, transition du feed | Charte 06 ; fichiers éditables et publication à réaliser dans un lot distinct |

Priorités qualitatives, non impact mesuré sur la conversion. Ce tableau n'est ni une liste d'issues déjà créées ni une autorisation de travail. Le propriétaire arbitre les lots.

## 4. Relevé GitHub en lecture seule — 16 décembre 2026

Dépôt [`Znybnl/growth`](https://github.com/Znybnl/growth), branche `main`. Les éléments ci-dessous ont été lus par le connecteur GitHub. Les SHA de fichiers sont des **SHA de blobs**, pas un HEAD de branche ni des preuves de déploiement. La branche pouvant évoluer, relever le vrai commit de départ avant intervention.

| PR | État confirmé | Dernier head de PR lu | Merge commit |
|---|---|---|---|
| [#909](https://github.com/Znybnl/growth/pull/909) | Fusionnée | `a28756dea5483df95b4ece82aa234fa56bf97282` | `4e8a056c824dcffc6457bec085e1699a588bdf93` |
| [#1006](https://github.com/Znybnl/growth/pull/1006) | Fusionnée | `8793911f9f7e4f2bc7c3688eaf8f08856ff7d463` | `146e7ed3e8fca771f01c84174d22b218556242d7` |

| Fichier sous `apps/landing-page/` | Blob lu |
|---|---|
| [`src/app/page.tsx`](https://github.com/Znybnl/growth/blob/main/apps/landing-page/src/app/page.tsx) | `b4f33e4f6a0a57dbd0f2e8c606b81c07fb2b495c` |
| [`src/components/marketing/home-showcase.tsx`](https://github.com/Znybnl/growth/blob/main/apps/landing-page/src/components/marketing/home-showcase.tsx) | `622f9ab271260e3a640243241540e4acd1b5a467` |
| [`src/components/marketing/showcase.module.css`](https://github.com/Znybnl/growth/blob/main/apps/landing-page/src/components/marketing/showcase.module.css) | `bbf2d9d34abf8e634e1d845fb99bc8bf563703b2` |
| [`src/components/marketing/template-gallery.tsx`](https://github.com/Znybnl/growth/blob/main/apps/landing-page/src/components/marketing/template-gallery.tsx) | `195f94c58c30971f0d5527c718bac030d8059815` |
| [`src/lib/homepage-template-catalog.json`](https://github.com/Znybnl/growth/blob/main/apps/landing-page/src/lib/homepage-template-catalog.json) | `f6db0aa99a4f85057fc9bffbfcb68e5193bd3c17` |
| [`src/components/marketing/demo-explorer.tsx`](https://github.com/Znybnl/growth/blob/main/apps/landing-page/src/components/marketing/demo-explorer.tsx) | `6c8d6edd28777783d42dea3e386e674fc86f04e0` |
| [`src/components/marketing/landing-demo.tsx`](https://github.com/Znybnl/growth/blob/main/apps/landing-page/src/components/marketing/landing-demo.tsx) | `e742e0cbb151e3816fbbb767dc990591cfe8e7fe` |
| `src/components/marketing/landing-demo.module.css` | `17f60f6f79a84b6f0e88ad78500428429d3a86d0` |
| [`src/components/marketing/gift-suggestions.tsx`](https://github.com/Znybnl/growth/blob/main/apps/landing-page/src/components/marketing/gift-suggestions.tsx) | `b681dae08a3990a1f76847b83e630d874231eb2b` |
| [`src/components/marketing/brand-mark.tsx`](https://github.com/Znybnl/growth/blob/main/apps/landing-page/src/components/marketing/brand-mark.tsx) | `54ee1f432940f48a7931cc80e17875e0a6fe5495` |
| `src/app/dplus-foundations.css` | `d259b2f05260261b7f0d4935151863dcc0d62012` |

Voir 05 pour les SHA des SVG. Les imports de photographies et des aperçus ont été identifiés dans le code ; le registre n'atteste pas l'égalité binaire de toutes les photos avec les sources locales. Le fichier supposé `reward-examples.tsx` n'existe pas au chemin testé ; le composant réellement référencé est `gift-suggestions.tsx`. Ne pas utiliser l'ancien chemin.

**Limites de la V2 :** pas de nouveau rendu navigateur, de contrôle des CSS calculés, de vérification du déploiement public exact, de benchmark Lighthouse, de nouvelle recette interactive ni de test exhaustif du catalogue fonctionnel. Pas de modification Git, de merge, de changement applicatif, de publication sociale ou d'action sur les issues. Les anciennes preuves de livraison ne sont pas présentées comme des contrôles du 16/12. Les liens `main` sont mobiles ; les SHA de blobs identifient les lectures effectuées. Vérifier les règles du dépôt avant intégration.

## 5. Sources historiques et externes

- [Archive de la V1](archive/design_pongo-v1-2026-12-11.md), copie intacte du fichier joint de 1 365 lignes mesurées par `wc -l` (1 366 lignes selon le lecteur de fichiers).
- SFD historiques : `docs/specifications/SFD_REFONTE_GRAPHIQUE_ACCUEIL.md`, `docs/specifications/SFD_DA00_DPLUS_ARBITRAGE.md`, ressources D+ sous `docs/design/homepage-redesign/d-plus/mockup-complete/` ; chemins historiques à confirmer avant réutilisation.
- [Rapport final de la PR #909](https://github.com/Znybnl/growth/blob/6fa7fe6ca82ba9f7f14a7f9bad7ee6b2f653003d/CREATIVE-EDITORIAL-FINAL-REPORT.md), lien de livraison rapporté ; références de lots A–D et captures dans l'historique de PR. Ne pas faire d'un ancien SHA le head courant.
- [Issue #954](https://github.com/Znybnl/growth/issues/954) : performance mobile ; objectifs précis à relire avant traitement. Le statut actuel des issues de suivi n'a pas été vérifié dans ce travail documentaire.
- [Okado](https://www.okado.app/), [Hey Pongo](https://www.heypongo.com/), [Jeux concours](https://www.heypongo.com/jeu-concours-restaurant). Les observations et références Pongo proviennent de la V1 et des échanges ; pas de nouvelle comparaison navigateur le 16/12. Ne pas intégrer les ressources du concurrent.
- Sources jointes : photos, archives SVG, kit logos, catalogue d'aperçus, maquette de campagne. Planche et copies ciblées dans `references/` ; provenance détaillée en 05.

## 6. Format d'une nouvelle décision

```markdown
### CE-XX — [titre]
- Date / propriétaire : …
- Statut : PROPOSITION / VALIDÉ / CONSTATÉ MAIN / EN PRODUCTION / HISTORIQUE
- Périmètre : route, composant, ressource
- Décision : …
- Éléments à préserver : …
- Remplace : ancienne décision éventuelle
- Preuve : lien vers arbitrage, capture ou rapport ; SHA et méthode si publié
- Limites / prochaine vérification : …
- Modules à actualiser : …
```

Ne jamais marquer une idée comme validée sur la seule foi d'une recommandation de ChatGPT ou d'une déclaration non vérifiée de Codex.
