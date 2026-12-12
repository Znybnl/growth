# Lot B — Galerie des modèles et espace marchand

**Date des captures et du benchmark :** 12 décembre 2026 ; **vérifications finales :** 13 décembre 2026.

**PR :** [#909](https://github.com/Znybnl/growth/pull/909), laissée ouverte et non fusionnée.

**Code applicatif du lot B initial :** `7044ca6` (`feat(landing): complete Creative Editorial lot B`).

**Intégration A+ :** `6c129da4661840be7216f1a9006448d1e1a57a89` (`feat(landing): integrate Creative Editorial lot B A+`).

**Révision utilisée par le benchmark et les captures :** `7a50883` (`fix(ci): repair DA-14 Lighthouse comparison workflow`). Ce commit ne modifie pas le code applicatif du lot B.

## Résultat

La galerie présente les **40 modèles existants** du catalogue (20 roues et 20 tickets à gratter), avec des filtres par activité et par mécanique, un rail défilant et un aperçu agrandi. L’espace marchand présente six familles de preuves : tableau de bord, éditeur, réglage des lots, affiches, retrait d’un gain, contacts et consentements. Les captures utilisées sont issues du produit ou d’un environnement de développement documenté; aucun écran produit supplémentaire n’a été inventé.

Le suivi de contacts utilise une fixture locale synthétique avec `example.test`. Aucune donnée client réelle n’est incluse dans les captures ou le code.

## Variante A+ intégrée

La proposition A a été retenue comme base et enrichie conformément à l’arbitrage propriétaire A+. La galerie garde les 40 modèles réels et ses interactions; le fond prune utilise le SVG organique fourni. L’espace marchand est organisé en cinq compositions contenant toujours les six familles fonctionnelles.

- **Dashboard :** l’illustration vectorielle `dashboard-editorial-premium.svg` du propriétaire remplace la capture uniquement dans la mise en scène marketing. Le titre et le texte descriptif sont du HTML sur le vert éditorial `#D9EF98`; le SVG reste décoratif, garde son ratio 760 × 480 et s’agrandit à l’ouverture. Les captures authentiques du dashboard restent archivées dans `da-08-09/merchant/`.
- **Récompenses et supports :** les deux familles partagent une composition, avec le SVG de cadeau fourni, les valeurs existantes en HTML, et l’affiche Maison Sépia assortie à son vrai jeu. Aucun faux format A5 n’a été créé.
- **Gains :** un véritable QR individuel côté client et la capture authentique du suivi marchand sont reliés visuellement; les quatre étapes et le lien produit sont conservés.
- **Contacts :** la capture de contacts reste consultable; les deux états de consentement sont maintenant décrits en HTML. Le consentement reste facultatif et indépendant du jeu et des gains.

Les SVG fournis sont dans `apps/landing-page/public/images/homepage/creative-editorial/`. Les captures sources dashboard sont inchangées.

## Captures

Les captures candidates ont été prises sur le build de production local exact, aux largeurs 1920, 1440, 1280, 1152, 1024, 768, 390 et 320 px (neuf configurations avec les deux hauteurs 1280). Elles sont accompagnées d’un manifeste avec le commit, les ressources vérifiées et les résultats responsive.

- [Pleine page candidate — 1440 × 900](captures/candidate-7a50883/1440x900/full-page.webp)
- [Galerie — 1440 px](captures/candidate-7a50883/1440x900/modeles.webp) · [390 px](captures/candidate-7a50883/390x844/modeles.webp) · [320 px](captures/candidate-7a50883/320x844/modeles.webp)
- [Espace marchand — 1440 px](captures/candidate-7a50883/1440x900/merchant.webp) · [390 px](captures/candidate-7a50883/390x844/merchant.webp) · [320 px](captures/candidate-7a50883/320x844/merchant.webp)
- Comparatifs **maquette D+ / version applicative avant lot B / lot B** : [galerie desktop](comparisons/modeles-1440-triptych.webp), [galerie mobile](comparisons/modeles-390-triptych.webp), [espace marchand desktop](comparisons/merchant-1440-triptych.webp), [espace marchand mobile](comparisons/merchant-390-triptych.webp). La maquette approuvée sert de référence de composition; les deux captures applicatives montrent l’évolution de la direction artistique Creative Editorial.
- [États des filtres, aperçus et six familles marchandes sur desktop et mobile](captures/candidate-7a50883/states/manifest.json). Les 30 images individuelles sont dans le même dossier : filtres des quatre activités, filtres des mécaniques, aperçu Beauty Pop, et six cartes marchandes à 1440 et 390 px.
- [Référence du manifeste responsive candidate](captures/candidate-7a50883/manifest.json) · [captures avant lot B](captures/baseline-6456546/manifest.json).

Les filtres affichent les modèles correspondant aux secteurs réels du catalogue. Le filtre Beauté présente 12 modèles, roues et tickets confondus. L’aperçu conserve les proportions de sa ressource source et n’utilise pas de recadrage `cover`.

### Captures de la variante A+ — build exact `6c129da`

Les captures ont été produites sur `next start` à partir du build correspondant au commit applicatif `6c129da4661840be7216f1a9006448d1e1a57a89`, le 12 décembre 2026 à 22:38 UTC. Le cookie de consentement est réglé sur refus et les requêtes analytiques sont bloquées. Le script contrôle le chargement de Manrope, décode les images des deux sections et relève les erreurs navigateur et le débordement horizontal.

| Viewport | Pleine page | Galerie | Espace marchand |
|---|---|---|---|
| 1440 × 900 | [WebP pleine page](captures/a-plus-final/1440x900/full-page.webp) | [Section](captures/a-plus-final/1440x900/modeles.webp) | [Section](captures/a-plus-final/1440x900/merchant.webp) |
| 768 × 1024 | [WebP pleine page](captures/a-plus-final/768x1024/full-page.webp) | [Section](captures/a-plus-final/768x1024/modeles.webp) | [Section](captures/a-plus-final/768x1024/merchant.webp) |
| 390 × 844 | [PNG pleine page](captures/a-plus-final/390x844/full-page.png) | [Section](captures/a-plus-final/390x844/modeles.webp) | [Section](captures/a-plus-final/390x844/merchant.webp) |
| 320 × 844 | [PNG pleine page](captures/a-plus-final/320x844/full-page.png) | [Section](captures/a-plus-final/320x844/modeles.webp) | [Section](captures/a-plus-final/320x844/merchant.webp) |

Les longues pleines pages mobiles sont au format PNG, car leur hauteur dépasse la limite d’encodage WebP; les captures de section restent en WebP. Le manifeste couvre neuf formats entre 1920 et 320 px : [manifest responsive A+](captures/a-plus-final/manifest.json). Manrope est disponible et les 48 images des sections sont décodées à chaque viewport; aucune image cassée ni largeur horizontale excédentaire n’a été relevée.

Le [manifeste des 30 états A+](captures/a-plus-final/states-receipt/manifest.json) relie les captures des cinq activités, des trois mécaniques, de l’aperçu agrandi et des six familles marchandes sur desktop et mobile. Il comprend les sélecteurs mobiles réellement utilisés; la capture des familles garde les cinq compositions sans perdre la séparation récompenses/supports.

Comparaison directe **Lot B initial / maquette A / A+ intégrée** :

- Galerie : [Lot B initial](captures/candidate-7a50883/1440x900/modeles.webp) · [maquette A](proposals/captures/2026-12-12/option-a-modeles-1440x900.webp) · [A+](captures/a-plus-final/1440x900/modeles.webp).
- Espace marchand : [Lot B initial](captures/candidate-7a50883/1440x900/merchant.webp) · [maquette A](proposals/captures/2026-12-12/option-a-suivi-1440x900.webp) · [A+](captures/a-plus-final/1440x900/merchant.webp).
- Mobile — galerie : [Lot B initial](captures/candidate-7a50883/390x844/modeles.webp) · [maquette A](proposals/captures/2026-12-12/option-a-modeles-390x844.webp) · [A+](captures/a-plus-final/390x844/modeles.webp).
- Mobile — espace marchand : [Lot B initial](captures/candidate-7a50883/390x844/merchant.webp) · [maquette A](proposals/captures/2026-12-12/option-a-suivi-390x844.webp) · [A+](captures/a-plus-final/390x844/merchant.webp).

## Tests et contrôles

- `npm run lint --workspace @okado/landing-page` : réussi.
- `npm run build --workspace @okado/landing-page` : réussi avec les variables de fixture CI PostHog.
- `npm run check:homepage-gallery --workspace @okado/landing-page` : réussi; 40 modèles, 20 roues, 20 tickets, 4 901 994 octets de ressources catalogue.
- Recette E2E ciblée après intégration A+ : **36 tests réussis, 8 ignorés par les filtres de projet, 0 échec** (44 tests répartis sur desktop, tablette, mobile et petit mobile). Elle couvre les compositions A+, les filtres et aperçus de la galerie, les six scénarios de démonstration, l’inscription, le redémarrage, la confidentialité et les dimensions responsive. `axe-core` audite le Hero, la démo, la galerie, l’espace marchand et les exemples de lots.
- Suite E2E complète après A+ (`--workers=2`, quatre projets) : **297 réussis, 74 ignorés par filtres, 5 échecs** sur 376 cas. Les échecs observés : trois timeouts/états transitoires desktop (DA-04/05, débordement mesuré par DA-12, ancre DA-13) et deux timeouts de navigation SEO sous forte charge (projets tablet et small-mobile). Ces échecs du run complet ne sont pas masqués ni comptés comme réussis.
- Contre-vérifications ciblées avec un seul worker : DA-04/05 et DA-12 réussissent; DA-13 réussit lors d’un lancement isolé. Les deux tests SEO défaillants réussissent aussi dans les projets concernés, avec **4 réussites sur 4**. Il s’agit d’échecs non reproduits lors des relances isolées; le run E2E complet reste toutefois non vert et les timeouts sous charge sont un écart de fiabilité à surveiller.
- Captures A+ locales : neuf largeurs de 1920 à 320 px; aucune erreur JavaScript, image manquante ou largeur horizontale excédentaire; Manrope disponible. Les états galerie et six familles marchandes ont été vérifiés sur 1440 et 390 px.

### Résultats antérieurs à l’A+ — candidat `7a50883`

Les mesures suivantes décrivent le lot B avant l’arbitrage A+. Elles ne sont pas présentées comme des tests du nouveau code.

- E2E complet de la landing, quatre projets responsive : **302 réussis, 74 ignorés explicitement par les filtres de projet, 0 échec**. Exécuté avec `NEXT_PUBLIC_POSTHOG_KEY=phc_consent_fixture` et `NEXT_PUBLIC_POSTHOG_ENABLED=true`.
- E2E ciblé galerie et aperçu des 40 modèles : **40 réussis, 8 ignorés par les filtres de projet, 0 échec**.
- `capture-lot-b.mjs` : neuf configurations de viewport vérifiées; Manrope disponible, 51 images décodées par configuration, aucune image cassée ni débordement horizontal.
- `npm run capture:lot-b-states --workspace @okado/landing-page` : 30 captures générées; assertion des décomptes de modèles filtrés, six cartes marchandes et absence de débordement; aucune erreur JavaScript.
- Contrôles d’accessibilité automatisés axe-core et clavier : passés sur le candidat `7a50883`. Les tests de consentement bloquent les requêtes analytiques dans les captures locales.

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

Le workflow GitHub Actions [DA-14, run 49035850177](https://github.com/Znybnl/growth/actions/runs/49035850177) a réussi le 12 décembre 2026. Il a construit la production `727bdf3f8b16e78ade10d3ff5673741a8c96d903`, la référence pré-A+ `802e0163121e6d2decbd3579ce9a00f030011296` et le candidat `6c129da4661840be7216f1a9006448d1e1a57a89`, avec Ubuntu 24.04, Node 22.23.5, Chrome 152.0.7977.82 et Lighthouse 13.4.1.

Le run comprend 30 mesures de première visite (cinq par cible et profil), plus 9 mesures distinctes après refus du consentement. Les médianes et plages sont calculées sur toutes les mesures valides, sans sélection du meilleur résultat. Le [résumé DA-14 et l’artefact des 39 rapports](https://github.com/Znybnl/growth/actions/runs/49035850177) sont conservés 30 jours; l’analyse de secrets n’a trouvé aucune donnée de credential.

| Cible | Profil | Performance | Accessibilité | Bonnes pratiques | SEO Lighthouse | LCP médian | Transfert médian | TBT médian | CLS |
|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Production `727bdf3` | Mobile | 95 (94–95) | 100 | 100 | 100 | 2 851 ms (2 832–2 879) | 382 327 o | 105 ms (92–139) | 0 |
| Référence pré-A+ `802e016` | Mobile | 88 (88–89) | 100 | 100 | 100 | 3 756 ms (3 742–3 772) | 554 301 o | 108 ms (93–121) | 0 |
| A+ `6c129da` | Mobile | 88 (87–92) | 100 | 100 | 100 | 3 774 ms (3 315–3 908) | 560 704 o | 97 ms (78–111) | 0 |
| Production `727bdf3` | Desktop | 100 | 100 | 100 | 100 | 625 ms (613–637) | 485 993 o | 0 ms | 0 |
| Référence pré-A+ `802e016` | Desktop | 100 | 100 | 100 | 100 | 747 ms (732–754) | 539 752 o | 0 ms | 0 |
| A+ `6c129da` | Desktop | 100 | 100 | 100 | 100 | 793 ms (783–796) | 546 155 o | 0 ms | 0 |

Par rapport à la référence immédiate pré-A+, le score performance mobile est inchangé (88), le LCP médian augmente de 17 ms et le transfert de 6 403 octets (1,16 %); le TBT médian diminue de 11 ms et le CLS reste nul. Sur desktop, la performance reste à 100, le LCP augmente de 46 ms et le transfert de 6 403 octets (1,19 %). Ces écarts différentiels ne constituent pas une régression significative attribuable à l’A+.

Après refus du consentement, les neuf mesures restent séparées : la performance mobile est 90 (87–91), LCP 3 467 ms (3 319–3 895), accessibilité/bonnes pratiques/SEO 100 et transfert 560 704 o. Le candidat garde des mesures SEO Lighthouse à 100 dans le build local; l’aperçu Vercel est volontairement protégé par `X-Robots-Tag: noindex`, ce score ne prouve donc pas son indexabilité. La production n’a pas été modifiée.

Par rapport à la production, l’écart global de la refonte reste visible : −7 points de performance mobile et environ +923 ms de LCP médian. La référence pré-A+ présente déjà cet écart (88 et 3 756 ms); l’A+ n’en est pas la cause et n’y ajoute pas de régression significative. Ce LCP absolu demeure un écart hérité de la refonte à suivre séparément.

## CI, préversion et écarts

- La variante A+ est intégrée dans le code applicatif du commit `6c129da`; les choix et les ressources d’origine sont consignés dans [`proposals/README.md`](proposals/README.md). Les captures de recette sont celles de la version A+ et non des propositions statiques antérieures.
- Le benchmark DA-14 est **réussi** (run [49035850177](https://github.com/Znybnl/growth/actions/runs/49035850177)); les deux anciens lancements Lighthouse sans jobs provenaient de l’indentation YAML invalide. Ils ne sont pas comptés comme des mesures.
- Préversion Vercel `okado-index` du commit applicatif `6c129da` : [ouvrir l’aperçu](https://okado-index-bo5ylkt7o-pierrehbrunelle-8100s-projects.vercel.app/). La vérification a retourné HTTP 200 et `X-Robots-Tag: noindex`, conformément à la préversion. Le build Lighthouse local est une mesure de laboratoire et ne remplace pas un contrôle d’indexabilité de production.
- Le score mobile absolu et le LCP face à la production restent un écart hérité de la refonte; le comparatif direct pré-A+/A+ ne montre pas de régression significative imputable au lot B.
- Dernier état de la suite E2E : le run complet ci-dessus n’est pas vert, mais les cinq cas sont passés lors de relances ciblées (DA-04/05 et DA-12 dans la matrice responsive, DA-13 isolé, SEO tablet et small-mobile). Cette différence entre exécution complète et relances ciblées est documentée; elle ne vaut pas preuve qu’un nouveau run complet serait vert.
- Le code applicatif, les captures et le benchmark sont rattachés au commit `6c129da` indiqué ci-dessus. Le HEAD documentaire courant, ses checks Vercel et l’URL de sa préversion sont vérifiés dans la description à jour de la [PR #909](https://github.com/Znybnl/growth/pull/909).

- Les issues de suivi #910–#913, #914, #917, #918, #924 et #925 restent ouvertes. Le chantier de sécurité #916 reste séparé.

**Aucune fusion ni publication en production n’a été effectuée.**
