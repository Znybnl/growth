# Réception des corrections propriétaire — DA-00

## Périmètre

Compte rendu des corrections demandées dans la recette propriétaire finale et du contrôle effectué sur le tree applicatif intégré. La direction **Signature Glossy validée** est conservée. La branche de la PR #909 reste destinée à une validation propriétaire : ce travail ne fusionne aucune PR et ne publie rien en production.

## Matrice de réception

| Demande | Résultat et preuve |
|---|---|
| Hero Glossy | Palette approuvée conservée : prune `#503653`, porcelaine taupe `#D8C8B8`, ivoire `#F7F2EC`, champagne `#A17D57`, encre `#2B2630`. Le violet Okado reste limité aux actions et repères de marque. À 768 px, le titre et le contenu sont centrés sur une largeur cohérente; à 320 px, affiche et téléphone restent lisibles sans débordement. Vérifié par E2E et captures `full-page/landing-{1440,768,390,320}.png`. |
| Illustrations « Comment ça marche » | Les quatre ressources fournies sont conservées. Images chargées, cadrages et proportions contrôlés aux largeurs 320/390/768/1440, sans erreur JavaScript ni débordement. Corps des quatre réponses Next Image : 26 206 octets à 320 px et 32 988 octets à 390 px. Les quatre ressources sont visibles dans `sections/fonctionnement-{1440,390}.png`; les mesures détaillées et URLs optimisées sont dans `captures/manifest.json`. |
| Démonstration | Les six parcours secteur × mécanique (restaurant/beauté/boutique × roue/ticket) passent jusqu’à l’e-mail simulé et au CTA d’inscription. Confirmation, redémarrage, alternative accessible au grattage et stabilité du cadre du téléphone contrôlés. Les états sont cohérents avec les lots et le gain annoncés. Aucun jeu réel, e-mail ou contact n’est créé; les avis Google restent facultatifs et indépendants de la participation et du gain. Les 12 états sont dans `captures/demo-states/`; les E2E couvrent la matrice sur les quatre profils responsive. |
| Galerie | Catalogue réel de 40 modèles (20 roues, 20 tickets), tous les filtres et aperçus agrandis vérifiés. Ordre mélangé mais stable; les modèles voyage sont répartis sur la galerie. Palette et mécaniques des premières cartes diversifiées. Confetti n’est pas réintroduit, car il est retiré du catalogue produit actuel. Preuves visuelles : `sections/modeles-{1440,390}.png`; contrôle catalogue via `check:homepage-gallery`. |
| Tableau de bord marchand | Captures remplacées par le véritable composant `MerchantDashboardContent`, avec trois campagnes synthétiques. La mention « Indicateurs illustratifs » est conservée dans la section marketing, séparément des captures. Lisibilité et agrandissement contrôlés en desktop, tablette et mobile. Captures : `product-dashboard/merchant-dashboard-{1280,768,390}.png` et `sections/suivi-{1440,390}.png`. |
| Personnalisation | Les six catégories demandées restent présentes : modèles, logo, couleurs, texte, fond et autres réglages. Présentation vérifiée dans la galerie et les sections marketing. |
| Retrait des gains | Le parcours visible conserve le scan du QR individuel, la vérification avec PIN et l’actualisation du suivi. La composition et les liens ont été relus; le comportement produit existant n’a pas été modifié. Preuves : `sections/suivi-{1440,390}.png`. |
| Bibliothèque de récompenses | Beauté conserve ses valeurs produit existantes. Restaurant et boutiques présentent des exemples explicitement indicatifs; pour les trois secteurs, chaque exemple montre le lot, la probabilité, le coût estimé et les conditions. Les destinations des liens restent celles déjà disponibles. Les règles de `GiftSuggestions` et ses données réelles ne sont pas remplacées. Preuves : `sections/fonctionnalites-{1440,390}.png`. |
| Visibilité locale | Le bénéfice de découverte locale et de visibilité via les avis Google est explicite. Aucun avis n’est présenté comme condition de participation ou d’obtention d’un gain; aucun formulaire de faux avis n’est proposé. E2E consentement et capture `sections/cas-usage-{1440,390}.png`. |
| Simulateur et prix | Le simulateur conserve `BreakEven`, ses formules et paramètres métier, les prix `LocalizedPrice` France/Canada et les quatre champs numériques. Les quatre curseurs sont synchronisés avec les champs. Le seuil estimé et la marge additionnelle sont présentés dans `sections/tarifs-{1440,390}.png`; cas limites et localisation contrôlés dans les E2E ciblés. |
| Périmètre de l’application | Aucun composant runtime de l’application marchande n’est modifié dans ce lot. Les seuls fichiers `apps/web-app` touchés sont le fixture et les tests Playwright de capture : ils affichent le vrai composant marchand avec données synthétiques et vérifient ses captures; le libellé parasite « Exemple fictif » a été retiré du screenshot fixture, tandis que « Indicateurs illustratifs » reste visible sur la landing. Les E2E de roues Noël n’ont relevé aucune régression. |

