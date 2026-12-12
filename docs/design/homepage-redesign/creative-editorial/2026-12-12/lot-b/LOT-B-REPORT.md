# Lot B — Galerie des modèles et espace marchand

**Date de recette :** 12 décembre 2026

**PR :** [#909](https://github.com/Znybnl/growth/pull/909), laissée ouverte et non fusionnée.

**Code applicatif livré :** `7044ca6` (`feat(landing): complete Creative Editorial lot B`).

**Révision utilisée par le benchmark et les captures :** `7a50883` (`fix(ci): repair DA-14 Lighthouse comparison workflow`). Ce commit ne modifie pas le code applicatif du lot B.

## Résultat

La galerie présente les **40 modèles existants** du catalogue (20 roues et 20 tickets à gratter), avec des filtres par activité et par mécanique, un rail défilant et un aperçu agrandi. L’espace marchand présente six familles de preuves : tableau de bord, éditeur, réglage des lots, affiches, retrait d’un gain, contacts et consentements. Les captures utilisées sont issues du produit ou d’un environnement de développement documenté; aucun écran produit supplémentaire n’a été inventé.

Le suivi de contacts utilise une fixture locale synthétique avec `example.test`. Aucune donnée client réelle n’est incluse dans les captures ou le code.

## Captures

Les captures candidates ont été prises sur le build de production local exact, aux largeurs 1920, 1440, 1280, 1152, 1024, 768, 390 et 320 px (neuf configurations avec les deux hauteurs 1280). Elles sont accompagnées d’un manifeste avec le commit, les ressources vérifiées et les résultats responsive.

- [Pleine page candidate — 1440 × 900](captures/candidate-7a50883/1440x900/full-page.webp)
- [Galerie — 1440 px](captures/candidate-7a50883/1440x900/modeles.webp) · [390 px](captures/candidate-7a50883/390x844/modeles.webp) · [320 px](captures/candidate-7a50883/320x844/modeles.webp)
- [Espace marchand — 1440 px](captures/candidate-7a50883/1440x900/merchant.webp) · [390 px](captures/candidate-7a50883/390x844/merchant.webp) · [320 px](captures/candidate-7a50883/320x844/merchant.webp)
- Comparatifs **maquette D+ / version applicative avant lot B / lot B** : [galerie desktop](comparisons/modeles-1440-triptych.webp), [galerie mobile](comparisons/modeles-390-triptych.webp), [espace marchand desktop](comparisons/merchant-1440-triptych.webp), [espace marchand mobile](comparisons/merchant-390-triptych.webp). La maquette approuvée sert de référence de composition; les deux captures applicatives montrent l’évolution de la direction artistique Creative Editorial.
- [États des filtres, aperçus et six familles marchandes sur desktop et mobile](captures/candidate-7a50883/states/manifest.json). Les 30 images individuelles sont dans le même dossier : filtres des quatre activités, filtres des mécaniques, aperçu Beauty Pop, et six cartes marchandes à 1440 et 390 px.
- [Référence du manifeste responsive candidate](captures/candidate-7a50883/manifest.json) · [captures avant lot B](captures/baseline-6456546/manifest.json).

Les filtres affichent les modèles correspondant aux secteurs réels du catalogue. Le filtre Beauté présente 12 modèles, roues et tickets confondus. L’aperçu conserve les proportions de sa ressource source et n’utilise pas de recadrage `cover`.

## Tests et contrôles

- `npm run lint --workspace @okado/landing-page` : réussi.
- `npm run build --workspace @okado/landing-page` : réussi avec les variables de fixture CI PostHog.
- `npm run check:homepage-gallery --workspace @okado/landing-page` : réussi; 40 modèles, 20 roues, 20 tickets, 4 901 994 octets de ressources catalogue.
- E2E complet de la landing, quatre projets responsive : **302 réussis, 74 ignorés explicitement par les filtres de projet, 0 échec**. Exécuté avec `NEXT_PUBLIC_POSTHOG_KEY=phc_consent_fixture` et `NEXT_PUBLIC_POSTHOG_ENABLED=true`.
- E2E ciblé galerie et aperçu des 40 modèles : **40 réussis, 8 ignorés par les filtres de projet, 0 échec**.
- `capture-lot-b.mjs` : neuf configurations de viewport vérifiées; Manrope disponible, 51 images décodées par configuration, aucune image cassée ni débordement horizontal.
- `npm run capture:lot-b-states --workspace @okado/landing-page` : 30 captures générées; assertion des décomptes de modèles filtrés, six cartes marchandes et absence de débordement; aucune erreur JavaScript.
- Contrôles d’accessibilité automatisés axe-core et clavier : passés dans la suite ciblée. Les tests de consentement bloquent les requêtes analytiques dans les captures locales.

Les quatre anciennes assertions de ratio de l’aperçu correspondaient au même modèle, « Vert bouteille & rubans », répété dans les projets responsive. Le test utilisait à tort un ratio fixe de viewport (390/844) au lieu du ratio réel de sa source (780/1480). L’assertion a été rendue dépendante des dimensions réelles du catalogue; les 40 aperçus passent désormais, sans recadrer le visuel.

Commandes de recette :

```powershell
$env:NEXT_PUBLIC_POSTHOG_KEY = "phc_consent_fixture"
$env:NEXT_PUBLIC_POSTHOG_ENABLED = "true"
npm run lint --workspace @okado/landing-page
npm run build --workspace @okado/landing-page
npm run check:homepage-gallery --workspace @okado/landing-page
npm run test:e2e --workspace @okado/landing-page -- --workers=2
```

Dans un premier terminal, garder le serveur de production local actif :

```powershell
npm run start --workspace @okado/landing-page -- --port 3200
```

Dans un second terminal, générer les captures :

```powershell
npm run capture:lot-b --workspace @okado/landing-page -- --out docs/design/homepage-redesign/creative-editorial/2026-12-12/lot-b/captures/candidate-7a50883
npm run capture:lot-b-states --workspace @okado/landing-page -- --out docs/design/homepage-redesign/creative-editorial/2026-12-12/lot-b/captures/candidate-7a50883/states
```

Le serveur `next start` reste actif pendant les deux commandes de capture. La collecte PostHog de production n’est pas utilisée pour la recette.

## Lighthouse — mesure reproductible

Le workflow GitHub Actions [DA-14, run 49009948529](https://github.com/Znybnl/growth/actions/runs/49009948529) a terminé avec succès le 12 décembre 2026. Il a produit 30 audits de première visite et 9 audits distincts avec consentement refusé, en alternant les cibles et les profils. Les médianes et plages sont dans [`summary.md`](lighthouse/7a50883/summary.md); les rapports détaillés et traces sont conservés dans l’artefact du workflow, avec une rétention GitHub de 30 jours.

| Cible | Profil | Performance | Accessibilité | Bonnes pratiques | SEO Lighthouse | LCP médian | Transfert médian | TBT médian | CLS |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Production `727bdf3` | Mobile | 95 (94–95) | 100 | 100 | 100 | 2 858 ms | 382 328 o | 120 ms | 0 |
| Avant lot B `802e016` | Mobile | 89 (88–93) | 100 | 100 | 100 | 3 621 ms | 554 308 o | 118 ms | 0 |
| Candidat `7a50883` | Mobile | 87 (86–88) | 100 | 100 | 100 | 3 921 ms | 558 408 o | 122 ms | 0 |
| Production `727bdf3` | Desktop | 100 | 100 | 100 | 100 | 635 ms | 486 008 o | 0 ms | 0 |
| Avant lot B `802e016` | Desktop | 100 | 100 | 100 | 100 | 744 ms | 539 759 o | 0 ms | 0 |
| Candidat `7a50883` | Desktop | 100 | 100 | 100 | 100 | 792 ms | 543 859 o | 0 ms | 0 |

La comparaison avec la production couvre la refonte antérieure et le lot B : elle ne permet pas d’attribuer à ce lot l’écart mobile de −8 points et de +1 063 ms de LCP. L’incrément du lot B par rapport à la référence juste avant ce lot est de −2 points et +300 ms de LCP au premier passage mobile, avec une plage LCP qui recouvre celle de la référence; le transfert augmente de 4 100 octets (0,74 %), le TBT de 4 ms et le CLS reste nul. Dans le contrôle distinct après refus du consentement, le candidat mesure −1 point et +16 ms de LCP par rapport à cette référence. Ces résultats ne montrent pas de régression systématique significative imputable au lot B; le LCP mobile absolu reste un écart hérité de la refonte précédente et doit rester visible pour la validation propriétaire.

Les scores Lighthouse SEO sont mesurés sur des builds locaux. Le déploiement Vercel de prévisualisation conserve volontairement l’en-tête `X-Robots-Tag: noindex`; son score SEO Lighthouse ne prouve pas l’indexabilité. La future version de production n’est pas publiée dans le cadre de ce lot.

## CI, préversion et écarts

- Deux directions graphiques statiques pour une reprise du lot B ont été archivées dans [`proposals/README.md`](proposals/README.md), avec les captures desktop/tablette/mobile, l’inventaire des 40 modèles et l’audit des ressources marchandes. Recommandation : A — Galerie vitrine. L’arbitrage propriétaire reste en attente; aucun composant applicatif n’a été modifié.

- Le benchmark CI est **réussi**. Les deux anciens lancements Lighthouse sans jobs provenaient de l’indentation YAML invalide du workflow DA-14; le correctif est inclus dans `7a50883`. Ils ne sont pas comptés comme des mesures réussies.
- Le statut combiné du commit `7a50883` montre les déploiements Vercel `okado-index` et `growth` réussis. La vérification finale du commit qui contiendra ce rapport et de ses checks reste à effectuer après publication.
- Préversion de référence vérifiée : [growth — commit `7a50883`](https://growth-n6ffrb3jb-pierrehbrunelle-8100s-projects.vercel.app/). En-tête `X-Robots-Tag: noindex` confirmé. L’URL de la préversion du dernier commit de la PR est fournie dans la description de la PR après sa vérification.
- Écart résiduel à arbitrer à la réception : performance mobile et LCP absolus de la refonte complète face à la production. Le comparatif différentiel du lot B et les diagnostics avec consentement refusé sont documentés ci-dessus.
- Les issues de suivi #910–#913, #914, #917, #918, #924 et #925 restent ouvertes. Le chantier de sécurité #916 reste séparé.

**Aucune fusion ni publication en production n’a été effectuée.**
