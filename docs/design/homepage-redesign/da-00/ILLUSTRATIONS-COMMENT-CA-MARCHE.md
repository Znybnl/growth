# Illustrations « Comment ça marche »

Les quatre illustrations fournies par le propriétaire remplacent les ressources précédentes, dans l’ordre des étapes :

| Étape | Fichier source | Ressource intégrée | Dimensions | Poids WebP |
| --- | --- | --- | ---: | ---: |
| Créez votre jeu | `Illustration 1 - Créer jeu.png` | `step-01-create-game.webp` | 1448 × 1086 | 123 074 o |
| Affichez votre QR code | `Illustration 2 -  afficher QR Code.png` | `step-02-display-qr.webp` | 1448 × 1086 | 124 746 o |
| Vos clients jouent | `Illustration 3 - Jouer.png` | `step-03-customer-plays.webp` | 1448 × 1086 | 103 638 o |
| Donnez-leur envie de revenir | `Illustration 4 - Gains.png` | `step-04-prize-email.webp` | 1447 × 1087 | 83 798 o |

La conversion en WebP conserve les dimensions et le cadrage d’origine. Les fichiers sont chargés par les imports statiques existants et restent en ratio natif 4:3 sur grand écran, tablette et mobile. Les textes alternatifs décrivent les scènes sans présenter les écrans dessinés comme des captures exactes du produit. L’aperçu authentique de l’e-mail de gain avec QR reste conservé dans la quatrième étape sur desktop ; le parcours réel et son PIN restent décrits dans le texte de l’étape.

## Captures vérifiées

Les captures ont été produites par `homepage-da04-da05.spec.ts` après remplacement des ressources, puis inspectées visuellement.

![Étapes sur écran desktop 1440 × 900](how-it-works-owner-illustrations/etapes-1440x900.png)

![Étapes sur écran tablette 768 × 1024](how-it-works-owner-illustrations/etapes-768x1024.png)

![Étapes sur écran mobile 390 × 844](how-it-works-owner-illustrations/etapes-390x844.png)

![Étapes sur écran mobile étroit 320 × 844](how-it-works-owner-illustrations/etapes-320x844.png)

## Vérification

- `npm run test:e2e --workspace @okado/landing-page -- e2e/homepage-da04-da05.spec.ts` : réussi, 1 scénario de recette passé ; trois projets Playwright sautés car le scénario couvre lui-même les sept largeurs 1920, 1440, 1280, 1024, 768, 390 et 320 px.
- Le scénario vérifie le chargement, les proportions natives, les débordements horizontaux, l’absence d’erreur JavaScript, l’audit axe-core, le clavier et l’attribution des liens de la section.
- La suite ciblée de recette comprend 136 cas ; **103 passent et 33 sont des skips prévus par les projets Playwright**. Consentement, conversions, six démonstrations, Hero, galerie, simulateur et axe-core ont été exécutés avec une clé PostHog synthétique locale ; Playwright intercepte les requêtes vers PostHog.
- Une tentative de lancer les 356 cas de toute la landing a été interrompue au test 136 : le build local sans clé PostHog masquait le gestionnaire de consentement. Elle n’est pas déclarée réussie ; le Quality Gate distant reste à vérifier sur le commit livré.
