# Refonte de l’accueil — comparaison avec la maquette (#1080)

La référence est l’archive `okado-refonte-accueil.zip`, version 2 du 24 décembre 2026. La page conserve les données et les comportements réels du site lorsque la maquette présente une simulation.

## Comparaison, dans l’ordre de la page

| Partie | Reprise | Différences à examiner |
|---|---|---|
| Hero et démonstration | Titre, surlignage, scène photographique, téléphone centré et sélecteur métier. Les scènes et les visuels de roue et de ticket proviennent des ressources de la maquette ou du dépôt ; les roues tournent, le ticket s’ouvre et le parcours mène à un e-mail simulé avec bouton d’inscription. | Le moteur existant conserve ses six combinaisons métier/mécanique et son écran intermédiaire avant de jouer ; la maquette présente trois jeux et lance immédiatement le jeu. Les résultats, le formulaire simulé et l’e-mail sont ceux du moteur existant. Les visuels du hero ne sont pas préchargés et ne disposent pas des variantes de largeur proposées par l’archive. |
| Repères | Quatre repères, dont le prix localisé et la durée d’essai. | Le compteur indique 40 modèles disponibles : le catalogue comprend aussi six inspirations marketing ; la maquette indique 46 sans cette distinction. |
| Comment ça marche | Quatre panneaux avec numéros, visuels et empilement au défilement ; sur mobile, le visuel précède le texte. Le premier panneau montre l’éditeur et des données d’exemple. | Les libellés, les numéros `01` à `04` et quelques détails d’illustration restent ceux du produit ; la maquette utilise `1` à `4`. |
| Avis Google | Plan, téléphone, fiche et carte d’avis illustratifs, ainsi que l’appel à l’action. | La formulation validée rappelle que l’avis et sa note ne conditionnent ni le jeu ni le gain. L’illustration n’est pas un parcours fonctionnel Google. |
| Cadeaux | Trois photos, exemples chiffrés et liens métier, carrousel horizontal sur mobile, appel à l’action et avertissement sur les coûts. | Les conditions détaillées et les montants proviennent des données du site. La bibliothèque interactive complète reste accessible dans « Voir plus d’idées de lots ». |
| Modèles | Éventail de neuf modèles, filtre roues/tickets, flèches, compteur et bouton de personnalisation ; défilement tactile sur mobile. | Le catalogue complet avec ses filtres et aperçus est conservé sous « Voir tous les modèles et les filtres ». Les neuf visuels sont issus du catalogue existant, dont deux inspirations marketing. |
| Espace marchand | Mosaïque de quatre panneaux : tableau de bord, validation du gain, contacts et relance. Les nombres du tableau sont signalés comme des données d’exemple. | L’illustration de tableau est une reconstitution ; les détails fonctionnels existants restent accessibles sous « Voir en détail les outils de l’espace marchand ». |
| Tarif et simulateur | Prix à gauche, résultat du simulateur en tête de la carte à droite, boutons et champs existants. | Prix France/Canada, calcul, bornes, erreurs et mentions légales restent issus du produit ; les libellés et les informations complémentaires sont plus détaillés que sur la maquette. |
| FAQ | Première réponse ouverte, sept questions initiales et huit questions accessibles par dépliage. | Les quinze questions et le JSON-LD restent ceux du site ; leur sélection et leur ordre ne sont pas exactement ceux de la maquette. |
| Appel final et mobile | Panneau violet, grande roue fournie, actions et barre mobile masquée devant les tarifs, le final et les préférences cookies. | Les liens, le suivi des clics et le consentement restent ceux du site. |

## Vérifications et captures

Le lint et le build de `@okado/landing-page` passent. Avec la fixture PostHog de CI, les contrôles desktop/mobile de démonstration, performance et consentement ont obtenu 38 succès et 2 tests ignorés par leur configuration ; les contrôles de composition et les nouveaux tests ciblés ont obtenu 13 succès. Les tests complémentaires des ancres, de la FAQ et des parcours de démonstration ont obtenu 21 succès, et les 10 tests de conversion et de télémétrie passent. Un test dédié intercepte les appels synthétiques de l’éventail pour vérifier les événements de filtre et de navigation.

Les [captures locales](evidence/1080) couvrent les sections à 1280 × 720 et 390 × 844, ainsi que le hero, la démo et les étapes à 1280 × 600. Les états de la démo, la FAQ et le simulateur ont aussi été inspectés. Les captures complètes et variantes de la matrice Playwright sont conservées dans les artefacts du Quality Gate. Les éventuels résultats CI distants sont à vérifier sur la PR avant validation.
