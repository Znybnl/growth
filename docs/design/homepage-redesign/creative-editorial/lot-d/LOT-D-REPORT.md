# OKADO — Réception du lot D

## Synthèse

Le lot D met en œuvre DA-11 (rentabilité et tarification) et DA-12 (FAQ, CTA final et footer) dans la PR #909. Trois finitions du lot C décrites dans le brief ont également été conservées dans le candidat : cadrage VIS-30, espaces insécables pour les ponctuations/montants, et rapprochement responsive des suggestions de récompenses. Les sections antérieures validées et le calcul métier du simulateur ont été préservés.

- **Commit applicatif testé :** [`487ed672785a1f4f94503638bc46f18665d0df40`](https://github.com/Znybnl/growth/commit/487ed672785a1f4f94503638bc46f18665d0df40)
- **Référence visuelle avant lot D :** `729dfdfcf6044424d5e1051682032f96c9f29215`
- **Production de référence :** `849ef317189961bc68321503b4db3c70e6ee7975`
- **PR :** [#909 — refonte de la landing](https://github.com/Znybnl/growth/pull/909)

Le rapport et les preuves sont ajoutés à la branche de la PR après le commit applicatif. Les captures applicatives ci-dessous correspondent au SHA applicatif testé, pas à une version intermédiaire ; les commits documentaires ne changent pas ce code.

## Réalisations

### DA-11 — Rentabilité et tarification

- Le composant réel `BreakEven`, ses formules, hypothèses, bornes, valeurs initiales et états invalides sont préservés.
- Les quatre champs numériques et les quatre curseurs restent synchronisés.
- La tarification réelle continue de venir de `LocalizedPrice`, avec le contenu localisé France/Canada et les conditions commerciales existantes.
- Le seuil de rentabilité, les coûts, l'explication dynamique et les précautions de simulation sont présentés dans une composition éditoriale Manrope.
- Aucun nouveau prix, avantage commercial, garantie ou fonctionnalité n'a été ajouté.

### DA-12 — FAQ, CTA final et footer

- Les dix questions/réponses, les éléments natifs `details`/`summary`, l'ancre `#faq`, les liens et le JSON-LD FAQ existant sont conservés sans second schéma.
- Le CTA final garde ses deux actions, ses attributions et événements analytiques, sa réassurance et le décor SVG transparent.
- Le footer conserve le logo et les liens réels. Son style est limité à la homepage.
- Playfair Display reste disponible aux autres routes ; elle n'est plus utilisée par ces compositions de la homepage.

## Vérifications réellement effectuées

Sur le commit applicatif `487ed67` :

| Vérification | Résultat |
|---|---|
| `npm run lint:landing` | Réussi |
| `NEXT_PUBLIC_POSTHOG_KEY=phc_local_capture_only npm run build:landing` | Réussi ; TypeScript réussi, 75 pages prérendues |
| E2E ciblés FAQ / navigation / accessibilité | `homepage-da13.spec.ts --project=desktop` : 6 réussites |
| E2E marketing et lots précédents | `da-08-da-09.spec.ts marketing-brand-faq.spec.ts --project=desktop` : 6 réussites |
| Projet E2E mobile complet | 71 réussites, 23 exclusions prévues, aucun échec |
| Suite E2E complète | Premier passage : 301 réussites, 74 exclusions prévues, puis arrêt d'un worker Windows sur `google-profile-restaurant-guide.spec.ts` (code `3221226505`). Le test concerné a réussi seul à la relance (1 réussite). Il n'y a donc pas eu un unique passage complet sans incident ; le test isolé et la matrice mobile ont été validés séparément. |

Les assertions de consentement et de suivi sont aussi vérifiées par le script de capture : le refus est effectué dans l'interface, aucune requête analytics n'est émise après ce refus, et aucune erreur de page, ressource locale en échec ou image/police cassée n'a été observée sur les neuf formats capturés.

### Responsive et captures

Le script a contrôlé 1920×1080, 1440×900, 1280×720, 1280×600, 1152×900, 1024×900, 768×1024, 390×844 et 320×844. Il a constaté zéro débordement horizontal et vérifié les polices calculées. Les manifests donnent les résultats détaillés et l'horodatage.

- [Comparatifs avant/après, captures et états de la FAQ/CTA/footer](captures/)
- [Page complète — avant lot D, 1440×900](captures/before-729dfdf/1440x900-full-page.webp)
- [Page complète — après lot D, 1440×900](captures/final-487ed67/1440x900-full-page.webp)
- [Page complète — avant lot D, 390×844](captures/before-729dfdf/390x844-full-page.png)
- [Page complète — après lot D, 390×844](captures/final-487ed67/390x844-full-page.png)
- [FAQ ouverte — 1440×900](captures/final-487ed67/1440x900-faq-open.webp)
- [CTA final — 1440×900](captures/final-487ed67/1440x900-final-cta.webp)
- [Footer — 390×844](captures/final-487ed67/390x844-footer.webp)
- [Manifeste des captures finales](captures/final-487ed67/manifest.json)
- [Script de capture](../../../../../apps/landing-page/scripts/capture-lot-d.mjs)

Les captures ont été produites sur le commit applicatif testé, après refus du consentement par le parcours visible dans l'interface. L'inspection visuelle desktop et mobile a été faite. Les états Canada/France, plusieurs cas limites du simulateur et les transitions sont également inclus dans les répertoires `before-729dfdf` et `final-487ed67`.

### Lighthouse — benchmark comparatif reproductible

Le protocole a exécuté cinq audits par profil et cible pour la série de première visite (30 mesures), plus trois diagnostics mobiles après refus du consentement par cible (9 mesures), soit **39 audits complets**, avec profils Chrome réinitialisés à chaque audit. Outils : Windows 11 x64, Node 22.23.5, Chrome for Testing 152.0.7977.82, Lighthouse 13.4.1. Les hôtes PostHog et Vercel Live ont été bloqués pendant les audits. Les médianes et plages ci-dessous incluent tous les résultats valides ; aucune sélection du meilleur passage n'a été faite.

#### Première visite (médianes)

| Cible | Profil | Performance | Accessibilité | Bonnes pratiques | SEO | LCP médian | Transfert |
|---|---|---:|---:|---:|---:|---:|---:|
| Production | Mobile | 95 | 100 | 100 | 100 | 2,832 s | 382 kB |
| Avant lot D | Mobile | 87 | 97 | 100 | 100 | 3,946 s | 562 kB |
| Candidat lot D | Mobile | 87 | 97 | 100 | 100 | 3,768 s | 564 kB |
| Production | Desktop | 100 | 100 | 100 | 100 | 0,622 s | 486 kB |
| Avant lot D | Desktop | 100 | 100 | 100 | 100 | 0,774 s | 548 kB |
| Candidat lot D | Desktop | 100 | 100 | 100 | 100 | 0,783 s | 550 kB |

**Écart lot D vs référence avant lot D :** score Performance mobile identique (87), LCP médian inférieur d'environ 178 ms, transfert supérieur d'environ 2,1 kB (0,37 %). Sur desktop, médiane de performance identique (100), LCP supérieur d'environ 9 ms et environ 2,1 kB transférés en plus. Au vu des plages mobiles larges (candidate LCP 3,313–3,951 s), ces écarts ne montrent pas de régression significative imputable au lot D.

**Écart de la refonte entière vs production :** le candidat mobile est à 87 contre 95 pour la production, avec un LCP médian supérieur d'environ 936 ms et environ 182 kB transférés en plus (+47,6 %). C'est un déficit global préexistant au lot D, qui reste à traiter dans la recette globale approuvée séparément ; le lot D n'a pas essayé de corriger les sections antérieures.

Le score mobile Accessibilité à 97 est associé aux audits Lighthouse `color-contrast` et `label-content-name-mismatch`, déjà présents avant lot D. Les tests axe ciblés du candidat ont réussi. L'audit Lighthouse mobile après refus du consentement est distinct et très variable (3 mesures par cible) : candidat 82, plage 58–86 ; avant lot D 73, plage 59–74. Ces petits échantillons ne permettent pas de conclure à une tendance. La réserve antérieure du lot C (90→86 et LCP 3,316→3,911 s après refus) demeure à investiguer.

- [Synthèse complète et plages](lighthouse/487ed67-final/summary.md)
- [Mesures tabulaires](lighthouse/487ed67-final/measurements.csv)
- [Protocole](lighthouse/487ed67-final/runner-and-protocol.json)
- [Rapports Lighthouse, traces et journaux DevTools (ZIP)](lighthouse/487ed67-final/raw-reports-traces-devtools-487ed67.zip)

Le benchmark a dû être relancé après un premier échec de démarrage (`spawn npm ENOENT`) ; le runner a ensuite utilisé le chemin explicite de npm. Les 39 audits terminés sont valides. Trois worktrees de code ont été préparés en série ; une seule installation `npm ci` sur cache vierge a ensuite été partagée par jonctions locales pour économiser l'espace. Ce n'était pas trois installations indépendantes. Les modifications temporaires de `next.config.ts` utilisées pour cette mesure ont été restaurées et ne font pas partie du candidat.

## SEO, préversion et CI

- La préversion Vercel est protégée par SSO en accès direct et sert bien `X-Robots-Tag: noindex`. Le HTML authentifié comprend le tarif, la FAQ et le CTA.
- La production reste indexable : réponse HTTP 200, canonical `https://www.okado.app`, `robots.txt` autorisant l'exploration et sitemap déclaré.
- Les seuls checks distants publiés sur le SHA applicatif observé sont les déploiements Vercel `growth` et `okado-index`, réussis. **Aucun Quality Gate GitHub n'est publié** : les checks Vercel ne sont pas présentés comme une CI complète.
- La PR reste ouverte et non fusionnée. Elle n'est pas fusionnable actuellement à cause de conflits avec `main`; l'issue [#1002](https://github.com/Znybnl/growth/issues/1002) suit ce sujet.
- Les issues de suivi restent ouvertes. Aucun auto-merge, clôture d'issue ou déploiement de production n'a été effectué.

La préversion vérifiée du code applicatif testé est `https://okado-index-f2wtzhdbl-pierrehbrunelle-8100s-projects.vercel.app/` : état READY, contenu du SHA `487ed67` et en-tête `X-Robots-Tag: noindex`. Le commit de preuves `c6c707c` n'a changé que les documents et captures. Sur ce HEAD, les deux checks Vercel (`growth` et `okado-index`) sont verts. L'API Vercel a refusé la lecture de la liste des déploiements (403) et le CLI n'est pas installé dans cet environnement ; le lien fourni ci-dessus est donc celui du déploiement applicatif READY effectivement vérifié, et non une URL devinée à partir du check.

## Écarts et feuille de route proposée pour la recette globale

Ces actions restent distinctes du lot D et **ne sont pas lancées par ce rapport** :

1. Résoudre les conflits `main` / PR #909 dans le chantier suivi par #1002, puis refaire lint, build, E2E et checks requis sur le résultat intégré.
2. Obtenir et vérifier le Quality Gate CI applicable ; ne pas assimiler les déploiements Vercel à ce contrôle.
3. Traiter le LCP et le poids mobile de la refonte entière à partir des traces publiées, avec comparaison première visite et refus du consentement.
4. Réexaminer chargement des polices, consentement, analytics, accessibilité/contraste, SEO, liens internes et non-régressions.
5. Rejouer les captures et mesures sur le commit final intégré, puis consigner un plan de retour arrière couvrant tous les commits de la refonte.

La PR #909 reste en attente de réception du propriétaire ; ce rapport ne constitue pas une demande de fusion.
