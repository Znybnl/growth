# Dossier de sources — animation commerciale à Pâques

**Statut :** publié le 5 décembre 2026 après approbation éditoriale de Pierre-Henri BRUNELLE. Sources consultées le 5 décembre 2026. L’analyse d’intention s’appuie sur un échantillon de pages accessibles et ne mesure ni les positions ni le trafic.

## Données de recherche et périmètre

`content-engine/private-data/` est absent de ce worktree ; les exports Keyword Planner/Search Console antérieurs n’étaient pas présents dans les emplacements vérifiés. La liste suivie de 54 candidats n’inclut aucun terme Pâques et n’apporte pas de volumes. Les données Google sont donc **non disponibles pour ce sujet**. Les pages Requêtes et Pages de GSC ne peuvent pas être rapprochées sans extraction requête–URL documentée. Ne pas interpréter une valeur absente comme un volume nul.

Expressions étudiées comme hypothèses d’intention : « animation commerciale Pâques », « animation Pâques magasin », « idées animation Pâques commerce », « jeu concours Pâques magasin », « jeu Pâques en boutique », « chasse aux œufs magasin », « animation Pâques institut de beauté » et « animation Pâques restaurant ». Aucune expression ne reçoit un volume attribué.

## Références publiques consultées

- [Service-Public.fr — jours fériés en 2027](https://www.service-public.gouv.fr/particuliers/actualites/A19019) : donne le lundi de Pâques au 29 mars 2027 ; le dimanche de Pâques est le 28 mars. Ne déduit pas les horaires d’ouverture d’un commerce.
- [DGCCRF — loteries et pratiques commerciales réglementées](https://www.economie.gouv.fr/dgccrf/les-fiches-pratiques/loterie-des-pratiques-commerciales-reglementees) : loteries publicitaires autorisées sous réserve de loyauté ; possibilité d’une obligation d’achat sous conditions. L’article recommande de vérifier la mécanique concrète, pas de réutiliser un modèle juridique universel.
- [CNIL — organisation de jeux-concours](https://www.cnil.fr/fr/cnil-direct/question/organisation-de-jeux-concours-que-faire) : information des personnes, sécurité des données, registre et recours au DPO le cas échéant.
- [CNIL — prospection par courriel et SMS](https://www.cnil.fr/fr/la-prospection-commerciale-par-courrier-electronique-sms-mms-et-automate-dappel) : vérifier le régime de prospection électronique et ses exceptions ; distinguer la gestion du jeu de l’utilisation marketing des coordonnées.
- [CNIL — minimiser les données collectées](https://www.cnil.fr/fr/minimiser-les-donnees-collectees) : ne collecter que les informations nécessaires aux finalités définies.

## Pages de résultats examinées

- [Proxity — Pâques arrive : idées d’animations pour la boutique](https://proxity-edf.com/nos-publications/paques-arrive-quelques-idees-danimations-pour-votre-boutique/) : page datée du 5 mars 2021 ; chasse aux œufs, vitrine et idée de coordination entre commerces.
- [Mediaposte — animation commerciale pour Pâques](https://www.mediaposte.fr/ressources/articles/animation-commerciale-pour-paques-comment-faire-la-difference/) : page du 4 février 2022 couvrant communication, chasse virtuelle, concours et activation en magasin ; les promesses de trafic/ventes de la page ne sont pas reprises.
- [Tactill — sept idées de Pâques](https://www.tactill.com/blog/animation-de-paques-7-idees-vues-sur-instagram/) : page datée du 17 avril 2019, avec exemples de fleuriste, jeu, vitrine, créations et chasse aux œufs.

Cet échantillon confirme qu’il existe des contenus orientés idées pour commerçants, mais pas la taille de la demande ni les positions relatives. Valeur ajoutée proposée : aider une petite équipe à choisir selon l’objectif, le lieu et le service ; présenter les moyens/limites ; fournir un budget hypothétique calculable et un rétroplanning du 31 janvier au 3 avril (J+7 après l’opération fictive du 27 mars). La date du dimanche 28 mars vient de la demande du propriétaire ; Service-Public confirme le lundi de Pâques au 29 mars 2027. Liens entrants à proposer après approbation : depuis la ligne Pâques du calendrier marketing, vers le guide pratique annuel ; depuis le guide général des animations, dans son passage sur les temps forts saisonniers. Aucun lien entrant n’est ajouté dans ce travail.

## Vérification produit

Références : [fonctionnement d’Okado](https://www.okado.app/comment-ca-marche), `docs/PRODUCT.md`, `docs/DOMAIN_RULES.md`, `content-engine/knowledge/product.md` et `apps/landing-page/src/lib/blog.ts`. Okado permet des jeux mobiles roue ou ticket par QR code, la configuration des lots et conditions, et la prévisualisation avant diffusion. Le retrait est une étape distincte supervisée par l’équipe marchande. Aucune chasse géolocalisée ni orchestration automatique entre commerces n’a été trouvée ; dans l’exemple, la chasse physique reste une mécanique papier gérée par la librairie, hors d’Okado. Les fonctionnalités exactes doivent encore être revues par le propriétaire.

## Calcul vérifiable de l’exemple fictif

8 livres jeunesse × 7 € TTC fictifs = 56 € ; 2 affiches A3 illustrées de la sélection jeunesse, achetées comme lots et distinctes du support d’annonce, × 6 € = 12 € ; 30 cartes numérotées à souche × 0,20 € = 6 € ; équipe 5 h × 18 €/h hypothétiques = 90 € ; total engagé estimé = 164 €. La participation est gratuite et sans achat ; une carte complète retournée avant 16 h 45 participe au tirage à 17 h. Les huit premiers numéros tirés donnent chacun un livre, les deux suivants une affiche, sans lot attribué deux fois. Les numéros gagnants sont annoncés sur place et les lots peuvent être retirés sur présentation du talon jusqu’au 3 avril 2027 ; les lots non attribués ou non réclamés ne font pas l’objet d’un second tirage dans cet exemple. Aucun nom ni contact n’est collecté. La mécanique est physique et papier, pas une fonction Okado. Les cinq heures, tarifs unitaires et coûts sont des hypothèses fictives, pas des prix observés. Le budget inclut un coût de temps estimatif et exclut tout coût non listé (livraison, abonnement éventuel, fiscalité non modélisée). Base de calcul à harmoniser HT/TTC en situation réelle.

## Illustration et réserves pour la relecture humaine

L’image `apps/landing-page/public/images/blog/animation-commerciale-paques.webp` est une illustration originale générée pour ce brouillon avec le générateur d’image intégré (aucun logo, texte, commerce ou résultat réel représenté). Son format et son alt text ont été relus visuellement. Elle ne constitue pas un témoignage ni une photographie d’une opération.

Confirmer le positionnement et les exemples sectoriels, le fonctionnement du CTA et l’adéquation du visuel. Les conditions d’un jeu avec gain, obligation d’achat, âge des participants, prise de photos ou collecte d’informations dépendent du cas ; obtenir un avis juridique si nécessaire. Pour les animations familiales, les conseils de surveillance et de circulation sont pratiques, pas une déclaration de conformité juridique. La participation à un jeu QR n’est pas décrite comme hors ligne et reste facultative.
