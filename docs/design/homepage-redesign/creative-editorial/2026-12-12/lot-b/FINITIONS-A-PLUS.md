# Finitions Creative Editorial — lot B A+

Code applicatif : `6fb01ca7ef40dbc2694eebed7e47cb0af7040635`. Les captures ont été produites à partir du même code applicatif, avec le commit de tests `39335796df037f0e7f875b74671b7033413b01bb` en HEAD. La préversion du code est https://okado-index-htrof31d8-pierrehbrunelle-8100s-projects.vercel.app/ (HTTP 200, noindex).

La galerie ne comporte plus de fonds individuels ; les filtres sont alignés. Le dashboard est décoratif. La personnalisation associe le jeu réel Maison Sépia à un panneau abstrait ; le retrait utilise une illustration sans QR exploitable, et les contacts mobiles une liste abstraite avec accès à la capture réelle. Les valeurs des récompenses et les étapes du retrait restent en HTML.

## Vérifications

Lint et build landing réussis. Test ciblé DA-08/09 avec axe et matrice responsive réussi. Suite E2E complète : 301 réussis, 74 ignorés, 1 échec : l’ancien test attendait le lien d’agrandissement du dashboard. L’assertion a été adaptée à l’illustration décorative ; une seconde attente d’image masquée a été adaptée aux images visibles. La relance ciblée de ce test réussit. La suite complète n’a pas été relancée après correction des tests : elle n’est pas déclarée verte.

Captures sous `captures/final-6fb01ca/` : neuf formats ; images et polices chargées et débordements vérifiés par le script. Inspection visuelle effectuée sur les compositions desktop 1440 et mobile 320 et 390. Les captures `final-b4119bc` précèdent la correction mobile des contacts.

Les mesures Lighthouse du rapport précédent portent sur `6c129da` et ne constituent pas une mesure de ce candidat. Nouvelle mesure à effectuer. Le Quality Gate ne présente pas de run pour le commit applicatif au moment du contrôle.

## Conflits avec main

Une simulation de fusion avec main `727bdf3` détecte deux conflits : `apps/web-app/e2e/fixtures/template-rendering.tsx` et `apps/web-app/src/app/dev/template-rendering-proof/page.tsx`. Dans un chantier technique distinct, conserver simultanément les paramètres `darkenPercent` et `brand`, la configuration des thèmes Beauté et le mode `catalog-mobile`, ainsi que les changements de main liés au fond ; vérifier la page de preuve et les tests associés. Préserver les corrections de sécurité #916 déjà intégrées à main. Aucun merge ni rebase n’a été réalisé ici.

Réserves : nouvelle mesure Lighthouse, contrôle Quality Gate et préparation effective de la résolution technique dans un chantier distinct ; comparatifs et captures individuelles restent à compléter avant réception définitive.

Des captures individuelles galerie, personnalisation, récompenses, supports, gains et contacts ont aussi été produites pour 1440, 768, 390 et 320 px ; consentement refusé, lanceur cookies masqué pour les captures. Le suivi technique distinct est [l’issue #1002](https://github.com/Znybnl/growth/issues/1002). Le benchmark du candidat a été déclenché dans [le run 49095179058](https://github.com/Znybnl/growth/actions/runs/49095179058) ; son résultat reste à vérifier.

Comparatifs directs : [galerie avant](captures/a-plus-final/1440x900/modeles.webp) / [après](captures/final-6fb01ca/1440x900/galerie.png) ; [espace marchand avant](captures/a-plus-final/1440x900/merchant.webp) / [après](captures/final-6fb01ca/1440x900/merchant.webp) ; [avant mobile](captures/a-plus-final/390x844/merchant.webp) / [après mobile](captures/final-6fb01ca/390x844/merchant.webp). Les captures de section, nommées galerie, personnalisation, récompenses, supports, gains et contacts, sont disponibles dans chacun des dossiers 1440x900, 768x1024, 390x844 et 320x844.

## Lighthouse des finitions

[Run 49095179058](https://github.com/Znybnl/growth/actions/runs/49095179058) réussi : cinq mesures par cible et profil, et neuf mesures de diagnostic distinctes après refus. Scores médians première visite :

| Cible | Profil | Performance | Accessibilité | Bonnes pratiques | SEO | LCP | Transfert |
|---|---|---:|---:|---:|---:|---:|---:|
| Production `727bdf3` | Mobile | 95 | 100 | 100 | 100 | 2 832 ms | 382 328 o |
| Référence pré-A+ `802e016` | Mobile | 88 | 100 | 100 | 100 | 3 769 ms | 554 303 o |
| Finitions `6fb01ca` | Mobile | 87 | 100 | 100 | 100 | 3 893 ms | 561 194 o |
| Production `727bdf3` | Desktop | 100 | 100 | 100 | 100 | 635 ms | 485 995 o |
| Référence pré-A+ `802e016` | Desktop | 100 | 100 | 100 | 100 | 746 ms | 539 754 o |
| Finitions `6fb01ca` | Desktop | 100 | 100 | 100 | 100 | 784 ms | 546 645 o |

Par rapport à la référence pré-A+ dans ce même run : −1 point mobile, +124 ms LCP médian et +6 891 octets ; les plages LCP se recouvrent. Le déficit face à la production demeure marqué : −8 points et +1 062 ms. La comparaison directe avec le lot A+ précédent nécessiterait de mesurer `6c129da` dans le même run ; les anciennes mesures ne sont pas assimilées à ce candidat. Le SEO à 100 concerne un build local, tandis que la préversion conserve noindex. Le rapport détaillé et les 39 audits sont dans l’artefact du run.
