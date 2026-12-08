# Réception de la palette Hero — Signature Glossy

## Direction retenue

La composition conserve la roue **Signature Glossy** et l’affiche réelle **Élégance A4** de la même campagne. La palette du Hero reprend les tokens D+ existants et distingue la couleur des actions de celle du jeu :

| Rôle | Couleur | Usage |
| --- | --- | --- |
| Violet Okado | `#6C00F6` | CTA, titres d’accent et repères d’interface, alignés sur la navigation |
| Prune Glossy | `#5D2A6E` | Segments principaux et bouton central de la roue |
| Lilas porcelaine | `#E9D8F9` | Segments alternés et halo produit |
| Ivoire doux | `#FFFCF9` | Fond du jeu et base lumineuse de la page |
| Champagne | `#D8B875` | Accent présent dans l’affiche Élégance existante |
| Encre aubergine | `#24142A` | Texte et cadre du téléphone |

Le Hero reçoit un lavis plein écran ivoire-lilas, avec un reflet champagne discret derrière le visuel. Le violet de la marque reste réservé aux actions et aux accents typographiques. La roue utilise un prune plus profond pour garder un rendu Glossy et éviter le violet électrique dans son centre.

L’affiche **Élégance** n’est pas recolorée : le modèle réel fixe ses dorures et ne propose pas de réglage de couleur. Son ivoire et son champagne restent complémentaires à la roue prune-lilas. Aucun écran ni contrôle de personnalisation n’est inventé.

## Provenance et captures

Les deux pistes initiales restent consultables : [Signature](captures/proposition-1-signature.png), [Glossy](captures/proposition-2-signature-glossy.png) et [comparatif](captures/comparatif-hero.png). La [planche Glossy à palette harmonisée](captures/glossy-palette-v2/hero-glossy-palette-v2.png) documente la variante retenue.

Les deux ressources Hero viennent des vrais composants `CampaignLivePreview` et `PosterEditor` exécutés dans une route de fixture locale, sans session, enregistrement ni appel métier. Le QR de la fixture pointe vers localhost et n’est pas opérationnel en production. La campagne porte le même nom, le même message et le même gain de `−10 % à la prochaine visite` sur l’affiche et le jeu.

Les captures de la version applicative sont dans `captures/glossy-palette-v2/` : aperçu du jeu, affiche, planche d’arbitrage, Hero et pages entières aux largeurs 1440, 768, 390 et 320 px. Elles sont issues du test Playwright de recette finale, après chargement des contenus différés. Les captures pleine page forcent `content-visibility` à s’afficher uniquement pendant la capture afin de préserver l’optimisation de production.

## Vérifications

- `npm run lint` : réussi, 0 erreur. Quatre avertissements `window.location.assign` préexistants dans les formulaires de connexion et de gestion de lieux, hors des fichiers de ce lot.
- `npm run build:landing` : réussi avec Next.js 16.4.6 et 75 routes.
- `npm run test:e2e --workspace @okado/landing-page -- e2e/homepage-final.spec.ts` : 4/4 réussis aux largeurs 1440, 768, 390 et 320 px. Le scénario vérifie aussi galerie, simulateur, consentement, absence d’erreurs JavaScript, axe-core, débordement horizontal et cohérence de la couleur du CTA du Hero avec la navigation.
- Captures Hero et page entière inspectées après exécution.

## Limites de mesure

Le benchmark Lighthouse contrôlé de la recette précédente avait identifié une régression mobile (`81` contre `87` en performance, LCP médian `4 475 ms` contre `3 626,62 ms`, transfert médian `554 930` contre `381 911` octets). Ce lot palette n’a pas été mesuré par une nouvelle campagne Lighthouse ; ces chiffres antérieurs restent l’état de référence et ne sont pas présentés comme une mesure de ce commit.
