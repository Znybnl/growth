# DA-00 D+ — Recette finale de conception

Le prototype assemble les composants DemoExplorer, LandingDemo et DemoScratchCard de la PR #909. Les modules d’analytique et de navigation Next sont remplacés dans le bundle de revue. Les coordonnées de démonstration sont en lecture seule. La démo fonctionne depuis l’archive extraite et utilise des états locaux.

Les trois titres conservent les règles de centrage existantes. L’étape du QR code présente les deux affiches A4 et A5. Sur mobile, une fenêtre plus courte montre les indicateurs du tableau de bord. Le zoom conserve la capture complète. Les autres cartes et les réglages du simulateur sont conservés.

## Vérification et captures

La commande de recette est `node docs/design/homepage-redesign/d-plus/mockup-complete/scripts/render-mockup.mjs`. Le [manifeste](mockup-complete/screenshots-final/render-manifest.json) répertorie les captures et résultats par largeur. Ouvrir `mockup-complete/index.html` après extraction de l’archive.

## Conformité et écarts résiduels

- DA-06 couvre les six choix secteur × mécanique, le redémarrage, la confirmation et l’aperçu d’e-mail. Le CTA conserve le lien d’inscription.
- DA-07 conserve 39 modèles disponibles et Confetti comme exemple d’une campagne existante.
- DA-08 conserve les preuves issues des captures marchandes.
- DA-11 conserve les paramètres, la formule et la synchronisation du simulateur.
- Les issues #910 à #913 restent des évolutions distinctes.

## Audit des dépendances

Le [workflow précédent](https://github.com/Znybnl/growth/actions/runs/47341512740) confirme l’échec du job source/build à l’étape d’audit des dépendances de production. L’avis de sévérité élevée concerne la dépendance existante `dompurify`. Le lot D+ ne modifie aucun manifeste de dépendance ni la règle d’audit. Une mise à jour applicative et sa recette relèvent d’un chantier séparé. Les jobs Landing, PostHog et visuel de ce workflow ont réussi.

## Résultats de l’exécution finale

- 24 parcours complets, soit les six combinaisons aux quatre largeurs. Le bureau exerce le grattage au pointeur. Les autres largeurs exercent la révélation au clavier.
- 68 images sur 68 et les deux familles de polices chargées à chaque largeur. Aucun débordement horizontal de la page, aucune erreur JavaScript ou requête en échec.
- Zéro violation axe-core au chargement initial aux quatre largeurs. Les états interactifs ont été exercés par la recette Playwright. Aucun audit manuel au lecteur d’écran n’a été réalisé.
- Galerie de 39 modèles, filtres, rail, ouverture et retour du focus par Échap vérifiés aux quatre largeurs. Zoom marchand contrôlé aux quatre largeurs et navigation mobile vérifiée à 390 px.
- Calculateur vérifié dans les deux sens, puis avec saisie vide, marge nulle et valeur supérieure au maximum initial du slider. Les valeurs par défaut ont été rétablies.
- Quatre pages complètes, 56 captures de section, 36 vues de démonstration et 12 captures de filtres et de fenêtres d’aperçu.
