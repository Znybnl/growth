# DA-06 / DA-07 — Démonstration immersive et galerie exhaustive

**Périmètre :** issues [#931](https://github.com/Znybnl/growth/issues/931) et [#932](https://github.com/Znybnl/growth/issues/932), intégrées à la PR [#909](https://github.com/Znybnl/growth/pull/909).
**Statut :** recette DA-06/07 terminée ; validation explicite du propriétaire attendue. PR #909 ouverte et non fusionnée.
**Commit applicatif testé :** `ae95d6cd7fe507c5573588079655f7dbae7c87fb`.
**Préversion de ce commit :** [ouvrir](https://okado-index-kpt2oyce6-pierrehbrunelle-8100s-projects.vercel.app/).
Le commit documentaire qui ajoutera ce compte rendu et ses preuves ne modifie aucun fichier applicatif.

Ce compte rendu complète l’historique DA-04/05 ([rapport](../da-04-05/README.md)). La comparaison D+ ci-dessous reprend la maquette approuvée ; « avant » désigne la préversion applicative antérieure aux DA-06/07 ; « après » désigne le déploiement Vercel du commit final.

## Résultat produit

### DA-06 — Démonstration

La section d’accueil s’appuie sur le véritable `DemoExplorer` et ses données partagées. L’habillage est adapté à la maquette D+ sans modifier le moteur, créer de participation réelle, envoyer d’e-mail ou transmettre les saisies de la démonstration. Les trois secteurs (restaurants, beauté, boutiques) et les deux mécaniques (roue, ticket) restent sélectionnables indépendamment.

Les parcours vérifient, pour chacune des six combinaisons, la cohérence du secteur, du lot et du gain, la confirmation, l’aperçu d’e-mail et le CTA d’inscription. Le redémarrage, le changement de secteur et de mécanique, le ticket au clavier et l’alternative accessible sont couverts. Les avis Google n’influencent jamais la participation ni l’obtention du gain.

### DA-07 — Galerie

La galerie expose les **39 modèles disponibles dans le parcours guidé de création : 19 roues et 20 tickets à gratter**. Le catalogue et le contrôle automatisé rapprochent les ressources D+, les rendus statiques et les identifiants du sélecteur réellement disponible. Ce contrôle est désormais exécuté par le job Landing de la CI. Les cartes utilisent des aperçus optimisés et différés ; aucun moteur de jeu n’est instancié dans la galerie. Filtres d’activité et de mécanique, défilement horizontal, navigation clavier et aperçu agrandi restent disponibles.

Le catalogue des types produit contient 44 identifiants ; cinq ne sont pas proposés lors d’une nouvelle création et sont donc exclus de la galerie : `cosmic-orbit` et `sunburst-festival` sont filtrés dans le parcours guidé, tandis que `scratch-confetti`, `scratch-sunburst` et `scratch-christmas-retro` sont retirés des nouveaux sélecteurs. Le contrôle automatique échoue si ce périmètre produit évolue, afin que le catalogue soit revu sans refactoriser les sélecteurs marchands. En particulier, Confetti ne remplace pas Noir & Or Signature dans la vitrine tant qu’il reste indisponible à la création ; l’arbitrage DA-07 donne priorité à la disponibilité réelle sur l’exemple de quatre modèles de DA-00. Les campagnes existantes peuvent conserver ces modèles retirés.

## Arbitrages conservés

- Fidélité à la composition D+ approuvée et à l’identité DA-01 ; pas de nouvelle direction artistique.
- Les données de jeu et les libellés de gain proviennent du composant produit existant.
- Les avis restent indépendants de la participation et des récompenses.
- La galerie montre les véritables modèles ; ses aperçus utilisent des fichiers statiques et n’ajoutent aucun moteur de jeu.
- Aucun changement apporté au chantier sécurité #916 ; l’audit de dépendances reste actif. Le finding `dompurify` demeure documenté dans cette issue distincte.
- Aucune fusion de la PR #909, aucune publication en production, aucun lancement de DA-08.

## Captures comparatives

Les scripts `apps/landing-page/scripts/capture-da06-da07.mjs` et `capture-demo-states-da06.mjs` permettent de reproduire les captures. La première attend le chargement des polices et des images, masque uniquement les éléments de navigation hors composition et échoue en cas d’erreur JavaScript ou d’image indisponible. Sur une préversion protégée, `--share-url` sert seulement à établir l’accès temporaire ; aucun jeton de partage n’est consigné dans ce dépôt.

| Présentation | Maquette D+ approuvée | Version avant DA-06/07 | Version après DA-06/07 |
| --- | --- | --- | --- |
| Démonstration — 1440 × 900 | [capture](captures/mockup/demo-1440x900.png) | [capture](captures/before/demo-1440x900.png) | [capture](captures/after/demo-1440x900.png) |
| Démonstration — 768 × 900 | [capture](captures/mockup/demo-768x900.png) | [capture](captures/before/demo-768x900.png) | [capture](captures/after/demo-768x900.png) |
| Démonstration — 390 × 844 | [capture](captures/mockup/demo-390x844.png) | [capture](captures/before/demo-390x844.png) | [capture](captures/after/demo-390x844.png) |
| Démonstration — 320 × 844 | [capture](captures/mockup/demo-320x844.png) | [capture](captures/before/demo-320x844.png) | [capture](captures/after/demo-320x844.png) |
| Modèles — 1440 × 900 | [capture](captures/mockup/modeles-1440x900.png) | [capture](captures/before/modeles-1440x900.png) | [capture](captures/after/modeles-1440x900.png) |
| Modèles — 768 × 900 | [capture](captures/mockup/modeles-768x900.png) | [capture](captures/before/modeles-768x900.png) | [capture](captures/after/modeles-768x900.png) |
| Modèles — 390 × 844 | [capture](captures/mockup/modeles-390x844.png) | [capture](captures/before/modeles-390x844.png) | [capture](captures/after/modeles-390x844.png) |
| Modèles — 320 × 844 | [capture](captures/mockup/modeles-320x844.png) | [capture](captures/before/modeles-320x844.png) | [capture](captures/after/modeles-320x844.png) |
| Pages entières — desktop / mobile | [D+ desktop](captures/mockup/full-page-1440.png) · [D+ mobile](captures/mockup/full-page-390.png) | [avant desktop](captures/before/full-page-1440.png) · [avant mobile](captures/before/full-page-390.png) | [après desktop](captures/after/full-page-1440.png) · [après mobile](captures/after/full-page-390.png) |

Les six états d’e-mail sont conservés dans [`captures/states/`](captures/states/) : restaurant × roue/ticket, beauté × roue/ticket, boutiques × roue/ticket. Les captures responsive précédentes de DA-04/05 sont dans [`../da-04-05/captures/`](../da-04-05/captures/).

## Recette finale

| Contrôle | Résultat observé |
| --- | --- |
| `npm run lint -w @okado/landing-page` | Réussi. |
| `npm run check:homepage-gallery -w @okado/landing-page` | Réussi : 39 modèles (19 roues, 20 tickets), identifiants conformes au parcours guidé et aperçus statiques cohérents. |
| `git diff --check` | Réussi ; seuls des avis Git de conversion LF/CRLF ont été émis. |
| E2E accueil, galerie, démonstration, analytics/consentement, simulateur et DA-04/05 | 114 réussis, 14 ignorés sur 128 cas, sans échec. Les ignorés correspondent aux tests réservés à une plateforme ou à un profil visuel spécifique. Les quatre profils desktop, tablette, mobile et petit mobile étaient inclus. |
| E2E des métadonnées, canoniques, sitemap, navigation et liens du blog | 7 réussis sur le profil desktop ; les pages publiques, articles, destinations et données structurées sont inclus. |
| Build de production | `npm run build -w @okado/landing-page` réussi sur le code applicatif du SHA indiqué ; Next.js 16.4.6 a produit 73 routes statiques. |
| Captures D+ / avant / après | Réussies sur la maquette approuvée, la préversion précédente (`dec2e734`) et le déploiement du SHA applicatif indiqué ; pages entières desktop/mobile et sections aux quatre largeurs. Polices et images applicatives décodées ; aucune erreur JavaScript. |
| États de démonstration | Six captures mobiles de la section complète, du gain par e-mail et du CTA, une par combinaison secteur × mécanique. |
| Axe-core | Réussi sur les régions de démonstration et galerie ; les autres audits d’accueil et de navigation responsive sont inclus dans la suite ciblée. |
| Contrôle des largeurs | 1440, 768, 390 et 320 px ; galerie scrollable sans débordement horizontal de page. |

Les E2E utilisent une fausse clé PostHog locale afin d’exposer le panneau de consentement. Les destinations analytiques et externes sont interceptées ; les scénarios vérifient le refus/retrait et l’absence de requête de collecte. Aucune coordonnée réelle ni donnée de joueur n’est utilisée.

## Lighthouse et indexabilité

Comparaison Lighthouse exécutée le 5 décembre 2026 entre `https://www.okado.app/` et la préversion du SHA applicatif indiqué : Lighthouse 13.6.0, Chromium 151 verrouillé avec Playwright, cinq passages alternés par cible et profil (20 passages), un profil Chromium persistant par série, stockage et cache réinitialisés avant chaque passage, PostHog et Vercel Insights bloqués. Les résultats par passage et les médianes sont dans [`lighthouse/runs.csv`](lighthouse/runs.csv), [`lighthouse/medians.csv`](lighthouse/medians.csv) et [`lighthouse/metadata.json`](lighthouse/metadata.json). Les rapports JSON complets ne sont pas conservés ; le script supprime chaque rapport temporaire après extraction afin de maîtriser l’espace disque. Commande reproductible :

```powershell
./scripts/da04-05/lighthouse-comparison.ps1 `
  -PreviewUrl "<URL-de-la-préversion>" `
  -PreviewShareUrl "<lien-temporaire-non-consigné>" `
  -OutputDirectory "docs/design/homepage-redesign/da-06-07/lighthouse" `
  -Runs 5
```

| Cible | Profil | Performance | Accessibilité | Bonnes pratiques | SEO |
| --- | --- | ---: | ---: | ---: | ---: |
| Production actuelle | Mobile | 71 | 100 | 100 | 100 |
| Préversion commit applicatif | Mobile | 70 | 100 | 100 | 69 |
| Production actuelle | Desktop | 99 | 100 | 100 | 100 |
| Préversion commit applicatif | Desktop | 98 | 100 | 100 | 69 |

Le score SEO 69 de la préversion est attendu avec l’en-tête volontaire `X-Robots-Tag: noindex`. Contrôles HTTP séparés : préversion 200, `noindex`, canonical vers `https://www.okado.app`, FAQ structurée présente ; production `/` et `/tarifs` en 200, sans en-tête noindex, avec leurs canonicals de production et FAQ structurée sur l’accueil ; `robots.txt` et `sitemap.xml` répondent en 200. Les 7 E2E SEO ciblés sont réussis.

| Profil / médiane | Production | Préversion | Écart préversion |
| --- | ---: | ---: | ---: |
| Mobile — FCP | 968 ms | 1 075 ms | +107 ms |
| Mobile — LCP | 2 449 ms | 2 762 ms | +313 ms |
| Mobile — Speed Index | 1 803 ms | 2 110 ms | +307 ms |
| Mobile — TBT | 1 531 ms | 1 557 ms | +26 ms |
| Mobile — CLS / TTFB | 0 / 7 ms | 0 / 12 ms | stable / +5 ms |
| Desktop — FCP | 431 ms | 522 ms | +91 ms |
| Desktop — LCP | 696 ms | 625 ms | −71 ms |
| Desktop — Speed Index | 708 ms | 938 ms | +230 ms |
| Desktop — TBT | 100 ms | 108 ms | +8 ms |
| Desktop — CLS / TTFB | 0 / 7 ms | 0 / 8 ms | stable / +1 ms |

La performance médiane baisse d’un point sur les deux profils. Les plages de score se chevauchent (mobile production 64–78 / préversion 68–84 ; desktop 81–100 / 87–99) et les plages de LCP aussi (mobile 2,15–3,30 s / 1,82–3,21 s ; desktop 0,62–1,16 s / 0,59–0,80 s). Il n’y a pas de régression systématique établie sur les 5 passages. Le LCP mobile médian passe toutefois de 2,45 à 2,76 s et le Speed Index de 1,80 à 2,11 s : cet écart de laboratoire reste documenté comme point de vigilance, sans attribution certaine à une section. Le CLS reste nul ; l’accessibilité et les bonnes pratiques restent à 100.

## Écarts et suivi

- Les cinq modèles indisponibles à la création sont documentés et contrôlés automatiquement ; ils ne sont pas ajoutés à la vitrine tant que leur disponibilité marchande n’est pas confirmée.
- Les issues #917, #918, #924, #925, #931 et #932 restent ouvertes jusqu’à la validation explicite du propriétaire. Les issues #910 à #913 restent des évolutions non bloquantes.
- Le finding d’audit `dompurify` appartient à #916 et n’est pas modifié dans ce lot ; aucun audit n’est désactivé.
- Le delta de LCP et de Speed Index mobile est documenté ci-dessus ; les scores médians restent séparés d’un point et les plages des passages se recouvrent.
- Le Quality gate GitHub [#1393](https://github.com/Znybnl/growth/actions/runs/47557579502) du commit applicatif et documentaire `339f515a8e0f26666de13e7188af3f11878834e5` est terminé avec succès. Les quatre jobs ont réussi : source/build, identité et consentement PostHog, contrôles visuels à 1280 px avec scénarios mobiles, et landing page, dont le contrôle du catalogue de 39 modèles. L’audit des dépendances est resté actif ; son étape de production a réussi.

## Déploiement, CI et retour arrière

La PR #909 reste ouverte et non fusionnée. Le commit `339f515a8e0f26666de13e7188af3f11878834e5` a ses checks requis au vert et sa préversion Vercel est `READY`; le SHA de ses fichiers applicatifs est identique à celui mesuré ci-dessus. La préversion mesurée conserve `X-Robots-Tag: noindex`; la production actuelle garde un statut 200, un canonical `https://www.okado.app/` et l’absence d’en-tête noindex. Toute mise à jour documentaire ultérieure ne change pas les résultats applicatifs consignés ici ; son statut CI reste vérifiable dans l’onglet checks de la PR.

Pour annuler la refonte après un éventuel déploiement, remettre immédiatement le trafic Vercel sur le dernier déploiement de production antérieur à la PR #909, puis créer un suivi GitHub qui revert **l’ensemble du merge commit de la PR #909 et de tous ses commits**, avec validation des checks et une nouvelle préversion. Ne pas s’arrêter au revert du premier commit DA-00. Aucun rollback, merge ou déploiement de production n’est exécuté pendant cette recette.
