# Rapport de recette finale — DA-00, lot F

## État de livraison

- PR [#909](https://github.com/Znybnl/growth/pull/909) : ouverte, non fusionnée. Aucun déploiement de production n’a été déclenché.
- Code applicatif mesuré et capturé : `93095f44b08a326d0c0cb924675c523f35aa0811`.
- Le dernier ajustement de recette porte le délai du contrôle exhaustif des pages publiques à 120 s. Il ne modifie aucun comportement du produit.
- [Préversion Vercel](https://okado-index-q5xmcuhmi-pierrehbrunelle-8100s-projects.vercel.app/).
- [Comparatifs D+ / ancienne version / lot F](COMPARATIFS.md).

## Fonctionnalités DA-06 à DA-11

- **DA-06 — Démonstration :** intégration du comportement de `DemoExplorer`, six combinaisons restaurant, beauté et boutique × roue et ticket, changement de secteur et de mécanique, roue, grattage accessible, résultat, e-mail simulé, CTA contextuel et redémarrage. Aucun jeu réel, e-mail envoyé ou contact collecté.
- **DA-07 — Galerie :** les 39 modèles disponibles sont parcourables avec filtres et aperçu agrandi. Le chargement différé de la galerie évite de rendre immédiatement tous ses éléments hors écran.
- **DA-08 — Espace marchand :** compositions mixtes qui conservent les preuves produit ; Playfair Display, mention « Indicateurs illustratifs », VIS-25 recomposé, VIS-26 lisible sur mobile, vraies affiches en VIS-27 et améliorations VIS-28/29 préservées.
- **DA-09 — Récompenses :** visuel produit VIS-31 du coffret D+ restauré ; image générée et illustrative, sans marque ni attribution à un marchand réel. VIS-30 recadré pour mobile, typographie et sélecteurs harmonisés. `GiftSuggestions`, ses données et les règles produit restent inchangés.
- **DA-10 — Secteurs :** compositions D+ avec ressources VIS-33/34/35 et destinations existantes. La visibilité locale et la fiche Google sont présentées comme des bénéfices disponibles ; un avis n’est pas requis pour participer ou gagner.
- **DA-11 — Rentabilité et tarification :** simulateur `BreakEven`, quatre curseurs et champs synchronisés, tarifs France/Canada depuis `LocalizedPrice`. Les formules et paramètres métier n’ont pas changé.

## Tests et contrôles

### Vérifications locales

- `npm run lint -w @okado/landing-page` : réussi.
- `npm run build -w @okado/landing-page` : réussi (Next.js 16.4.6, Turbopack, 74 routes statiques/prérendues).
- Suite E2E complète : **270 réussis, 41 ignorés par profil, 1 échec** sur 312 cas. L’unique échec a dépassé le délai de 60 s pendant l’énumération de toutes les pages en tablette ; l’erreur Playwright a fermé la session au milieu de `/blog/journee-decouverte-magasin-optique`. Les autres trois profils de ce parcours sont passés.
- Le délai de cette seule matrice est maintenant de 120 s. Relance ciblée après le changement : **4/4 réussis** — desktop, tablette, mobile 390 px et petit mobile 320 px (51,0 s ; 49,7 s ; 59,1 s ; 41,8 s).
- Les six scénarios de démonstration ont réussi aux quatre profils responsive dans la suite locale. La galerie et ses 39 aperçus agrandis, le simulateur, les parcours clavier, les consentements, l’analytics, les règles de collecte, les métadonnées et les contrôles axe-core sont également passés dans leurs tests applicables.
- Le parcours de lecture des tableaux Google du blog a été rejoué sur la préversion et sur la production actuelle (main) ; le défilement fonctionne sur les deux. L’ancienne assertion de visibilité du menu mobile a été corrigée en ouvrant le menu avant de vérifier les liens.

Le lancement complet a donc une réserve de timeout documentée et non masquée. Après augmentation du délai, la matrice qui avait échoué est passée sur les quatre profils ; la suite complète n’a pas été relancée intégralement.

### CI et Vercel

- Quality Gate [run #1409](https://github.com/Znybnl/growth/actions/runs/47673179321) : **4/4 jobs réussis** — source/build, identité et consentement PostHog, vérifications landing, et contrôle visuel.
- Les checks Vercel `growth` et `okado-index` sont verts sur le commit applicatif `93095f4`.
- Le job landing vérifie les chapitres, la démonstration, le consentement, le chargement différé et axe-core sur les régions prévues.

### Captures et inspection

Les captures ont été produites depuis le build applicatif `93095f4`, aux largeurs 1440, 1280, 768, 390 et 320 px. Elles couvrent les pleines pages, les sections, la tarification France/Canada, ainsi que les douze états de confirmation et d’e-mail des six démos. Le script de capture vérifie chargement des polices et images, erreurs de console et débordement horizontal ; j’ai inspecté les pleines pages desktop et 320 px.

- [Captures pleine page et sections](captures/app-final-93095f4/)
- [Douze états de démonstration](captures/demo-states-93095f4/)
- [Comparatif commenté avec D+ et l’ancienne version](COMPARATIFS.md)

## Lighthouse — mesure production / préversion

Protocole reproductible : Lighthouse 13.6.0 avec Chromium 151, cinq passages par cible et profil, production et préversion alternées, cache HTTP et stockage remis à zéro entre les passages. PostHog, Vercel Insights et la couche Vercel Live sont bloqués sur les deux cibles. Le cookie temporaire d’accès à la préversion n’est pas enregistré dans les preuves.

| Cible mesurée | Profil | Performance | Accessibilité | Bonnes pratiques | SEO | LCP médian | TBT médian |
|---|---|---:|---:|---:|---:|---:|---:|
| Production actuelle | Mobile | 68 | 100 | 100 | 100 | 2 944 ms | 1 822 ms |
| Préversion `93095f4` | Mobile | 77 | 100 | 100 | 69 | 2 302 ms | 1 013 ms |
| Production actuelle | Desktop | 99 | 100 | 100 | 100 | 672 ms | 85 ms |
| Préversion `93095f4` | Desktop | 99 | 100 | 100 | 69 | 563 ms | 107 ms |

> Le SEO préversion à 69 est attendu : l’en-tête `X-Robots-Tag: noindex` est volontaire.

> Dans la série comparable, le mobile de la préversion obtient 9 points de performance de plus que la production, avec un LCP médian inférieur de 642 ms et un TBT médian inférieur de 810 ms. En desktop, les scores Performance sont identiques ; le LCP médian de préversion est inférieur de 109 ms, avec un TBT de 22 ms supérieur. Aucun recul significatif n’est mesuré dans cette série.

Les temps TBT mobiles restent dispersés et élevés sur les deux cibles (989–2 618 ms en production, 805–1 641 ms en préversion). Une précédente série du même protocole avait obtenu des scores différents, notamment sur la production : le score absolu dépend donc de la charge de mesure. Les vingt résultats bruts, médianes et métadonnées de cette série sont dans [lighthouse-final-93095f4](lighthouse-final-93095f4/). Il est prudent de reprendre les mesures sur un appareil stable après fusion, avant tout déploiement de production.

## SEO, confidentialité et sécurité

- Préversion : HTTP 200, `X-Robots-Tag: noindex`, canonical vers `https://www.okado.app`, métadonnées sociales et données JSON-LD FAQ/Organization/WebSite/SoftwareApplication/WebPage.
- Production actuelle : HTTP 200, sans directive `noindex`, canonical de production et données structurées présentes. Le comportement préversion n’est pas modifié ; aucune publication de production n’a eu lieu.
- Les scénarios analytics vérifient le consentement, le retrait, les trois UTM autorisés et les événements de démonstration. Les parcours refusés n’émettent pas d’événement identifié ; aucune saisie personnelle réelle n’a été utilisée.
- Le chantier de sécurité **#916 reste séparé** dans la PR [#944](https://github.com/Znybnl/growth/pull/944), toujours ouverte et non fusionnée. Aucun audit n’a été désactivé ; PostHog n’a pas été mis à jour dans ce lot.

## Écarts et suivi

- Réserve de recette : un timeout tablette lors du lancement E2E complet, reproduit puis résolu pour le scénario concerné par l’augmentation ciblée à 120 s. Le test ciblé passe sur les quatre largeurs ; pas de second lancement de la suite intégrale après ce changement.
- Réserve de performance : TBT mobile variable ; aucune régression par rapport à la production n’est visible dans la dernière comparaison, mais nouvelle mesure stable recommandée avant la production.
- Les évolutions non bloquantes [#910](https://github.com/Znybnl/growth/issues/910), [#911](https://github.com/Znybnl/growth/issues/911), [#912](https://github.com/Znybnl/growth/issues/912), [#913](https://github.com/Znybnl/growth/issues/913) et les réceptions [#917](https://github.com/Znybnl/growth/issues/917), [#918](https://github.com/Znybnl/growth/issues/918), [#924](https://github.com/Znybnl/growth/issues/924), [#925](https://github.com/Znybnl/growth/issues/925), [#942](https://github.com/Znybnl/growth/issues/942), [#943](https://github.com/Znybnl/growth/issues/943) restent ouvertes. Aucune issue n’est clôturée ici.
- DA-12 n’a pas commencé.

## Retour arrière

Le retour arrière doit annuler l’ensemble de la PR #909 : après identification de la stratégie de fusion, revert complet du commit squash ou du merge commit, ou revert de tous les commits de la PR en ordre inverse. Rejouer lint, build et recette ciblée sur la PR de retour arrière ; valider sa préversion et obtenir l’accord du propriétaire avant tout nouveau déploiement. Aucun rollback ni déploiement n’est nécessaire dans cette livraison, qui n’est pas en production.
