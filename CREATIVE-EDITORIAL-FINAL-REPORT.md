# OKADO — Creative Editorial — Recette globale avant publication
## Dernières finitions visuelles — reçu du 14 décembre 2026

> Cet addendum est la référence courante pour les trois corrections du présent lot. Le reçu historique ci-dessous porte sur le candidat précédent; son contenu reste une trace des lots antérieurs. Application testée : `18076b8f1a66266572cf17c4596b238edee1091f`. Captures générées depuis cette même version, commit de preuve `25219e3cd83dfaf90033cab4d35b508d3a32767f`.

### Changements et fidélité produit

- **Contacts et consentements :** l’illustration originale fournie a été copiée directement vers `apps/landing-page/public/images/homepage/creative-editorial/contacts-consent-editorial.svg`, sans conversion. SHA-256 source et copie identique : `12d98293f62b9c60d51576fee2ded81ff6ef8280e97461ee9954868c737e7dd9`. Le `viewBox` 760 × 440 et le fond transparent sont conservés. Les états et leur explication restent en HTML; l’illustration garde `alt=""`.
- **Personnalisation et supports :** l’image L’Institut, 813 × 1683 et 58 704 octets, provient du véritable écran initial de la démo Beauté, avant participation. Le même fichier WebP est partagé par les deux compositions; un seul téléchargement a été observé pour les deux usages dans chacun des quatre profils.
- **Affiche :** l’affiche existante Maison Sépia est conservée. Le texte alternatif, le libellé et la légende indiquent qu’il s’agit de deux exemples distincts : affiche Maison Sépia et jeu L’Institut.
- Aucun code/configuration PostHog ou consentement, règle produit, contenu des gains ou autre section de la landing n’a été modifié. #996 reste inchangée; DA-15 n’a pas commencé.

### Captures navigateur inspectées

Le navigateur Playwright a suivi le vrai parcours visible « Continuer sans accepter » à chacune des largeurs. Les appels PostHog/Vercel Insights ont été interceptés localement pour les captures. Aucun `pageerror`; `document.scrollWidth` est égal à la largeur de fenêtre à 1440, 768, 390 et 320 px. La figure contacts a un fond transparent et sa carte rend `rgb(237, 242, 229)` (`#EDF2E5`). Le SVG garde son ratio; l’image L’Institut reste nette dans le cadre mobile. Pour les captures longues de la section, l’en-tête sticky a été masqué dans la capture seulement afin qu’il ne recouvre pas le contenu du reçu.

| Composition | 1440 × 900 | 768 × 1024 | 390 × 844 | 320 × 844 |
|---|---|---|---|---|
| Personnalisation | [capture](docs/design/homepage-redesign/creative-editorial/final-receipt/final-finishes-2026-12-14/personalisation-1440x900.webp) | [capture](docs/design/homepage-redesign/creative-editorial/final-receipt/final-finishes-2026-12-14/personalisation-768x1024.webp) | [capture](docs/design/homepage-redesign/creative-editorial/final-receipt/final-finishes-2026-12-14/personalisation-390x844.webp) | [capture](docs/design/homepage-redesign/creative-editorial/final-receipt/final-finishes-2026-12-14/personalisation-320x844.webp) |
| Supports | [capture](docs/design/homepage-redesign/creative-editorial/final-receipt/final-finishes-2026-12-14/supports-1440x900.webp) | [capture](docs/design/homepage-redesign/creative-editorial/final-receipt/final-finishes-2026-12-14/supports-768x1024.webp) | [capture](docs/design/homepage-redesign/creative-editorial/final-receipt/final-finishes-2026-12-14/supports-390x844.webp) | [capture](docs/design/homepage-redesign/creative-editorial/final-receipt/final-finishes-2026-12-14/supports-320x844.webp) |
| Contacts et consentements | [capture](docs/design/homepage-redesign/creative-editorial/final-receipt/final-finishes-2026-12-14/contacts-consentements-1440x900.webp) | [capture](docs/design/homepage-redesign/creative-editorial/final-receipt/final-finishes-2026-12-14/contacts-consentements-768x1024.webp) | [capture](docs/design/homepage-redesign/creative-editorial/final-receipt/final-finishes-2026-12-14/contacts-consentements-390x844.webp) | [capture](docs/design/homepage-redesign/creative-editorial/final-receipt/final-finishes-2026-12-14/contacts-consentements-320x844.webp) |
| Espace marchand complet | [capture](docs/design/homepage-redesign/creative-editorial/final-receipt/final-finishes-2026-12-14/espace-marchand-complet-1440x900.webp) | [capture](docs/design/homepage-redesign/creative-editorial/final-receipt/final-finishes-2026-12-14/espace-marchand-complet-768x1024.webp) | [capture](docs/design/homepage-redesign/creative-editorial/final-receipt/final-finishes-2026-12-14/espace-marchand-complet-390x844.webp) | [capture](docs/design/homepage-redesign/creative-editorial/final-receipt/final-finishes-2026-12-14/espace-marchand-complet-320x844.webp) |

Comparatifs directs : [desktop](docs/design/homepage-redesign/creative-editorial/final-receipt/final-finishes-2026-12-14/comparatif-avant-apres-1440x900.webp), [mobile](docs/design/homepage-redesign/creative-editorial/final-receipt/final-finishes-2026-12-14/comparatif-avant-apres-390x844.webp). L’avant est la capture `27eb060`, commit depuis lequel les fichiers marchands montrés n’avaient pas changé jusqu’au HEAD initial `a602b2d`. Le [manifeste](docs/design/homepage-redesign/creative-editorial/final-receipt/final-finishes-2026-12-14/capture-manifest.json) donne la dimension, l’état de consentement, les erreurs, le chargement d’images et la largeur du document pour chaque contexte.

### Recette locale

