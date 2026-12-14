# Réception de la palette Hero — Signature Glossy

## Direction retenue

La composition validée conserve la roue **Signature Glossy** et l’affiche réelle **Élégance A4** de la campagne Maison Sépia. La palette du jeu et du Hero est resserrée autour des tons sourds déjà présents dans l’affiche :

| Rôle | Couleur | Usage |
| --- | --- | --- |
| Prune profond | `#503653` | Segments du jeu, centre de roue, cadre du téléphone et accents éditoriaux du Hero |
| Porcelaine taupe | `#D8C8B8` | Segments alternés et halos doux |
| Ivoire chaud | `#F7F2EC` | Fond du jeu et base lumineuse du Hero |
| Champagne patiné | `#A17D57` | Accent léger en écho aux dorures de l’affiche |
| Encre | `#2B2630` | Titres et texte sombre |

Le lavis lilas saturé et le jaune champagne trop vif de la première proposition sont retirés. Le fond passe à un ivoire chaud, avec de très légers halos taupe et champagne. Le violet Okado `#6C00F6` reste réservé au CTA principal et aux commandes de la page pour conserver le repère de marque et la cohérence avec la navigation ; il n’intervient plus dans la roue ni dans les accents éditoriaux du Hero.

L’affiche **Élégance** n’est pas recolorée : le modèle réel fixe ses tons ivoire et champagne et ne propose pas de réglage de couleur. Aucun écran ni contrôle de personnalisation n’est inventé.

## Provenance et captures

Les pistes précédentes restent consultables : [Signature](captures/proposition-1-signature.png), [Glossy initiale](captures/proposition-2-signature-glossy.png) et [comparatif initial](captures/comparatif-hero.png). La nouvelle [planche Glossy harmonisée](captures/glossy-harmonise/hero-glossy-harmonise.png) est générée par [capture-hero-glossy.mjs](capture-hero-glossy.mjs). Les captures de la page issues de la recette sont disponibles aux largeurs [1440](captures/glossy-harmonise/landing-hero-1440.png), [768](captures/glossy-harmonise/landing-hero-768.png), [390](captures/glossy-harmonise/landing-hero-390.png) et [320](captures/glossy-harmonise/landing-hero-320.png).

Les visuels Hero viennent des vrais composants `CampaignLivePreview` et `PosterEditor` exécutés dans une route de fixture locale, sans session, enregistrement ni appel métier. Le QR de la fixture pointe vers localhost et n’est pas opérationnel en production. L’affiche et le jeu conservent le même nom, le même message et le même gain de `−10 % à la prochaine visite`.

## Vérifications

- Les styles modifiés sont limités au Hero de la landing page ; les tailles, la composition, le CTA et les sections suivantes restent inchangés.
- Le test `homepage-final.spec.ts` vérifie le chargement du visuel Glossy et la cohérence de couleur entre le CTA du Hero et celui de la navigation.
- `npm run lint --workspace @okado/landing-page` : réussi.
- `npm run build:landing` : réussi avec Next.js 16.4.6 et 75 routes.
- `npm run test:e2e --workspace @okado/landing-page -- e2e/homepage-final.spec.ts` : 4/4 réussis aux largeurs 1440, 768, 390 et 320 px. Le scénario vérifie la palette calculée, l’absence du lavis lilas précédent, l’alternative textuelle de la roue et l’alignement du CTA avec la navigation.
- Captures Hero aux quatre largeurs générées par ce test après le build correspondant et inspectées visuellement.
- Le benchmark Lighthouse contrôlé antérieur relevait une régression mobile (`81` contre `87` en performance, LCP médian `4 475 ms` contre `3 626,62 ms`, transfert médian `554 930` contre `381 911` octets). Ce n’est pas une mesure de la présente révision de palette.
