# PR #1006 — Galerie des modèles

La galerie réunit 40 modèles du catalogue et 6 aperçus marketing : 46 entrées, dont 26 roues et 20 tickets. Les six aperçus sont répartis dans le rail et s’ouvrent dans le même dialogue. Leur statut marketing est précisé dans le dialogue ; le catalogue marchand reste inchangé.

## Ressources

Sept WebP ont été recadrés à la limite de leur bande de fin : Halloween doré (roue et ticket), Noël rose poudré, Noël naturel, Noël traditionnel, Ivoire & champagne et Satin noir & or. Les fichiers concernés n’avaient pas de version HD distincte. Le fichier Road trip a reçu une nouvelle URL pour éviter l’ancien rendu en cache ; son image est inchangée. Les six aperçus marketing disposent de leur fichier HD chargé à l’ouverture.

## Réception graphique

Les 46 cadres ont été capturés dans le navigateur après refus du consentement, puis inspectés en quatre planches. La planche complète et les captures sont dans ce dossier :

- [Planche des 46 cadres](contact-after.png)
- [Galerie desktop](galerie-1440x900.png), [390 px](galerie-390x844.png), [320 px](galerie-320x844.png)
- [Filtres desktop](filtres-1440x900.png), [390 px](filtres-390x844.png), [320 px](filtres-320x844.png)
- [Ivoire avant/après](ivoire-avant-apres.png), [aperçu agrandi](ivoire-agrandi-after.png)

## Contrôles

- `npm --workspace @okado/landing-page run check:homepage-gallery` : réussi.
- `npm --workspace @okado/landing-page run lint` et `npm --workspace @okado/landing-page run build` : réussis.
- Playwright sur le build local : `template-modal-catalog.spec.ts` (4 réussites), `homepage-final.spec.ts` sur desktop (1 réussite).

Le script `apps/landing-page/scripts/capture-gallery-review.mjs` permet de reprendre les captures sur un serveur local à l’adresse `http://localhost:3200`.
