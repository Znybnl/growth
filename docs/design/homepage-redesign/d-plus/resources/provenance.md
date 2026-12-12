# Provenance, droits et limites d’usage

## Scènes illustratives

Les huit images VIS-10, VIS-11 et VIS-30 à VIS-35 ont été générées le 2 décembre 2026 avec OpenAI ImageGen à partir d’instructions visuelles Okado. Elles sont conservées en PNG dans `photos/source/`; les variantes WebP et AVIF desktop/mobile sont des dérivés recadrés et compressés de ces sources, à l’exception de VIS-11 dont l’écran de téléphone a été remplacé par une capture produit réelle.

Elles représentent des scènes fictives. Les personnes, lieux, services et produits de récompense ne sont pas des personnes, clients, commerces ou offres réels d’Okado. Ne pas les présenter comme des témoignages, études de cas, résultats, commerces partenaires ou photographies de clients. Toute utilisation publique devra conserver ce contexte illustratif lorsque le contexte de page pourrait créer une ambiguïté.

Selon les [Conditions d’utilisation d’OpenAI](https://openai.com/policies/terms-of-use/), entre l’utilisateur et OpenAI et dans les limites permises par la loi applicable, l’utilisateur détient les droits sur les résultats générés. Les conditions indiquent aussi que les résultats peuvent ne pas être uniques. Cela ne constitue pas une garantie d’absence de droits de tiers ni un avis sur la protection juridique de chaque image. La pertinence et les droits des visuels doivent être évalués avant toute publication.

## Captures d’interface et d’export

Les captures VIS-24 à VIS-29 proviennent de vrais composants de l’application Okado ouverts sur des routes locales de preuve. Les données visibles sont des fixtures explicitement fictives ; aucun compte marchand de production n’a été utilisé. Les copies, le scénario de capture, les précautions de confidentialité et les limites sont décrits dans [la méthode de capture](methode-de-capture.md).

Le jeu boutique affiché dans VIS-11 vient d’une capture de la démo produit locale. La capture a subi une transformation affine de perspective, un redimensionnement et un masque pour suivre le plan et les bords physiques de l’écran du téléphone. Ces opérations modifient la géométrie des pixels pour le compositing, mais ne génèrent ni ne remplacent le contenu de l’interface. Le masque corrigé maintient le coin inférieur droit dans l’écran sur le cadrage mobile.

Les nouvelles captures source VIS-25, VIS-26 et VIS-28 ajoutées pour la maquette ont été produites localement sur la branche de la PR #909. Elles montrent l’étape Apparence, une configuration fictive des lots et des états mobiles de gains. Les données saisies sont des fixtures synthétiques ; les e-mails utilisent `.test`. Elles sont recensées avec leur origine et leurs empreintes dans le manifeste.

Les exports VIS-27 sont issus des fonctions d’export de production exécutées avec une configuration synthétique. Le code QR encode une URL réservée en `.test` et n’est pas destiné à une utilisation publique. Le QR vu dans la capture du générateur reste un aperçu statique de la fixture.

## Formats, dérivés et intégrité

- Les PNG sources générés sont conservés sans recadrage.
- Les rendus photo WebP sont encodés en qualité 82, effort 6 ; les rendus AVIF en qualité 58, effort 6 avec sous-échantillonnage 4:2:0. Les deux formats sont recadrés en 1440 × 960 et 960 × 1200 avec le positionnement attention de Sharp.
- Les captures d’application et les exports A4/A5 sont conservés en PNG pour garder le texte et les pixels d’interface lisibles.
- [Le manifeste](asset-manifest.json) consigne les dimensions, le format, la taille et l’empreinte SHA-256 de chaque ressource image.

Les métadonnées et les sources sont fournies pour permettre une vérification et un nouveau traitement. Les recadrages sont à examiner dans leur contexte final avant mise en production.
