# OKADO — Creative Editorial — Recette globale avant publication

**Date de recette :** 14 décembre 2026
**PR :** [#909](https://github.com/Znybnl/growth/pull/909) — ouverte, non fusionnée
**SHA applicatif soumis à la recette :** `db1083f85efc5f4320b3f79c0a066cac7208a608`
**Branche PR :** `codex/issue-908-homepage`
**Production contrôlée :** `849ef317189961bc68321503b4db3c70e6ee7975`
**Main réconcilié :** `d8a4d90ee009db4659165c4a5c142f9543561055`

## Synthèse

La direction Creative Editorial et les parcours produit restent conformes aux maquettes et arbitrages des lots Hero et A à D. Le simulateur garde ses formules et paramètres. Les captures finales couvrent neuf formats; les quatre jobs du Quality Gate et les 376 cas de la suite E2E (302 réussites, 74 exclusions prévues, 0 échec) sont achevés sur le candidat `db1083f`. La préversion vérifiée répond 200, conserve l’accès protégé et l’en-tête `X-Robots-Tag: noindex`.

La comparaison Lighthouse stable montre une amélioration par rapport à la version Creative Editorial précédant l’optimisation et une régression mobile qui subsiste face à la production : score médian 93 contre 95, LCP 3,02 s contre 2,83 s, transfert 515,2 Ko contre 382,3 Ko. L’objectif de score médian 90 est atteint, mais le LCP cible de 2,5 s et le transfert initial cible de 450 Ko ne le sont pas. Cette réserve est documentée et soumise à l’arbitrage propriétaire; aucun rendu ou comportement produit n’a été sacrifié pour Lighthouse. La simulation de rentabilité reste paramétrée au tarif France pour les visites Canada; aucune règle commerciale n’a été modifiée sans arbitrage.

Aucune fusion, activation d’auto-merge, publication en production, clôture d’issue, modification de la PR #996 ni modification de la direction artistique n’a été effectuée.
## Lots et périmètre réceptionnés

- **Hero et lot A :** photographie approuvée, masque organique et halo conservés; H1, actions, démonstration interactive et six parcours secteur/mécanique validés. La démonstration reste isolée, sans participation réelle ni envoi d’e-mail.
- **Lot B :** 40 vrais modèles, filtres croisés, cadres smartphone, navigation tactile/clavier, compteur et aperçus conservés; la vitrine Creative Editorial et l’illustration vectorielle du tableau de bord gardent leur distinction avec la véritable capture produit.
- **Lot C :** espace marchand, récompenses, VIS-30/31/32, visuels de secteurs VIS-33/34/35 et visibilité locale préservés. Les avis Google sont facultatifs et indépendants du jeu et des gains; le consentement marketing est facultatif.
- **Lot D :** `BreakEven`, `LocalizedPrice`, FAQ, CTA final et footer sont conservés. Le résultat calculé est hiérarchisé sans changer sa formule, les valeurs initiales, les bornes ou les quatre champs numériques.
- **Dernière finition :** les 165 règles/sélecteurs de module CSS confirmés inutilisés ont été retirés. `showcase.module.css` a perdu 14 124 octets de source (120 475 → 106 351). Le benchmark mesure séparément les octets CSS effectivement transférés; ce nettoyage de source ne sera pas présenté comme un gain runtime si la comparaison ne le confirme pas.

## Réconciliation avec main et retour arrière

La branche a intégré `main` `d8a4d90` par le merge commit `677f47f`; la simulation fraîche `git merge-tree --write-tree origin/main HEAD` contre `db1083f` ne trouve aucun conflit (arbre `fe75f4c0c1e866f95df67bac7aa8cd466007394c`). Les conflits historiques concernaient `apps/web-app/e2e/fixtures/template-rendering.tsx` et `apps/web-app/src/app/dev/template-rendering-proof/page.tsx`; ils ont été résolus en conciliant les deux sources, et non par sélection aveugle d’une branche. Main intégrait depuis la dernière simulation le chantier marchand #1003 (29 fichiers, 1 175 insertions et 416 suppressions), notamment le catalogue canonique `template-gallery-catalog.ts`; il est conservé. Les contrôles ont gardé `brand`, `darkenPercent`, les thèmes Beauté et `catalog-mobile`. Le diff runtime/test actuel face à main se limite à quatre fichiers: `apps/web-app/e2e/fixtures/template-rendering.tsx`, `apps/web-app/src/app/dev/template-rendering-proof/page.tsx`, `apps/web-app/e2e/marketing-product-captures.spec.ts` et `apps/web-app/src/lib/analytics-consent.test.mjs`. Ces adaptations réconcilient les preuves de rendu, la disponibilité des templates et les scénarios consentement; aucun code runtime marchand ni fichier de migration Supabase n’est modifié par ce delta.

La branche de sauvegarde avant l’intégration des changements de main reste `codex/issue-908-homepage-pre-1003-20261214` (`d47548f594b10f9477e4f277a9c7f87de840d746`). DOMPurify 3.5.1 de main reste intégré; PostHog n’a pas été mis à jour. Le chantier d’audit npm/sécurité #916 reste séparé et ouvert; aucun audit n’a été désactivé.

**Retour arrière proposé, non exécuté :** après une éventuelle fusion squash autorisée, créer un commit `git revert <sha-du-commit-squash-de-la-PR-909>` sur le `main` alors courant. Ne pas revert le merge de main `d8a4d90` ni utiliser reset/force-push : le revert squash retire le delta complet de #909 sans annuler les correctifs de sécurité et évolutions marchandes indépendantes. Après ce revert, contrôler la homepage et ses routes, canonical/robots/sitemap, inscriptions, analytics/consentement, parcours marchands et SHA effectivement déployé.

Dépendances : `axe-core` est réservée aux tests; aucune dépendance runtime de landing n’a été ajoutée dans ce lot final. Les quatre fichiers de preuve/dev cités dans l’historique de l’issue #1002 ne modifient pas le runtime marchand. L’issue #1002 reste ouverte.

## Performance — protocole et résultats Lighthouse

Le benchmark DA-14 est exécuté sur GitHub Actions Ubuntu 24.04, Node 22.23.5, Chrome for Testing 152.0.7977.82 et Lighthouse 13.4.1. Les trois cibles sont construites depuis leurs propres révisions et lockfiles, avec caches npm isolés, builds Next vierges, profil Chrome frais par audit, stockage réinitialisé et sans chevauchement avec un autre build/test/capture. L’ordre des trois cibles alterne par passage; les profils mobile et desktop alternent par passage. Chaque cible/profil reçoit cinq premières visites sans choix de consentement. Trois diagnostics distincts par cible mesurent ensuite le refus; ils ne remplacent pas la série principale. Les endpoints PostHog et Vercel Live sont bloqués à l’identique pour les comparaisons Lighthouse.

**Run DA-14 exact :** [49203539180](https://github.com/Znybnl/growth/actions/runs/49203539180).
**SHA mesuré :** `db1083f85efc5f4320b3f79c0a066cac7208a608`.
**Artefact :** [synthèse](docs/design/homepage-redesign/creative-editorial/final-receipt/lighthouse/da14-49203539180/summary.md), [CSV complet des 39 mesures](docs/design/homepage-redesign/creative-editorial/final-receipt/lighthouse/da14-49203539180/measurements.csv), [résumé JSON](docs/design/homepage-redesign/creative-editorial/final-receipt/lighthouse/da14-49203539180/summary.json), [protocole/runner](docs/design/homepage-redesign/creative-editorial/final-receipt/lighthouse/da14-49203539180/runner-and-protocol.json) et [scan de secrets](docs/design/homepage-redesign/creative-editorial/final-receipt/lighthouse/da14-49203539180/secret-scan.json). L’artefact GitHub complet retient les rapports Lighthouse et traces brutes; le scan sur 153 fichiers / 190 889 033 octets a réussi, sans credential détecté. Les cinq mesures valides sont incluses; aucun meilleur passage isolé n’est choisi.

| Cible (médiane; intervalle min–max sur 5 passages) | Profil | Performance | Accessibilité | Bonnes pratiques | SEO | LCP | CLS | Transfert initial |
|---|---|---:|---:|---:|---:|---:|---:|---:|
| Production `849ef31` | Mobile | 95 (94–95) | 100 | 100 | 100 | 2,829 s (2,815–2,868) | 0 | 382,3 Ko |
| Référence pré-optimisation `487ed67` | Mobile | 90 (86–91) | 97 | 100 | 100 | 3,330 s (3,315–3,983) | 0 | 564,3 Ko |
| Candidat `db1083f` | Mobile | 93 (89–93) | 100 | 100 | 100 | 3,023 s (3,015–3,613) | 0 | 515,2 Ko |
| Production `849ef31` | Desktop | 100 | 100 | 100 | 100 | 628 ms (620–641) | 0 | 486,0 Ko |
| Référence pré-optimisation `487ed67` | Desktop | 100 | 100 | 100 | 100 | 794 ms (772–801) | 0 | 549,7 Ko |
| Candidat `db1083f` | Desktop | 100 | 100 | 100 | 100 | 770 ms (768–781) | 0 | 521,4 Ko |

**Lecture :** face au candidat pré-optimisation, le candidat final gagne 3 points de Performance mobile en médiane, réduit le LCP de 307 ms et retire 49 108 octets du transfert mobile. Face à la production, il reste 2 points plus bas, son LCP est supérieur de 194 ms et il transfère 132 824 octets supplémentaires. Le meilleur score mobile observé est 93 et le minimum 89. Le budget, les lots, la galerie et les éléments interactifs restent complets. Le CLS est nul dans toutes les séries; desktop obtient 100 dans les quatre catégories.

### Série après refus du consentement

Cette série diagnostique de trois passages reste séparée de la première visite. Pour le candidat, Performance mobile est 89 (89–93), LCP médian 3,605 s (3,020–3,606), transfert 515 152 octets et accessibilité/bonnes pratiques/SEO à 100. Elle est montrée pour documenter l’état après choix, pas pour remplacer la série principale sans choix.

### Optimisations et ventilation

Le commit `d28624e` ajoute des variantes AVIF/WebP responsives de la photographie existante du Hero et adapte `sizes`; il supprime aussi le chargement inutile de Playfair Display sur la homepage. La photo n’a pas été régénérée, et son cadrage/clipPath restent inchangés. Aucun composant interactif n’a été remplacé par une illustration statique. La galerie garde ses miniatures et son chargement HD différé. Le retrait des règles CSS mortes réduit le fichier source de 14 124 octets; dans le build final, le CSS transféré diminue aussi de 1 148 octets par rapport à la référence pré-optimisation.

| Première visite mobile | Référence `487ed67` | Candidat final | Écart |
|---|---:|---:|---:|
| HTML | 45 772 o | 45 603 o | −169 o |
| CSS | 42 264 o | 41 116 o | −1 148 o |
| JavaScript | 288 754 o | 288 549 o | −205 o |
| Polices | 100 172 o | 73 392 o | −26 780 o |
| Images | 65 684 o | 44 894 o | −20 790 o |
| Autres | 21 614 o | 21 598 o | −16 o |
| **Total** | **564 260 o** | **515 152 o** | **−49 108 o** |

Inventaire des polices de la homepage : Inter est chargée par `next/font/google` (sous-ensemble latin, `display: swap`) depuis le layout partagé et auto-hébergée par Next; elle sert au shell et au texte d’interface. Manrope est la fonte variable locale `src/assets/fonts/manrope-variable-latin.woff2` (24 532 octets, poids 200–800, `display: swap`), importée dans `page.tsx` et utilisée pour les titres et compositions Creative Editorial. Les deux ressources sont préchargées dans le HTML de la homepage; la série finale leur attribue respectivement 48 560 et 24 832 octets. Playfair Display existe encore dans le dossier des fontes pour les autres usages, mais n’est pas demandée par la homepage. Aucun troisième fichier de fonte n’est téléchargé sur la homepage.

Le LCP mobile est la photographie du Hero. Les phases médianes de la série finale sont : TTFB 456 ms (455–459), délai de découverte 1 040 ms (747–1 145), téléchargement 1 373 ms (1 116–1 416) et rendu 152 ms (1–1 268). Les audits confirment que l’image est découverte dans le HTML, porte `fetchpriority=high` et `loading=eager`. Le délai de découverte et le téléchargement restent les principaux leviers; aucun changement au cadrage ou à la composition n’est proposé par cette recette.
## Accessibilité

Le candidat obtient 100 dans la catégorie Accessibility sur mobile et desktop dans les cinq passages Lighthouse. Dans les JSON Lighthouse du SHA exact, `color-contrast` et `label-content-name-mismatch` ont chacun le score 1 et zéro nœud signalé. Le Quality Gate exécute les audits axe-core des régions DA-02 à DA-09 et le contrôle de page entière aux largeurs desktop/tablette/mobile. Les scénarios couvrent navigation clavier, focus, filtres, démonstration, calculateur, champs, curseurs, dialogs et responsive.

Un score axe-core/Lighthouse ne vaut pas attestation exhaustive de conformité WCAG 2.2 AA.
## Consentement, analytique et données

Le job PostHog/consentement du Quality Gate a réussi. Le parcours de test couvre première visite sans choix, refus, acceptation, retrait ultérieur, consentement mémorisé et arrêt du flux identifié. Les événements marketing restent limités et filtrés; les CTA conservent leurs noms, emplacements, variantes et attribution UTM autorisée. Les événements de début/finalisation de démonstration portent `game_type`.

Le refus public désactive cookies de mesure complémentaires, profil marchand et Vercel Analytics. Le flux PostHog cookieless explicitement autorisé demeure distinct, sans cookie/stockage local ni profil; il peut recevoir les métadonnées réseau minimales IP/agent utilisateur pour l’identifiant serveur à rotation quotidienne décrit dans la notice. Les tests utilisent des identités synthétiques et vérifient l’absence d’e-mail, de jeton ou d’identifiant marchand inutile. Les captures ont suivi le refus via l’interface publique; leurs seules requêtes analytics ont été bloquées localement, sans masquer le bouton permanent « Gérer les cookies ».

## Cohérence produit, commerciale et SEO

- Les avis Google sont facultatifs; ni leur dépôt ni leur note ne conditionnent participation ou gain. Le consentement marketing est facultatif. Les illustrations marketing ne sont pas présentées comme des résultats ou statistiques authentiques.
- `marketing-prices.ts` conserve les prix : France 20 € HT/mois (24 € TTC avec TVA 20 %) et Canada 29 $ CAD/mois, taxes ajoutées à la facturation. La simulation reçoit toujours le montant France et affiche l’euro; elle ne représente pas encore un calcul canadien. C’est une limite connue à arbitrer séparément, sans changement de formule ou prix dans cette recette.
- Préversion exacte [db1083f](https://okado-index-cettqsene-pierrehbrunelle-8100s-projects.vercel.app/) : état Vercel READY, réponse 200 après accès Vercel, protection conservée, `X-Robots-Tag: noindex`, canonical `https://www.okado.app`, un seul H1. Le noindex volontaire du preview n’est pas interprété comme une régression SEO du build de production.
- Production `https://www.okado.app/` : HTTP 200, canonical self `https://www.okado.app`, absence d’en-tête `X-Robots-Tag: noindex`; `robots.txt` autorise l’exploration et le sitemap répond 200 avec 68 URLs.
- Dans le preview candidat, les 10 questions FAQ visibles correspondent une à une aux 10 entrées du JSON-LD `FAQPage`. Les liens internes, ancres, routes sectorielles et CTA d’inscription sont vérifiés par la suite de tests.

## Quality Gate, tests et CI

Quality Gate du SHA `db1083f` : [run 49202698185](https://github.com/Znybnl/growth/actions/runs/49202698185). Les quatre jobs ont réussi : vérifications visuelles à 1280 px, PostHog/consentement, source et build web, landing page. Le job source garde les audits npm et compare aussi les caches vierges/restaurés; aucun seuil de sécurité ou test n’a été désactivé. Les deux checks requis par le ruleset `main` (« Verify source and web build » et « Verify landing page ») sont verts.

`npm run lint:landing` et `npm run build:landing` ont réussi localement sur le code candidat; le build TypeScript et les 75 pages prérendues ont réussi. La suite E2E complète DA-14 du candidat exact a exécuté 376 tests : **302 réussites, 74 exclusions prévues et zéro échec**, en 15,4 minutes. Les tests axe-core et les scénarios consentement sont inclus. Les audits de dépendances restent actifs. La recette ne désactive ni tests ni contrôle npm pour obtenir ces résultats.
## Captures et comparaison visuelle

Le [manifeste](docs/design/homepage-redesign/creative-editorial/final-receipt/manifest.json) est attaché au SHA exact `db1083f`; il recense 55 captures navigateur, zéro erreur d’image/police/JavaScript/débordement. La capture utilise le vrai refus public, garde le bouton de préférences visible et visite toutes les sections avant capture.

| Référence | Desktop | Mobile |
|---|---|---|
| Maquette D+ approuvée | [1440](docs/design/homepage-redesign/d-plus/mockup-complete/screenshots-review/full/page-1440.webp) | [390](docs/design/homepage-redesign/d-plus/mockup-complete/screenshots-review/full/page-390.webp) |
| Production fraîche `849ef31` | [1440](docs/design/homepage-redesign/creative-editorial/final-receipt/production-849ef31/full-page/1440x900.webp) | [390](docs/design/homepage-redesign/creative-editorial/final-receipt/production-849ef31/full-page/390x844.webp) |
| Candidate avant optimisation `487ed67` | [1440](docs/design/homepage-redesign/creative-editorial/lot-d/captures/final-487ed67/1440x900-full-page.webp) | [390](docs/design/homepage-redesign/creative-editorial/lot-d/captures/final-487ed67/390x844-full-page.png) |
| Candidate final `db1083f` | [1440](docs/design/homepage-redesign/creative-editorial/final-receipt/full-page/1440x900.webp) | [390](docs/design/homepage-redesign/creative-editorial/final-receipt/full-page/390x844.png) |

Neuf captures plein écran couvrent 1920×1080, 1440×900, 1280×720, 1280×600, 1152×900, 1024×900, 768×1024, 390×844 et 320×844. Les 12 régions sont capturées à 1440, 768 et 390 px. Preuves supplémentaires : [1920](docs/design/homepage-redesign/creative-editorial/final-receipt/full-page/1920x1080.webp), [768](docs/design/homepage-redesign/creative-editorial/final-receipt/full-page/768x1024.png), [320](docs/design/homepage-redesign/creative-editorial/final-receipt/full-page/320x844.png), [transition fonctionnement → galerie → espace marchand](docs/design/homepage-redesign/creative-editorial/final-receipt/transitions/1440x-gallery-context.webp), [Hero desktop](docs/design/homepage-redesign/creative-editorial/final-receipt/sections/1440x900/01-hero.webp), [galerie desktop](docs/design/homepage-redesign/creative-editorial/final-receipt/sections/1440x900/05-modeles.webp) et [simulateur desktop](docs/design/homepage-redesign/creative-editorial/final-receipt/sections/1440x900/09-tarifs.webp).

## Matrice de réception

| Critère | État | Preuve / réserve |
|---|---|---|
| Lots Hero et A–D, vérité produit et fidélité visuelle | Conforme | 55 nouvelles captures et E2E ciblés; aucun changement d’orientation graphique. |
| E1 — calculateur et quatre curseurs/champs synchronisés | Conforme | Composant réel, formule intacte; tests ciblés et qualité gate. |
| E2 — réconciliation main / #1002 | Conforme | `main` `d8a4d90`; simulation `merge-tree` sans conflit; sauvegarde identifiée. |
| E3 — performance mobile (score ≥90, LCP ≤2,5 s, transfert <450 Ko) | Non conforme | Score médian 93 (89–93), LCP 3,023 s, transfert 515 152 o; score conforme, LCP et transfert hors cible. Écart à la production : −2 points, +194 ms, +132 824 o. |
| E3 — desktop, CLS, optimisation | Conforme | Performance/Accessibilité/Bonnes pratiques/SEO à 100 sur desktop; CLS 0 pour les trois cibles et les deux profils. Le CSS transféré baisse de 1 148 o face à la référence pré-optimisation. |
| E4 — axe-core, Lighthouse et tests clavier | Conforme | Quality Gate vert; axe-core passe sur les régions ciblées et Lighthouse donne 100 en accessibilité. Ce résultat n'est pas une attestation WCAG exhaustive. |
| Consentement/analytics et minimisation | Conforme | Job PostHog/consentement vert; scénarios synthétiques et interception vérifiés. |
| Cohérence tarifaire France/Canada | Non conforme | Tarification localisée correcte, mais simulateur canadien toujours calculé au tarif France; arbitrage séparé. |
| SEO, FAQ/JSON-LD et indexabilité production | Conforme | Preview `noindex`; production indexable, canonical self, FAQ candidate 10/10 et sitemap 68 URLs. |
| Preview Vercel protégée liée au candidat | Conforme | Preview db1083 READY, HTTP 200 via accès Vercel, en-tête `X-Robots-Tag: noindex`. |
| Suite E2E complète et quality gate du candidat final | Conforme | Quality Gate `49202698185` vert; DA-14 `49203539180`: 302 réussites, 74 exclusions prévues, 0 échec. |
| Captures responsive/continuité des sections | Conforme | Manifeste exact SHA, 55 fichiers, zéro échec. |
| Plan de retour arrière intégral | Conforme | Procédure squash/revert documentée; non exécutée. |
| Issues de suivi ouvertes; séparation de #916 | Conforme | Vérifié en lecture seule le 14/12/2026; toutes restent ouvertes. |
| Publication/merge | Conforme | PR ouverte; pas d’auto-merge, fusion ou déploiement production. |

Le statut « Non conforme » de la performance mobile reflète les seuils de LCP et de transfert qui restent dépassés. Le score Performance médian atteint néanmoins 93, au-dessus du seuil minimal de 90.

## Écarts et suivi

- Le LCP mobile (3,023 s) et le transfert initial (515 152 o) dépassent leurs objectifs de 2,5 s et 450 Ko. Face à la production, le score médian est inférieur de 2 points, le LCP supérieur de 194 ms et le transfert supérieur de 132 824 o. Ces écarts sont documentés sans retirer de fonctionnalité ni altérer la direction artistique.
- Le simulateur ne localise pas encore le calcul du Canada; faire arbitrer ce point séparément.
- Les issues #910–#913, #916–#918, #924–#925, #942–#943 et #1002 ont été relues en lecture seule et restent ouvertes. Aucun statut n’a été modifié.
- Les quatre assertions applicatives marchandes historiques identiques sur main restent hors périmètre et sont notées dans l’issue #1002; elles ne sont pas attribuées à la landing.

## État de publication

La PR #909 reste ouverte et non fusionnée; l’auto-merge est désactivé. Aucune publication en production, fermeture d’issue, modification de #996, régression de la sécurité ni démarrage DA-15 n’a eu lieu. Le SHA applicatif final mesuré et la préversion correspondante restent explicitement rattachés au reçu.
