# QA UX — confirmation d’enregistrement et de publication

Issue : [#875 — Optimiser la confirmation d’enregistrement et de publication](https://github.com/Znybnl/growth/issues/875)

## Périmètre

La modale disposait déjà du QR réel, de la prévisualisation, du téléchargement explicite et de l’accès à l’affiche. Cette évolution clarifie les libellés et donne au marchand une consigne concrète pour diffuser un jeu publié. Les comportements, routes, événements et règles de publication restent inchangés.

Les captures ci-dessous proviennent du fixture E2E local. Elles couvrent les deux rôles, les deux états et les formats bureau/mobile.

| Variante | Avant bureau | Avant mobile | Après bureau | Après mobile |
|---|---|---|---|---|
| Marchand — brouillon | [PNG](before/merchant-draft-1280x720.png) | [PNG](before/merchant-draft-390x844.png) | [PNG](after/merchant-draft-1280x720.png) | [PNG](after/merchant-draft-390x844.png) |
| Marchand — publié | [PNG](before/merchant-published-1280x720.png) | [PNG](before/merchant-published-390x844.png) | [PNG](after/merchant-published-1280x720.png) | [PNG](after/merchant-published-390x844.png) |
| Admin — brouillon | [PNG](before/admin-draft-1280x720.png) | [PNG](before/admin-draft-390x844.png) | [PNG](after/admin-draft-1280x720.png) | [PNG](after/admin-draft-390x844.png) |
| Admin — publié | [PNG](before/admin-published-1280x720.png) | [PNG](before/admin-published-390x844.png) | [PNG](after/admin-published-1280x720.png) | [PNG](after/admin-published-390x844.png) |

## Évaluation visuelle

Notes subjectives sur 10, évaluées à partir des captures locales. Pondération : esthétique 10 %, hiérarchie 15 %, clarté de l’état 20 %, simplicité des actions 15 %, aide à la diffusion 20 %, adaptation mobile 10 %, accessibilité 10 %.

| Critère | Avant | Après | Observation |
|---|---:|---:|---|
| Esthétique | 8,5 | 8,5 | La mise en page, le QR et les contrastes restent cohérents. |
| Hiérarchie | 8,5 | 8,5 | Le statut, le message et les actions restent bien ordonnés. |
| Clarté de l’état | 8,5 | 9 | « Brouillon » distingue l’état du fait que l’enregistrement a réussi ; le titre admin décrit toujours un enregistrement, même après une publication. |
| Simplicité des actions | 9 | 9 | Prévisualiser et télécharger restent des actions explicites. |
| Aide à la diffusion | 5,5 | 8,5 | Le message publié indique maintenant où placer le QR : au comptoir ou sur les tables. |
| Adaptation mobile | 8,5 | 8,5 | Le QR et les actions restent visibles sans débordement sur les formats vérifiés. |
| Accessibilité | 9 | 9 | Les noms accessibles, le statut et le parcours clavier existants sont conservés et vérifiés. |
| **Note pondérée** | **8,0** | **8,7** | **Gain concentré sur la compréhension de l’état et la diffusion.** |

## Contrôles

- E2E Playwright : variantes marchand/admin et brouillon/publié, QR réel de fixture, aperçu, téléchargement explicite, lien affiche, clavier et absence de débordement sur 320×844, 390×844, 768×1024, 1280×600, 1280×720 et 1440×900.
- Captures Playwright examinées visuellement. L’activation de la fenêtre Chrome locale n’a pas abouti ; aucune revue interactive manuelle n’a été réalisée.
- Fixtures synthétiques uniquement : aucun compte, jeu ou événement de production utilisé.