- `npm run lint:landing` : réussi.
- `npm run build:landing` avec `NEXT_PUBLIC_POSTHOG_KEY=phc_consent_fixture` et `NEXT_PUBLIC_POSTHOG_ENABLED=true` : réussi; TypeScript et 75 routes prérendues.
- `npm run test:landing` avec le même fixture synthétique que la CI : **302 réussites, 74 exclusions prévues, 0 échec**, sur desktop, tablette, mobile et petit mobile (17,4 min). La suite couvre consentement/analytics, six scénarios de démo, navigation, simulateur, responsive et axe-core. Le premier lancement local sans fixture n’est pas compté; il ne rendait pas la bannière disponible et a été interrompu après diagnostic.
- Le check local de merge `git merge-tree --write-tree origin/main HEAD` a produit un arbre sans conflit; GitHub signale #909 ouverte, non fusionnée et `mergeable: true`. Aucun rebase, force-push, merge, auto-merge ni déploiement de production.
- Préversion du reçu `25219e3` : [déploiement Vercel](https://okado-index-ihxbv5cx3-pierrehbrunelle-8100s-projects.vercel.app/), état `READY`, HTTP 200, `X-Robots-Tag: noindex` confirmé et canonical `https://www.okado.app`. Une nouvelle préversion partira du commit final documentaire.
- Quality Gate du reçu : [49319418986](https://github.com/Znybnl/growth/actions/runs/49319418986), **4/4 jobs réussis** sur `25219e3`. Benchmark Lighthouse final DA-14 : [49319520903](https://github.com/Znybnl/growth/actions/runs/49319520903), E2E complet puis benchmark comparatif réussis sur le SHA applicatif `18076b8`.

### Diagnostic mobile ciblé — arbitrage toujours requis avant optimisation

Le candidat de référence `27eb060` avait un résultat Lighthouse reproductible mobile de 89 points, LCP médian 3,589 s, TBT 106,5 ms et transfert initial 511 874 octets; la production de référence était à 95 points, 2,837 s et 382 327 octets. Le nouveau comparatif DA-14 lancé ci-dessus mesure `18076b8` dans le même workflow contre la production et la référence pré-optimisation. Aucun de ces diagnostics n’autorise ici une optimisation de code.

| Axe | Preuve / ressources | Gain potentiel (non mesuré) | Confiance | Complexité | Risque | Priorité |
|---|---|---|---|---|---|---|
| Image Hero et rendu LCP | Lighthouse 49319520903 identifie la photo du Hero comme LCP. Dans son profil mobile (412 CSS px, DPR 1,75), le `srcset`/`sizes="100vw"` sélectionne `hero-header-2-mobile-768.avif` (768×651; 39 201 o source, 39 483 o transférés); priorité `High`, `loading=eager`, ressource découvrable dès le HTML. Une seule variante Hero apparaît dans les 23 requêtes, sans téléchargement redondant. À 390 px dans Playwright, la variante sélectionnée est `hero-header-2-mobile-480.avif` (480×407; 19 492 o). LCP mobile candidat : 3 025,5 ms médian; phases médianes TTFB 456 ms, découverte 648 ms, chargement 985 ms, rendu 1 075 ms (quelques phases de rendu ne sont pas extractibles sur tous les passages). Apparence, cadrage, `srcset`, `sizes`, halo et clipPath sont validés et conservés. | 50–200 ms envisageables en explorant découverte/rendu; ce n’est pas un gain mesuré et la ressource est déjà prioritaire. | Faible | Faible à moyenne | Dégrader la qualité ou le cadrage | P1 — profiler seulement |
| JavaScript initial et hydratation | Le benchmark candidat mobile transfère 288 914 o de JavaScript en 11 requêtes; évaluation JS médiane ~470 ms. Dans le treemap d’un premier passage, les plus gros fichiers sont `30zz40uakggps.js` (317 499 o bruts, 103 516 o encodés), `3sz39ibl7o8yu.js` (229 383/71 909 o) et `0gy1dczh8t-w0.js` (164 042/45 271 o). Le treemap marque 433 696 o de code non exécuté dans cet instantané; ce n’est pas une économie acquise, car les chapitres interactifs n’ont pas encore été utilisés. Le manifeste client du build `18076b8` relie `DemoExplorer`, `TemplateGallery`, `GiftSuggestions` et `BreakEven` au même groupe de quatre chunks de `/`; aucune séparation par chapitre n’est livrée. `LocalizedPrice` est inclus via `BreakEven`. L’artefact Lighthouse n’inclut pas les source maps, donc les trois plus gros noms du runner Linux ne peuvent pas être attribués individuellement à un module à partir de cette preuve seule. | 20–80 Ko et 50–200 ms restent des scénarios pour un découpage conditionné à la visibilité, non mesurés; le treemap indique une piste à vérifier. | Faible | Moyenne à élevée | Hydratation retardée, ancres, clavier, filtres et démo inopérants | P1 — prototype isolé après arbitrage |
| Polices | Inter et Manrope étaient environ 73,4 Ko transférés au total (48,6 + 24,8 Ko), auto-hébergées; Manrope porte les compositions Creative Editorial, Inter le shell/texte. Aucun remplacement n’est envisagé. | 0–25 Ko éventuellement via chargement/sous-ensembles, à vérifier sans flash ni déplacement. | Faible | Moyenne | FOUT/CLS, perte de poids ou glyphes | P2 — mesurer avant d’agir |
| CSS | Les audits précédents signalaient du CSS inutilisé; trois feuilles étaient transférées. La révision précédente avait déjà réduit le CSS sans toucher au style. | 1–10 Ko envisageables selon couverture réelle des feuilles. | Faible | Moyenne | Régression de styles aux sections ou formats rares | P2 — profiling de couverture |
| Ressources hors écran | Le WebP L’Institut (58,7 Ko) est référencé deux fois mais une requête a été observée après défilement; le SVG contacts source (4,7 Ko) est comprimé à ~1,7 Ko sur le fil. Les deux sont sous la ligne de flottaison et ne changent pas le Hero. | Pas de gain LCP attendu; ~63 Ko évités si la section n’est jamais visitée, déjà protégés par le chargement différé. | Élevée sur les requêtes observées; nul pour le LCP | Nulle | Faible | P3 — aucun changement requis |
| Mesure terrain | Les accès PSI/CrUX signalés dans #519 ont retourné 429; aucune valeur terrain fiable n’est disponible dans cette recette. | Aucun gain chiffrable sans source terrain valide. | Élevée sur l’absence de donnée | Nulle | Confondre données labo et terrain | P2 — reprendre #519 plus tard |

### Benchmark final DA-14 — résultats du commit applicatif `18076b8`

Le [run reproductible 49319520903](https://github.com/Znybnl/growth/actions/runs/49319520903) a comparé production `849ef317`, référence pré-optimisation `487ed672` et candidat `18076b8`, sous Ubuntu 24.04, Node 22.23.5, Chrome for Testing 152.0.7977.82 et Lighthouse 13.4.1. Builds et caches sont isolés; chaque profil utilise un nouveau Chrome avec stockage réinitialisé; cinq passages alternés par cible/profil, sans choix de consentement pour la série principale. Les trois diagnostics avec refus sont séparés. PostHog et Vercel Live sont bloqués à l’identique. Les 39 mesures ont été valides; scan de secrets réussi sur 153 fichiers / 189,5 Mo.

| Cible | Profil | Performance | Accessibilité | Bonnes pratiques | SEO Lighthouse | LCP médian | TBT médian | CLS | Transfert initial |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Production `849ef31` | Mobile | 95 (95–95) | 100 | 100 | 100 | 2,830 s (2,825–2,839) | 88,5 ms | 0 | 382 324 o |
| Avant optimisation `487ed67` | Mobile | 86 (86–91) | 97 | 100 | 100 | 3,986 s (3,319–4,003) | 119 ms | 0 | 564 260 o |
| Candidat `18076b8` | Mobile | 93 (89–93) | 100 | 100 | 100 | 3,026 s (3,017–3,602) | 111,5 ms | 0 | 510 751 o |
| Production `849ef31` | Desktop | 100 | 100 | 100 | 100 | 0,636 s (0,620–0,643) | 0 ms | 0 | 485 989 o |
| Avant optimisation `487ed67` | Desktop | 100 | 100 | 100 | 100 | 0,785 s (0,780–0,789) | 0 ms | 0 | 549 711 o |
| Candidat `18076b8` | Desktop | 100 | 100 | 100 | 100 | 0,767 s (0,633–0,782) | 0 ms | 0 | 518 211 o |

Au mobile, le candidat dépasse l’ancien candidat pré-optimisation de 7 points et réduit le LCP médian d’environ 961 ms et le transfert de 53 509 o. Par rapport à la production, il reste à -2 points, +196 ms de LCP et +128 427 o. L’objectif labo #954 (score ≥90, LCP ≤2,5 s, transfert <450 000 o) est partiellement atteint : le score médian et TBT (111,5 ms, sous le repère de 300 ms) passent, mais le LCP dépasse le seuil de 526 ms et le transfert de 60 751 o. Le grand étalement du LCP (3,017–3,602 s) est documenté; aucune régression supplémentaire n’est attribuée aux trois corrections visuelles.

Après refus synthétique : mobile candidat 89 (89–93), LCP médian 3,609 s (3,018–3,613), TBT 116,5 ms, CLS 0 et transfert 510 751 o. Le test a confirmé le cookie de refus stocké, l’interface masquée et les hôtes analytiques bloqués; ce scénario reste un diagnostic distinct. La série principale mesure l’état initial sans décision.

Le candidat mobile a transféré 45 061 o de HTML, 41 509 o de CSS (trois feuilles), 288 914 o de JavaScript, 73 392 o de polices et 40 535 o d’images. La photo Hero ci-dessus est l’élément LCP et est découvrable, eager et de priorité haute; le transfert est donc plus faible que l’ancien candidat sans atteindre la cible. Manrope reste préchargée et préservée; aucun changement de police ou de CSS n’est engagé. Le score SEO Lighthouse à 100 ne prouve pas l’indexabilité : le noindex de préversion reste volontaire.

Preuves compactes archivées : [résumé](docs/design/homepage-redesign/creative-editorial/final-receipt/lighthouse/da14-49319520903/summary.md), [CSV des 39 mesures](docs/design/homepage-redesign/creative-editorial/final-receipt/lighthouse/da14-49319520903/measurements.csv), [JSON](docs/design/homepage-redesign/creative-editorial/final-receipt/lighthouse/da14-49319520903/measurements.json), [protocole/environnement](docs/design/homepage-redesign/creative-editorial/final-receipt/lighthouse/da14-49319520903/runner-and-protocol.json), [scan de secrets](docs/design/homepage-redesign/creative-editorial/final-receipt/lighthouse/da14-49319520903/secret-scan.json) et [artefact complet du workflow](https://github.com/Znybnl/growth/actions/runs/49319520903).

Aucune optimisation n’est engagée sans arbitrage propriétaire; aucun changement au consentement ou à PostHog n’est proposé. La piste recommandée reste un prototype isolé de chargement/hydratation différée des chapitres hors écran, instrumenté sans interaction au chargement, en préservant les ancres et l’accessibilité; la photo du Hero ne doit pas être altérée sur ces seules mesures.


## Décision de publication — candidat du 14 décembre 2026

> Cette section remplace les états précédents du rapport. Le code de la landing et de ses parcours a été vérifié sur `27eb060bb0cc17ef283893dda36d14f450af0777`. Les captures et les mesures Lighthouse ci-dessous sont rattachées à ce SHA. Le rapport et les preuves ont été ajoutés au [commit de réception `11ca802`](https://github.com/Znybnl/growth/commit/11ca802b4e37482dda7e2d3a59660047f2636055); le commit documentaire qui suit corrige cette référence sans modifier le code applicatif ni les captures.

### Décision

**Prêt sous réserve pour validation propriétaire; pas encore démontré conforme à tous les objectifs de publication.** Les parcours, les builds, la sécurité des dépendances et la recette visuelle sont satisfaisants. Deux réserves exigent une décision avant toute publication : la cible de performance mobile de l’issue #954 est manquée par la médiane; les paramètres de conservation PostHog du projet Okado et la procédure d’opposition au flux cookieless n’ont pas pu être vérifiés depuis le connecteur disponible. Si les seuils Lighthouse sont stricts ou si ces validations de confidentialité restent nécessaires, le candidat n’est pas prêt à être publié.

Aucune fusion, activation d’auto-merge, publication en production, clôture d’issue, modification de #996 ou modification du consentement n’a été faite. DA-15 n’a pas commencé.

### Candidat et changements réceptionnés

- **PR :** [#909](https://github.com/Znybnl/growth/pull/909), ouverte, non fusionnée et `mergeable` sur le code SHA `27eb060` au dernier contrôle.
- **HEAD de main :** `d8a4d90ee009db4659165c4a5c142f9543561055`. Cette révision est ancêtre du candidat; aucun nouvel écart de main n’a été identifié après récupération des refs distantes.
- **Hero :** la nouvelle photographie propriétaire « Header 2 » est livrée en AVIF/WebP responsifs. Le WebP 2400 px pèse 295 Ko contre environ 2,73 Mo pour le JPEG d’origine (environ 89 % de réduction); des variantes 480 et 768 px sont fournies. Le masque `clipPath`, le halo et le cadrage validés sont conservés.
- **Démonstration :** le dégradé blanc au sommet de « À vous de jouer ! » est supprimé. La roue Beauté suit la référence crème/or « L’Institut »; la roue Restaurant reprend les couleurs bordeaux/terracotta de la référence et affiche « Le Comptoir ». Les mécaniques restent interactives et simulées; aucun jeu réel ni e-mail n’est déclenché.
- **Simulateur :** France reste à 20 € HT/mois; Canada utilise la source tarifaire existante à 29 $ CAD/mois, taxes ajoutées à la facturation. La formule, les valeurs, les bornes, les quatre paramètres et les champs/curseurs synchronisés sont conservés; aucune conversion monétaire n’est faite.
- **Différence ciblée web-app :** le diff par rapport à `main` ne touche que la page de preuve de rendu `/dev/template-rendering-proof` et son fixture de capture, ainsi que les tests de consentement. Aucune migration Supabase n’est présente. La recette post-publication vérifiera néanmoins séparément le projet `growth` et les parcours marchands.

### Contrôles effectués sur le candidat applicatif

- `npm run lint:landing` et `npm run build:landing` : réussis; build TypeScript et 75 routes prérendues réussis.
- Suite E2E complète de la landing : **302 réussites, 74 exclusions prévues, 0 échec** sur le SHA applicatif exact.
- Quality Gate [run 49282498243](https://github.com/Znybnl/growth/actions/runs/49282498243) : **4/4 jobs réussis** — source/build, PostHog/consentement, contrôles visuels à 1280 px et landing. Les audits npm, les seuils de sécurité et les tests n’ont pas été désactivés.
- Les checks Vercel observés sur `27eb060` sont verts pour `okado-index` et `growth`. Le projet `growth` n’a toutefois pas fourni de préversion distincte sur ce SHA : son déploiement de branche a été annulé par la règle « skipping unaffected projects ».
- L’accessibilité Lighthouse est à 100 mobile/desktop pour la série principale; axe-core et les scénarios clavier/focus de la suite ciblée sont réussis. axe-core est une dépendance de développement, pas une dépendance runtime. Cela ne constitue pas une attestation WCAG exhaustive.
- SEO production vérifié en lecture seule : homepage HTTP 200, canonical auto-référente, aucun `noindex`; `robots.txt` HTTP 200 autorise `/`; sitemap HTTP 200 avec 68 URL. La préversion garde volontairement `X-Robots-Tag: noindex`.

### Captures et préversion

La recette de capture utilise le vrai parcours public de refus du consentement et conserve la commande de préférences visible. Le [manifeste ciblé](docs/design/homepage-redesign/creative-editorial/final-receipt/market-simulator/manifest.json) regroupe 14 captures du Hero, des deux roues et du simulateur France/Canada. Le [manifeste global](docs/design/homepage-redesign/creative-editorial/final-receipt/manifest.json), généré sur `27eb060`, décrit 55 captures, 36 sections, neuf pages complètes, neuf formats et une transition entre fonctionnement, galerie et espace marchand. Aucun échec, défaut de chargement image/police, erreur JavaScript ou débordement horizontal n’y est signalé; le décalage de mise en page du simulateur reste inférieur à 0,001.

| Élément | Desktop | Mobile |
|---|---|---|
| Hero | [1440×900](docs/design/homepage-redesign/creative-editorial/final-receipt/market-simulator/hero-1440x900.webp) | [390×844](docs/design/homepage-redesign/creative-editorial/final-receipt/market-simulator/hero-390x844.webp) |
| Roue Beauté — L’Institut | [1440×900](docs/design/homepage-redesign/creative-editorial/final-receipt/market-simulator/beauty-wheel-phone-1440x900.webp) | [390×844](docs/design/homepage-redesign/creative-editorial/final-receipt/market-simulator/beauty-wheel-phone-390x844.webp) |
| Roue Restaurant — Le Comptoir | [1440×900](docs/design/homepage-redesign/creative-editorial/final-receipt/market-simulator/restaurant-wheel-phone-1440x900.webp) | [390×844](docs/design/homepage-redesign/creative-editorial/final-receipt/market-simulator/restaurant-wheel-phone-390x844.webp) |
| Simulateur France | [1440×900](docs/design/homepage-redesign/creative-editorial/final-receipt/market-simulator/fr-1440x900.webp), [768×1024](docs/design/homepage-redesign/creative-editorial/final-receipt/market-simulator/fr-768x1024.webp) | [390×844](docs/design/homepage-redesign/creative-editorial/final-receipt/market-simulator/fr-390x844.webp), [320×844](docs/design/homepage-redesign/creative-editorial/final-receipt/market-simulator/fr-320x844.webp) |
| Simulateur Canada | [1440×900](docs/design/homepage-redesign/creative-editorial/final-receipt/market-simulator/ca-1440x900.webp), [768×1024](docs/design/homepage-redesign/creative-editorial/final-receipt/market-simulator/ca-768x1024.webp) | [390×844](docs/design/homepage-redesign/creative-editorial/final-receipt/market-simulator/ca-390x844.webp), [320×844](docs/design/homepage-redesign/creative-editorial/final-receipt/market-simulator/ca-320x844.webp) |
| Page entière | [1440×900](docs/design/homepage-redesign/creative-editorial/final-receipt/full-page/1440x900.webp), [768×1024](docs/design/homepage-redesign/creative-editorial/final-receipt/full-page/768x1024.png) | [390×844](docs/design/homepage-redesign/creative-editorial/final-receipt/full-page/390x844.png), [320×844](docs/design/homepage-redesign/creative-editorial/final-receipt/full-page/320x844.png) |
| Transition galerie/espace marchand | [1440](docs/design/homepage-redesign/creative-editorial/final-receipt/transitions/1440x-gallery-context.webp) | — |

| Comparatif | Desktop | Mobile |
|---|---|---|
| Maquette D+ validée | [1440](docs/design/homepage-redesign/d-plus/mockup-complete/screenshots-review/full/page-1440.webp) | [390](docs/design/homepage-redesign/d-plus/mockup-complete/screenshots-review/full/page-390.webp) |
| Production précédente `849ef31` | [1440](docs/design/homepage-redesign/creative-editorial/final-receipt/production-849ef31/full-page/1440x900.webp) | [390](docs/design/homepage-redesign/creative-editorial/final-receipt/production-849ef31/full-page/390x844.webp) |
| Candidat pré-optimisation `487ed67` | [1440](docs/design/homepage-redesign/creative-editorial/lot-d/captures/final-487ed67/1440x900-full-page.webp) | [390](docs/design/homepage-redesign/creative-editorial/lot-d/captures/final-487ed67/390x844-full-page.png) |
| Candidat applicatif `27eb060` | [1440](docs/design/homepage-redesign/creative-editorial/final-receipt/full-page/1440x900.webp) | [390](docs/design/homepage-redesign/creative-editorial/final-receipt/full-page/390x844.png) |

**Préversion de la landing :** [ouvrir le déploiement immuable `okado-index`](https://okado-index-e8zytqkct-pierrehbrunelle-8100s-projects.vercel.app/). Vercel confirme `READY`, branche PR et SHA applicatif exact `27eb060`; HTTP 200, `X-Robots-Tag: noindex`, canonical `https://www.okado.app`. Le commit final de réception décrit plus bas est documentaire et ne change pas le code exécuté par cette préversion. Le projet `growth` n’a pas de preview web-app correspondant.

### Lighthouse DA-14 — résultats actuels

Le benchmark [run 49283925805](https://github.com/Znybnl/growth/actions/runs/49283925805) a mesuré les révisions exactes production `849ef317`, pré-optimisation `487ed672` et candidate `27eb060` sous Ubuntu 24.04, Node 22.23.5, Chrome for Testing 152.0.7977.82 et Lighthouse 13.4.1. Les builds et caches sont isolés; les profils navigateur sont neufs et le stockage est réinitialisé; l’ordre cible/profil alterne; chaque cible et profil a cinq premières visites sans décision de consentement. PostHog et Vercel Live sont bloqués de façon identique sur toutes les cibles. Trois passages distincts après refus sont rapportés comme diagnostic et ne remplacent pas la série principale. Les 39 audits et leurs traces brutes sont conservés dans le run; le contrôle de secret a réussi.

| Cible | Profil | Performance | Accessibilité | Bonnes pratiques | SEO | LCP médian | TBT médian | CLS | Transfert initial |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Production `849ef31` | Mobile | 95 (94–95) | 100 | 100 | 100 | 2,837 s (2,833–2,864) | 101 ms | 0 | 382 327 o (382,3 Ko) |
| Pré-optimisation `487ed67` | Mobile | 86 (86–89) | 97 | 100 | 100 | 3,991 s (3,544–4,003) | 121,5 ms | 0 | 564 264 o (564,3 Ko) |
| Candidat `27eb060` | Mobile | 89 (89–93) | 100 | 100 | 100 | 3,589 s (3,020–3,618) | 106,5 ms | 0 | 511 874 o (511,9 Ko) |
| Production `849ef31` | Desktop | 100 | 100 | 100 | 100 | 0,628 s (0,621–0,633) | 0 ms | 0 | 485 998 o (486,0 Ko) |
| Pré-optimisation `487ed67` | Desktop | 100 | 100 | 100 | 100 | 0,783 s (0,775–0,794) | 0 ms | 0 | 549 715 o (549,7 Ko) |
| Candidat `27eb060` | Desktop | 100 | 100 | 100 | 100 | 0,775 s (0,774–0,788) | 0 ms | 0 | 519 334 o (519,3 Ko) |

La cible mobile Lighthouse est **performance ≥90, LCP ≤2,5 s et transfert <450 Ko**. Le candidat manque la médiane de score d’un point; le LCP dépasse la cible de 1,089 s et le transfert de 61 874 octets. Par rapport à la production, cela représente -6 points, +752 ms de LCP et +129 547 octets. TBT reste sous 300 ms visé; CLS vaut 0. Le score desktop est 100 dans les quatre catégories.

Le candidat mobile est meilleur que la révision pré-optimisation sur le score (+3 points), le LCP (environ -402 ms) et le transfert (-52 390 octets), mais n’atteint pas les objectifs absolus ni le niveau de la production. Par rapport au précédent candidat `db1083f`, les deux séries ont la même plage de score (89–93) et des plages de LCP presque identiques (environ 3,02–3,62 s); le transfert actuel est inférieur de 3 278 octets. Les médianes de score et de LCP sont plus faibles dans la série actuelle, mais cette variation se situe dans des plages presque entièrement superposées. Je ne l’interprète donc pas comme une régression distincte démontrée du dernier commit; le déficit mobile reste réel et soumis à arbitrage.

Après refus, le diagnostic mobile du candidat donne performance 89 (89–94), LCP médian 3,585 s (3,023–3,609), TBT 92,5 ms, CLS 0 et les mêmes 511 874 octets. Ce diagnostic utilise le cookie de refus synthétique prévu par le script, avec les mêmes hôtes analytiques bloqués; il reste distinct des captures visuelles qui utilisent l’interface de refus réelle.

Le résumé de phases LCP médian du candidat mobile indique TTFB 457 ms, délai de découverte/chargement 791 ms, téléchargement de la ressource 1 022 ms et rendu de l’élément 750 ms. Les requêtes initiales mesurées comprennent environ 288,9 Ko de JavaScript et 73,4 Ko de polices. Ces phases orientent la suite de l’analyse; elles ne suffisent pas, à elles seules, à prouver la cause de chaque variation.

Les preuves compactes sont archivées sous [résumé](docs/design/homepage-redesign/creative-editorial/final-receipt/lighthouse/da14-49283925805/summary.md), [CSV complet des 39 mesures](docs/design/homepage-redesign/creative-editorial/final-receipt/lighthouse/da14-49283925805/measurements.csv), [résumé JSON](docs/design/homepage-redesign/creative-editorial/final-receipt/lighthouse/da14-49283925805/summary.json), [protocole et environnement](docs/design/homepage-redesign/creative-editorial/final-receipt/lighthouse/da14-49283925805/runner-and-protocol.json) et [scan des secrets](docs/design/homepage-redesign/creative-editorial/final-receipt/lighthouse/da14-49283925805/secret-scan.json). Les traces et rapports Lighthouse individuels volumineux restent dans l’artefact du workflow, lié ci-dessus.

### Proposition de suivi performance — sans issue doublon

La recherche a trouvé deux issues ouvertes : [#954 — recette et performance globale DA-14](https://github.com/Znybnl/growth/issues/954), dont le périmètre couvre explicitement les cinq passages, le diagnostic LCP/scripts/polices, les objectifs et les optimisations mesurées; et [#519 — performance mobile et Core Web Vitals](https://github.com/Znybnl/growth/issues/519), qui couvre les données de terrain et les Core Web Vitals. Je ne crée donc pas une troisième issue équivalente. Proposition à rattacher au suivi #954, avec #519 pour le volet terrain :

> **Titre proposé :** DA-14 — Réduire l’écart de performance mobile sans altérer la direction Creative Editorial
>
> **Résultat attendu :** identifier, puis corriger uniquement les coûts mobiles prouvés par les mesures; vérifier une amélioration reproductible du LCP et du transfert tout en conservant les photos, les illustrations, les interactions, l’accessibilité et le consentement.
>
> **Périmètre :** identifier l’élément LCP exact et mesurer son délai de découverte, sa priorité réseau et sa durée de téléchargement; examiner la concurrence entre ressources prioritaires; mesurer le chargement d’Inter/Manrope et leurs replis; analyser le JavaScript initial, l’hydratation et les tâches longues; comparer première visite et refus du consentement avec le même protocole; recueillir séparément les données terrain LCP/INP/CLS P75 dès qu’elles sont disponibles.
>
> **Critères :** au moins cinq passages alternés par cible/profil avec plages et résultats bruts; aucune conclusion au meilleur passage; objectifs laboratoire mobile issus de #954 (score ≥90, LCP ≤2,5 s, TBT ≤300 ms visé, CLS ≤0,1) évalués séparément; données terrain marquées N/D tant qu’elles sont insuffisantes; chaque optimisation reliée à une cause observée et réversible; aucune modification de consentement, de prix ou de contenu sans arbitrage propriétaire.
>
> **Non-régressions :** ne pas réduire les photos ou simplifier les compositions approuvées pour gonfler Lighthouse; garder les six démonstrations, les 40 modèles, le simulateur, les CTA et l’accessibilité; ne pas assimiler TBT à INP ni les scores laboratoire à des données terrain.

Cette proposition reste documentaire; aucun chantier d’optimisation et aucune nouvelle issue ne sont engagés dans cette PR.

### Consentement, analytique, données et limites de conformité

Les événements et propriétés sont vérifiés dans le code, les tests de consentement et le Quality Gate. Le flux cookieless v2 est explicitement indépendant du choix des cookies : il fonctionne avant choix, après refus et après retrait pour les routes autorisées. Le flux identifié v1 et Vercel Analytics ne démarrent qu’après acceptation; le refus ou le retrait bloque leurs nouvelles captures et nettoie leur stockage navigateur.

| Flux | Événements et propriétés prévues | Conservation côté navigateur / profil |
|---|---|---|
| Landing, PostHog v2 cookieless | `$pageview` sur route autorisée; `marketing_cta_clicked` avec code CTA, emplacement et variante; `marketing_demo_started` / `marketing_demo_completed` avec variante, spécialité et type de jeu. Champs communs : environnement, version, route normalisée, UTM courtes validées et domaine référent connu. | Pas de cookie, localStorage ni sessionStorage; SDK en mémoire; aucun profil individuel créé. |
| Inscription, PostHog v2 cookieless | `$pageview`; `signup_started`, `signup_failed`, `signup_completed`; seule méthode `email` ou `google` si applicable. | Pas de cookie, localStorage ni sessionStorage; pas d’identifiant de compte ni de profil marchand transmis. |
| Flux identifié v1 et Vercel Analytics | Événements explicites/pages vues autorisés après acceptation. Le flux PostHog peut relier le parcours au compte marchand; le seul e-mail de connexion peut figurer dans ce profil. | Préférence mémorisée dans un cookie jusqu’à 180 jours; le SDK identifié utilise une persistance cookie. Le retrait arrête les nouvelles captures et efface les clés locales de ce flux. |

Pour le v2, le serveur PostHog reçoit l’adresse IP, l’agent utilisateur et le nom d’hôte avec la requête afin de calculer son identifiant cookieless quotidien. Ces champs réseau ne sont pas ajoutés par Okado aux propriétés de l’événement. L’identifiant change chaque jour et le flux ne relie pas les visites entre les jours ou domaines. Les propriétés d’événement sont reconstruites par liste autorisée; aucune URL complète, fragment, coordonnée, donnée de joueur, identifiant de compte ou texte libre n’est prévu. Autocapture, pageleave, replay, enquêtes, tours, exceptions, performances et flags sont désactivés. Les pages de jeu public, leurs aperçus et les routes de retrait sont exclues.

La finalité documentée du v2 est de compter les pages publiques autorisées, les clics/démos de la vitrine et les jalons d’inscription, sans profil de personne ni funnel d’identité. Le choix « Gérer les cookies » couvre le flux identifié avec cookies et Vercel Analytics; il **n’arrête pas** le flux cookieless. La notice de confidentialité explique cette distinction, décrit les métadonnées réseau et indique `contact@okado.app` pour les demandes de droits, dont l’opposition lorsque ses conditions sont réunies. Elle indique aussi que le retrait ne supprime pas rétroactivement les événements déjà hébergés.

La préférence cookie de 180 jours n’est pas la durée de conservation des événements. Le dépôt ne contient pas la configuration de rétention effective PostHog. Le document produit renvoie aux paramètres et contrats du projet Okado **212872 / EU** pour cette durée. J’ai tenté une lecture en lecture seule après avoir explicitement ciblé `212872`; le connecteur a répondu HTTP 404. Je n’ai interrogé aucune donnée du projet Mediatrak `272039`. La rétention effective, les conditions PostHog applicables et le processus de suppression/opposition du flux v2 restent donc **non vérifiés dans le projet**. Une décision du propriétaire autorisant le flux cookieless est consignée dans #862; elle ne constitue ni une vérification des réglages actuels du projet, ni un avis juridique indépendant.

**Réserve potentiellement bloquante :** avant publication, confirmer les paramètres de rétention/contrat de 212872 et que l’information, la base applicable et le canal d’opposition sont adéquats pour le flux cookieless qui continue après refus. L’interface ne propose pas de désactivation séparée du v2; le canal documenté est une demande auprès du contact Okado. Les contrôles techniques ne sont pas une preuve juridique exhaustive. Aucune règle de consentement n’a été modifiée dans cette recette.

### Sécurité et dépendances

- Le correctif d’audit de PR [#944](https://github.com/Znybnl/growth/pull/944), commit `9ef68ad264a3c028ae91f362e307b8558486a0f7`, est ancêtre de `main` et du candidat. Il isole les caches npm et conserve le seuil à zéro vulnérabilité; il n’a pas mis à jour PostHog ni introduit d’override.
- Le lockfile du candidat utilise DOMPurify **3.5.1**; PostHog est **1.438.11**, sans modification de version liée à ce chantier.
- Audits lancés sur le candidat : `npm run check:dependencies` et `npm run check:dependencies:all` ont réussi, respectivement sans vulnérabilité de production et sans vulnérabilité dans l’audit complet; Next.js et `eslint-config-next` restent alignés en 16.4.6. Le Quality Gate correspondant est vert.
- Aucun avis critique ou autre avis de dépendance non accepté n’est révélé par ces contrôles. Cela ne remplace pas le suivi sécurité continu. L’issue #916 reste ouverte et séparée; aucun audit n’a été désactivé et aucune issue n’est clôturée.

### Production actuelle, fusion et retours arrière

| Projet Vercel | Dernier déploiement `main` READY observé | État du candidat / implication |
|---|---|---|
| `okado-index` — landing | SHA `849ef317189961bc68321503b4db3c70e6ee7975`; le déploiement `main` `d8a4d90` a été `CANCELED` par « skipping unaffected projects ». | Preview immuable du code `27eb060` `READY`; le changement de landing devrait rendre `okado-index` concerné après fusion. Vérifier le nouveau SHA production. |
| `growth` — application web | SHA `d8a4d90ee009db4659165c4a5c142f9543561055` en `READY`. | Le preview de branche `27eb060` a été annulé comme non affecté. Le diff web-app est limité à la page de preuve/dev et aux fixtures/tests; vérifier quand même si Vercel déploie ou saute ce projet après fusion. |

Les deux projets Vercel sont reliés au même dépôt et le comportement de build ignoré est déjà observable. Ne pas supposer que la fusion ne concerne que la landing; après fusion autorisée, vérifier les deux lignes, leurs états, leurs URL et leurs SHA. Le diff ne change aucun fichier .env*, vercel.json ou secret. Aucune migration n’est présente.

- **Candidat :** code applicatif `27eb060`; `main` `d8a4d90`; PR cible `main`, ouverte et techniquement fusionnable à la dernière lecture.
- **Checks du reçu final :** Quality Gate [run 49293867827](https://github.com/Znybnl/growth/actions/runs/49293867827) : **4/4 jobs réussis** sur le SHA de reçu `11e25edd4f35bc8207818eddbd876cf8bc29b85b`. Les checks Vercel `growth` et `okado-index` sont verts et les deux déploiements sont `READY` sur ce même SHA. Ce passage de rapport corrige uniquement la documentation. La configuration exacte des checks rendus obligatoires par la protection de branche n’est pas exposée par le connecteur GitHub utilisé; l’écran de fusion devra la confirmer.
- **Méthode recommandée :** squash. Le dépôt autorise le squash; la PR contient 151 commits, et la comparaison de travail se fait depuis le HEAD de `main` `d8a4d90`. Un squash conserve l’intégration indépendante de `main` et fournit un commit de refonte unique à suivre et à annuler. Ne pas fusionner automatiquement.
- **Déploiement :** une fusion vers `main` déclenchera le flux Git Vercel des projets liés; le contrôle « unaffected projects » peut en annuler un si le diff de son application ne le concerne pas. Attendre la décision du propriétaire, puis vérifier `okado-index` et `growth` en production avant toute annonce.
- **Variables/configuration :** ne changer aucune variable à l’occasion de la publication; conserver les variables existantes des deux projets. Aucune migration Supabase ni action manuelle de base n’est requise par le diff.
- **Retour arrière :** si un défaut post-fusion justifie un retour, ouvrir un commit/PR qui fait `git revert <sha-du-commit-squash-de-#909>` sur le `main` courant, puis laisser Vercel redéployer les applications touchées et recontrôler leurs SHA. Ne pas revert l’intégration de `main`, la PR sécurité #944, ni des changements marchands indépendants; ne pas utiliser reset ni force-push.
- **Fermeture automatique d’issues :** le titre, le corps de la PR actuel et les messages des commits ne contiennent pas de marqueur `Fixes #…`, `Closes #…` ou `Resolves #…`. Les références simples aux issues ne les clôturent pas. Maintenir les issues ouvertes.

### Contrôles post-publication à exécuter après autorisation

1. Vérifier le SHA déployé, l’état `READY` et l’URL de production des deux projets Vercel; déterminer explicitement si l’un a été ignoré comme non affecté.
2. Pour `www.okado.app` : HTTP 200, absence de `noindex` involontaire, canonical auto-référente, `robots.txt`, sitemap, métadonnées et JSON-LD FAQ uniques à dix questions.
3. Contrôler les polices Manrope/Inter, la photo Hero responsives, l’image et le clipPath, la navigation et les versions mobile/desktop.
4. Rejouer les six combinaisons de démo jusqu’au CTA contextuel, les 40 modèles, les filtres croisés, les aperçus et les navigations clavier/tactiles.
5. Tester le simulateur aux marchés France et Canada, les tarifs réellement affichés et FAQ, les quatre champs et curseurs, les cas invalides et les marges négatives.
6. Vérifier les CTA d’inscription, la transmission d’attribution validée, le parcours de connexion et le bon fonctionnement du tableau de bord marchand.
7. Vérifier consentement accepté, refusé et retiré; les flux v1/v2, le comportement post-refus, les propriétés allowlistées et l’absence de données personnelles inutiles. Ne pas considérer le test E2E comme validation juridique.
8. Confirmer les audits de sécurité applicables; surveiller les erreurs applicatives, le fonctionnement marchand, les conversions et la performance. Relever les données terrain P75 LCP/INP/CLS uniquement lorsque le volume suffit; distinguer ces valeurs de Lighthouse et les suivre dans #519.

### Issues et statuts

Les issues #910–#913, #916–#918, #924–#925, #942–#943, #954, #1002 et #519 restent ouvertes; cette mise à jour n’en modifie aucune. #954 et #519 sont les suivis de performance existants; aucune issue équivalente n’est créée. #996 reste inchangée et DA-15 n’est pas commencé. La PR #944 a été fusionnée avant cette recette; la PR #909 reste ouverte et n’est pas fusionnée.

## Archive — compte rendu antérieur au SHA `db1083f`

Toutes les sections qui suivent décrivent le reçu historique de `db1083f` et du commit documentation `35331e8`; elles ne remplacent pas les preuves ni résultats du rectificatif ci-dessus.

**Date de recette :** 14 décembre 2026
**PR :** [#909](https://github.com/Znybnl/growth/pull/909) — ouverte, non fusionnée
**SHA applicatif de l’ancienne recette :** `db1083f85efc5f4320b3f79c0a066cac7208a608`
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

Le [manifeste historique du reçu `35331e8`](https://github.com/Znybnl/growth/blob/35331e82dba48c916d972af70551a7b58bbfb1e6/docs/design/homepage-redesign/creative-editorial/final-receipt/manifest.json) appartient à l’ancien SHA `db1083f`. Le manifeste courant se trouve dans le rectificatif en tête de ce document et est rattaché à `27eb060`.

| Référence | Desktop | Mobile |
|---|---|---|
| Maquette D+ approuvée | [1440](docs/design/homepage-redesign/d-plus/mockup-complete/screenshots-review/full/page-1440.webp) | [390](docs/design/homepage-redesign/d-plus/mockup-complete/screenshots-review/full/page-390.webp) |
| Production fraîche `849ef31` | [1440](docs/design/homepage-redesign/creative-editorial/final-receipt/production-849ef31/full-page/1440x900.webp) | [390](docs/design/homepage-redesign/creative-editorial/final-receipt/production-849ef31/full-page/390x844.webp) |
| Candidate avant optimisation `487ed67` | [1440](docs/design/homepage-redesign/creative-editorial/lot-d/captures/final-487ed67/1440x900-full-page.webp) | [390](docs/design/homepage-redesign/creative-editorial/lot-d/captures/final-487ed67/390x844-full-page.png) |
| Candidate précédent `db1083f` | [1440](https://github.com/Znybnl/growth/blob/35331e82dba48c916d972af70551a7b58bbfb1e6/docs/design/homepage-redesign/creative-editorial/final-receipt/full-page/1440x900.webp) | [390](https://github.com/Znybnl/growth/blob/35331e82dba48c916d972af70551a7b58bbfb1e6/docs/design/homepage-redesign/creative-editorial/final-receipt/full-page/390x844.png) |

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
