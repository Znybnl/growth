# Recette DA-00 — rendu et limites

**Date :** 2 décembre 2026. **Statut :** livrables proposés au propriétaire pour validation, aucune approbation DA-01 présumée. **Périmètre :** audit visuel, captures et prototype HTML statique.

## Vérifications réalisées

| Contrôle | Résultat |
|---|---|
| Captures de production et du candidat PR | Réalisées dans Chromium après chargement des polices et décodage des images. La production a été capturée panneau de préférences ouvert puis après le choix Refuser. Les scripts et manifests documentent l’environnement et les états. |
| Références SaaS | Quatre pages publiques observées et capturées en 1440 et 390 px : Typeform, Shopify, Canva et Square. Voir [benchmark](benchmark.md). |
| Rendus de maquette | Fichier statique rendu à 1440×1000, 768×1024 et 390×844, captures pleine page dans `mockups/`. Un contrôle supplémentaire est rendu à 320×760. |
| Chargement des images du prototype | 13 sur 13 décodées aux quatre largeurs. Aucun chargement de police externe ; Inter local chargé. |
| Erreurs de rendu navigateur | Aucune erreur de page ou de requête dans les quatre rendus locaux (`pageErrors: []`). |
| Débordement horizontal du prototype | Aucun : largeur de document égale au viewport à 1440, 768, 390 et 320 px. |
| Sections de contenu du prototype | 12 éléments `<section>` et une bande de réassurance `<aside>`, soit les 13 unités du plan visuel. Simulateur et prix sont inclus dans un wrapper de composition. |
| Contenu fonctionnel | Aucun parcours soumis, aucune donnée personnelle saisie, aucune requête API, inscription ou événement analytique déclenché depuis le prototype. |

Les dimensions exactes du rendu et le poids des captures sont dans [render-manifest.json](mockups/render-manifest.json). Le prototype se rend localement sans serveur applicatif :

```powershell
node docs/design/homepage-redesign/scripts/render-recommended.mjs
```

Cette commande régénère les trois WebP cibles, le WebP de contrôle 320 px et le manifeste ; elle n’exécute pas la suite de tests du produit.

## Mesures de page du prototype

| Viewport | Hauteur pleine page | Largeur du document | Images décodées | Inter chargé | Erreurs navigateur |
|---:|---:|---:|---:|---|---:|
| 1440×1000 | 10 142 px | 1440 px | 13/13 | Oui | 0 |
| 768×1024 | 10 500 px | 768 px | 13/13 | Oui | 0 |
| 390×844 | 11 534 px | 390 px | 13/13 | Oui | 0 |
| 320×760 — contrôle supplémentaire | 12 478 px | 320 px | 13/13 | Oui | 0 |

La composition mobile utilise des empilements et une grille de modèles à deux colonnes. La tablette place la démonstration et la galerie avant le passage aux variantes de mobile ; aucun débordement horizontal n’est observé. Le contrôle 320 px confirme seulement le confinement global : plusieurs petites cartes deviennent denses à cette largeur, qui n’est pas une taille de maquette haute fidélité demandée. Ces métriques ne valident pas l’ergonomie avec de vraies commandes.

## États de mesure et consentement

- Sur la production, le panneau réel a été photographié ouvert à 1440 et 390 px, puis masqué par un refus explicite afin de conserver la vue sans panneau. Aucun formulaire n’a été rempli.
- Le refus laisse un choix mémorisé par le site (`analyticsConsentCookieSet=true`). Selon la décision #862, l’instrumentation cookieless reste distincte de la mesure complémentaire avec cookies ; le refus ne signifie donc pas « aucune mesure ».
- Le composant de préférences n’est pas rendu sur le déploiement preview courant. L’absence est documentée ; aucune bannière n’a été inventée ni injectée.
- Le prototype HTML local porte `noindex,nofollow`, n’est pas exposé par une route publique et ne lance aucun événement. Il ne modifie pas les en-têtes noindex de la préversion Vercel.

## Contrôles non réalisés dans DA-00

- Aucun lint, build, E2E, smoke test, audit automatisé d’accessibilité ou parcours d’inscription n’a été relancé ici : le prototype n’est pas l’application et ce lot n’ajoute pas de code produit.
- Aucune mesure Lighthouse n’a été faite sur le prototype statique. Les résultats Lighthouse précédents de la PR restent rattachés au candidat et ne s’appliquent pas à cette maquette locale.
- Aucun audit contrastes WCAG complet, usage clavier de toutes les commandes, lecteur d’écran ni test de consentement analytique n’est revendiqué. La page statique contient des CTA visuels inertes, un menu visuel inerte et des filtres illustratifs ; ils ne sont pas un composant prêt pour production.
- Le prototype cible les trois tailles expressément demandées pour la maquette ; un contrôle technique à 320 px a aussi été rendu, sans capture présentée comme une quatrième direction.
- Aucune validation d’indexabilité de production ou de déploiement n’est comprise dans DA-00.

## Écarts et suites

- La direction B est recommandée, mais reste en attente de décision propriétaire. Les directions A et C sont décrites sans pages haute fidélité.
- Les captures marchandes authentiques à produire restent suivies par #910 ; ne pas maquiller les cinq écrans manquants.
- Les témoignages/études de cas, la diversité photographique et les modèles saisonniers restent respectivement en #911, #912 et #913. Ces issues sont non bloquantes pour DA-00 et ne doivent pas être fusionnées à ce lot.
- La capture de confirmation montre un gain fictif de démonstration et ne prouve aucun e-mail envoyé ou retrait. L’affiche de comptoir existante est une mise en situation ; le QR n’a pas été décodé avec l’outil de vérification utilisé.
- Les liens, le menu, les sélecteurs, les prix et les textes de la maquette illustrent la présentation uniquement. Toute modification fonctionnelle, éditoriale ou de mesure passe par la revue applicable et un lot DA distinct.

## Décision de sortie

Le dossier DA-00 est prêt pour revue visuelle. Aucune fusion, publication ou mise en production n’a été effectuée. L’accord du propriétaire sur la piste et la composition précède toute mise en œuvre DA-01.
