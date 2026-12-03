# Rapport de conformité — SFD D+ complète

**Référence :** `docs/specifications/SFD_DA00_DPLUS_ARBITRAGE.md` et cahier de réalisation DA-00 du 3 décembre 2026. **État :** prototype complet préparé pour validation propriétaire. L’avis ici porte sur la maquette visuelle isolée, pas sur sa mise en œuvre produit.

| SFD | Résultat dans le prototype | État / limite |
|---|---|---|
| Header et Hero | Navigation compacte ; Hero prune avec H1, surtitre cible, sous-titre validé, CTA, affiche de démonstration et confirmation authentique Le Bistro. Composition mobile dédiée ; menu burger visible. | Conforme à D+. Aucun changement des routes ou composants applicatifs. |
| DA-04 — Bénéfices | Une carte principale VIS-10, puis deux cartes asymétriques VIS-11 et VIS-12/29. Le consentement marketing est lisible et présenté comme facultatif. | Conforme. VIS-10/11 et les personnes sont signalées comme illustratives ; l’écran du téléphone VIS-11 provient de la vraie démo. VIS-12 est composé à partir de captures authentiques des contacts synthétiques. |
| DA-05 — Fonctionnement | Quatre étapes distinctes : personnalisation (VIS-13/25), affiche et QR (VIS-14/27), jeu sur téléphone (VIS-15), confirmation, e-mail simulé et retrait (VIS-16/28). | Conforme visuellement. Les QR de revue ne lancent aucun jeu ; aucun e-mail n’est transmis. |
| DA-06 — Démonstration | Sélecteurs et jeu dominant sur fond clair ; états visuels de roue restaurant, ticket boutique et gain avec CTA contextuel. | Conforme aux trois états de maquette. Les onglets changent des captures statiques ; le moteur existant et ses six parcours produit ne sont pas exécutés par le prototype. |
| DA-07 — Galerie | Nude Élégance, Classique, Beauty Pop et Confetti ; deux roues et deux tickets ; filtres, aperçus agrandis et CTA ; grille de deux colonnes sur mobile. | Conforme. Confetti représente les boutiques ; aucune sélection saisonnière dynamique n’est affichée. |
| DA-08 — Espace marchand | Bento sur fond `#302039`, grille CSS explicite 12 colonnes : tableau de bord 8, éditeur 4 ; récompenses, affiches, gains 4 chacune ; contacts/consentements 12. Surfaces blanche, lavande, ivoire et champagne clair. | Conforme. Captures réelles préparées, données synthétiques `.test`, légendes de contexte. Les captures mobiles montrent les vues sélectionnées ; elles ne prétendent pas reproduire une page de données complète. |
| DA-09 — Récompenses | VIS-30, VIS-31 et VIS-32 présentés avant la bibliothèque, avec bénéfice et conditions visibles. VIS-31 est intitulé « Un produit de soin offert », sans laisser entendre que la serviette illustrée est le lot. | Conforme. Images de produits et scènes fictives, identifiées comme illustratives. |
| DA-10 — Secteurs | Restaurant, beauté et boutique utilisent VIS-33, VIS-34 et VIS-35 distincts, avec titre, texte court et lien. Composition éditoriale ; adaptation côte à côte sur mobile. | Conforme. Aucun lieu n’est présenté comme un marchand ou cas client Okado réel. |
| DA-11 — Rentabilité et tarif | Simulateur et prix regroupés dans le chapitre lavande ; simulateur conserve les champs et la formule affichée par le composant de la PR ; carte de prix prune et conditions localisées. | Conforme au contenu consulté. Le simulateur HTML du prototype reproduit l’affichage et la formule de référence ; aucun prix ou calcul produit n’a été modifié. |
| DA-12 — FAQ, CTA, footer | FAQ lisible, liens légaux et internes conservés ; CTA final immersif avec le titre exact « Quel jeu allez-vous proposer à vos clients ? » ; footer autonome avec destinations du site. | Conforme au contenu de la page candidate. Les destinations sont reprises, pas exécutées comme test de services. |
| Fondations graphiques / responsive | Playfair Display pour grands titres, Inter pour interface, palette D+ et motifs retenus ; desktop/tablette/mobile dédiés, CTA principaux 16 px minimum. | Mesures à 1440, 768, 390 et 320 px disponibles dans le manifeste. Aucun débordement horizontal ou défaut de chargement détecté. |
| Prototype isolé | HTML/CSS/JS de revue, assets locaux et métadonnée `noindex, nofollow, noarchive`. | Pas de route ajoutée à l’application, de service distant, d’analytics ou de moteur produit. |

## Confidentialité et intégrité des preuves

Les captures marchandes sont issues des composants Okado, préparées en local avec des fixtures synthétiques. Les adresses de courriel de démonstration sont sous `.test`. Les scènes photo sont générées et ne représentent pas des clients ou établissements réels. Les exports A4/A5 contiennent une URL de test réservée. Les e-mails et états de gains sont des illustrations ; aucune remise, participation, capture de consentement réelle ou transaction n’a été enregistrée.

Le [manifeste image](resources/asset-manifest.json) décrit les 81 fichiers de ressources avec dimensions, format, octets, empreinte SHA-256 et provenance. Le [manifeste du prototype](mockup-complete/assets-manifest.json) décrit les 42 images optimisées utilisées ; les polices et motifs locaux sont également embarqués dans le dossier autonome. Le [registre VIS](../inventaire-visuels.md) décrit le rôle et les limites des 38 références SFD.

## Conclusion

La composition visuelle D+ demandée est livrée sur les sections et formats prévus. La recette automatisée de prototype est réussie. La validation finale de la maquette complète reste réservée à Pierre-Henri BRUNELLE ; son approbation est requise avant d’ouvrir DA-01. Cette conclusion ne vaut ni validation de la PR #909 ni autorisation de merge ou de publication.