## Contrôles locaux relancés après intégration du `main` courant

| Contrôle | Résultat |
|---|---|
| Lint | Réussi, 0 erreur. Quatre avertissements préexistants `window.location.assign`, hors fichiers modifiés. |
| Build landing | Réussi en local avec `npm run build --workspace @okado/landing-page -- --webpack` : Next.js 16.4.6, TypeScript, 75 routes. Le build landing standard est également passé dans le Quality Gate #1484. |
| Build web-app | `npm run build:web` réussi avec Next.js 16.4.6 et TypeScript, 104 routes. Les événements de génération `page.account` et `page.results` signalent `success:false` mais ne font pas échouer le build; ils proviennent de la génération statique existante. |
| E2E landing complets | **356 cas**, quatre projets : 288 réussites, 68 skips conditionnels attendus selon le profil, 0 échec, en 11 min 24 s. La matrice des six démonstrations, galerie et modales, simulateur, navigation, consentement, SEO et axe-core aux quatre largeurs sont couverts. |
| E2E app ciblés | **71/71 réussis** sur Chromium après intégration du `main` : roues de Noël, tickets à gratter, fonds natifs et personnalisés, aperçus mobile et wizard. |
| Catalogue de modèles | Réussi : 40 modèles, 20 roues, 20 tickets; 4 734 266 octets d’aperçus statiques. |
| Audit sécurité #916 intégré au `main` | Tests du garde-fou : 12/12 réussis. Comparaison audit avec cache restauré et cache vierge : même résultat, 0 vulnérabilité; audit production et développement actifs. Aucun seuil ni audit n’a été désactivé. |
| Responsive et captures | 1440, 768, 390 et 320 px; aucun débordement horizontal, polices et illustrations vérifiées. Les quatre captures pleine page et les quatre captures du Hero ont été régénérées depuis la suite finale; des captures récentes de la galerie, des secteurs, de l’espace marchand et du consentement sont aussi archivées dans `captures/`. Les autres sections, les six états × deux écrans et les trois captures du tableau de bord y restent disponibles. La surcharge `content-visibility` du manifeste est propre à la capture et ne modifie pas le CSS livré. |
| Axe-core | Audits des régions landing réellement exécutés dans les E2E; aucun échec d’accessibilité signalé par la suite ciblée. |

Les tests ont été exécutés après intégration locale du `main` courant à `3760f582096b3b98003389bd95988eb1770e30cf` (merge local `60c64d6b26d93d5117fc33cfd49a89d820bedaaa`). Le Quality Gate #1484 sur le head distant `5a91ed96de876f31f08dfe6dd6c14476dac541cb` a réussi ses quatre jobs. Les deux changements locaux de recette qui suivent ce head ne touchent qu’aux assertions E2E de consentement; la CI sera revérifiée après leur push avec les captures renouvelées.

## Benchmark Lighthouse contrôlé

Le dernier benchmark connu porte sur l’ancien candidat `6da24f1`; il ne doit pas être attribué à cette livraison. Il avait relevé en mobile une baisse de 87 à 81 points de Performance, un LCP médian de 3 627 à 4 475 ms et un transfert médian de 381 911 à 554 930 octets. Les nouvelles illustrations sont optimisées et leur transfert est mesuré ci-dessus, mais cela ne suffit pas à conclure sur l’indicateur global.

Le workflow contrôlé `.github/workflows/da14-lighthouse-diagnostic.yml` utilise Node 22.23.5, Chrome for Testing 152.0.7977.82, Lighthouse 13.4.1, caches npm séparés, builds de production et passes alternées. La référence de production est le commit `9ef68ad`, pour lequel les déploiements Vercel des deux projets ont retourné `Deployment has completed`. Le déclenchement comparatif par tag utilise le SHA effectivement tagué comme candidat; aucun seuil ni audit n’est désactivé. Les scores comparatifs finaux et l’artefact seront indiqués dans la description de PR après le run sur le commit livré.

## Préversions, CI et clôture

Les previews antérieures au nouveau commit correspondent à `0efad2b` et ne sont pas celles de cette livraison. L’API Vercel renvoie 403 et aucun CLI authentifié n’est installé. Les statuts GitHub confirment les déploiements réussis des deux projets, mais ne donnent que les pages Vercel de détails, pas les URLs publiques des previews; elles ne sont donc pas présentées comme vérifiées. Le statut du nouveau SHA et les previews seront recherchés dans GitHub après push.

La branche PR intègre le `main` actuel sans réécriture d’historique; le commit `9ef68ad` (#916/#944) est déjà présent sur `main` et n’a pas été fusionné par cette tâche. La PR #909 reste ouverte et non fusionnée; aucun déploiement production ni clôture d’issue n’est déclenché. Aucun score Lighthouse, check CI ou URL Vercel non observé ne sera présenté comme réussi.
