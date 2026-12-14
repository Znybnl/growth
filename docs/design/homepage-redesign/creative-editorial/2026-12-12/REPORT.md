# Recette ciblée du contour inférieur du Hero

## Ajustements

- La décoration `heroExclamationDplus` a été retirée du Hero.
- Le `clipPath` photo fermé, en `objectBoundingBox`, conserve son contour supérieur et remonte désormais doucement vers le bord droit : `C.62 1 .82 .96 1 .93 L1 0 Z`.
- Le bord droit reste une ligne verticale sans rayon, alignée au bord droit de l’écran. Le halo lilas indépendant est conservé. La photographie a ensuite été remplacée par la ressource fournie; voir la mise à jour ci-dessous.
- Aucun autre élément du Hero ni aucune autre section n’a été modifié. La photographie n’a pas été régénérée.

## Inspection visuelle

Ces premières captures documentent la correction du contour avant le remplacement de la photographie. La capture desktop est à 1440 × 900; le contour bas y forme une courbe continue qui remonte vers la droite. Les captures responsive précédant le remplacement sont conservées ici pour l’historique.

- [Capture 1440 × 900](captures/hero-clip-curve-1440x900.png)
- [Capture 768 × 1024](captures/hero-clip-curve-768x1024.png)
- [Capture 390 × 844](captures/hero-clip-curve-390x844.png)
- [Capture 320 × 844](captures/hero-clip-curve-320x844.png)

## Vérifications

- `npm run lint --workspace @okado/landing-page` : réussi.
- `npm run build --workspace @okado/landing-page` : réussi avant le test, afin que Playwright serve le code final compilé.
- `npm run test:e2e --workspace @okado/landing-page -- e2e/homepage-da02-da03.spec.ts --project=desktop` : **3/3 tests réussis**; la matrice du Hero couvre 1920 × 1080, 1440 × 900, 1280 × 720, 1280 × 600, 1152 × 900, 1024 × 900, 768 × 1024, 390 × 844 et 320 × 844. Elle vérifie la courbe exacte, l’absence de l’exclamation, le clipPath fermé, le halo, l’alignement droit et l’absence de débordement horizontal.

Le premier lancement E2E avait servi le build local antérieur à la modification; son assertion a correctement détecté l’ancien tracé. Après reconstruction, la suite complète a réussi sur le build à jour.

## Mise à jour — photographie fournie pour le Hero

La photo `Header.jpeg` (2720 × 1531, 2 358 570 octets) remplace l’image précédente dans le Hero. Elle est servie sous forme de deux WebP :

| Variante | Dimensions | Poids | Réduction par rapport au JPEG |
|---|---:|---:|---:|
| Desktop | 1920 × 1080 | 210 202 octets | 91,1 % |
| Mobile, qualité 76 | 768 × 627 | 64 332 octets | 97,3 % |

Le cadrage mobile met la commerçante et son téléphone au centre. La photo n’a pas été régénérée. Les captures suivantes montrent le rendu final après remplacement :

- [Capture 1440 × 900](captures/hero-header-1440x900.png)
- [Capture 768 × 1024](captures/hero-header-768x1024.png)
- [Capture 390 × 844](captures/hero-header-390x844.png)
- [Capture 320 × 844](captures/hero-header-320x844.png)

Après remplacement, lint et build ont réussi. L’E2E ciblé a réussi **3/3** avec la matrice des neuf viewports ci-dessus et axe-core. La durée du test responsive a été portée à 90 secondes après qu’un run ait dépassé le timeout initial de 30 secondes sans échec d’assertion; le run suivant a terminé avec succès en 43,2 secondes.
