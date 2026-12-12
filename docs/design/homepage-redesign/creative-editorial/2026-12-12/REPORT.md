# Recette ciblée du contour inférieur du Hero

## Ajustements

- La décoration `heroExclamationDplus` a été retirée du Hero.
- Le `clipPath` photo fermé, en `objectBoundingBox`, conserve son contour supérieur et remonte désormais doucement vers le bord droit : `C.62 1 .82 .96 1 .93 L1 0 Z`.
- Le bord droit reste une ligne verticale sans rayon, alignée au bord droit de l’écran. Le halo lilas indépendant et la photographie d’origine sont conservés.
- Aucun autre élément du Hero ni aucune autre section n’a été modifié. La photographie n’a pas été régénérée.

## Inspection visuelle

La capture principale est un rendu navigateur à 1440 × 900. Le contour bas forme une courbe continue et remonte vers la droite. Le sommet de la chevelure reste visible avec une marge dans le cadrage desktop. Les versions tablette et mobiles ont également été inspectées.

- [Capture 1440 × 900](captures/hero-clip-curve-1440x900.png)
- [Capture 768 × 1024](captures/hero-clip-curve-768x1024.png)
- [Capture 390 × 844](captures/hero-clip-curve-390x844.png)
- [Capture 320 × 844](captures/hero-clip-curve-320x844.png)

## Vérifications

- `npm run lint --workspace @okado/landing-page` : réussi.
- `npm run build --workspace @okado/landing-page` : réussi avant le test, afin que Playwright serve le code final compilé.
- `npm run test:e2e --workspace @okado/landing-page -- e2e/homepage-da02-da03.spec.ts --project=desktop` : **3/3 tests réussis**; la matrice du Hero couvre 1920 × 1080, 1440 × 900, 1280 × 720, 1280 × 600, 1152 × 900, 1024 × 900, 768 × 1024, 390 × 844 et 320 × 844. Elle vérifie la courbe exacte, l’absence de l’exclamation, le clipPath fermé, le halo, l’alignement droit et l’absence de débordement horizontal.

Le premier lancement E2E avait servi le build local antérieur à la modification; son assertion a correctement détecté l’ancien tracé. Après reconstruction, la suite complète a réussi sur le build à jour.
