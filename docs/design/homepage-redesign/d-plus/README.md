# DA-00 D+ — ressources pour la revue

## État

La direction D — « Créativité professionnelle » et le Hero D+ desktop/mobile, avec Playfair Display pour les grands titres, ont été validés par le propriétaire le 3 décembre 2026. Inter reste la police du texte courant et des interfaces.

Le présent lot rassemble les ressources demandées après cette validation. Le dossier contient les captures authentiques des interfaces de démonstration Okado, les visuels générés explicitement illustratifs, leurs variantes optimisées et leur provenance. **Le lot est prêt pour revue propriétaire.** La maquette complète D+ commencera après validation de ce lot. L’issue #914 reste ouverte.

## Ouvrir les livrables

- [Planche de revue du Hero D+](index.html)
- [Arbitrage D+](arbitrage-dplus.md)
- [Spécification complète D+](SFD_DA00_DPLUS_ARBITRAGE.md) · source durable également copiée dans `docs/specifications/`
- [Système visuel consolidé](systeme-visuel.md)
- [Décisions actées et validation restante](decisions-a-valider.md)
- [Recette visuelle du Hero](recette-hero.md)
- [Dossier des ressources](resources/README.md)
- [Provenance, droits et recommandations d’usage](resources/provenance.md)
- [Méthode de capture et limites](resources/methode-de-capture.md)
- [Archive ZIP du lot de ressources](dplus-resource-pack-review.zip)

Captures : [desktop 1440 px](screenshots/hero-1440.webp), [tablette 768 px](screenshots/hero-768.webp), [mobile 390 px](screenshots/hero-390.webp), [contrôle 320 px](screenshots/hero-320.webp), [comparatif typographique 1440 px](screenshots/typographie-1440.webp), [comparatif typographique 390 px](screenshots/typographie-390.webp).

## Ressources principales

- Huit scènes illustratives VIS-10, VIS-11 et VIS-30 à VIS-35, fournies en PNG source et en WebP/AVIF recadrés pour desktop (1440 × 960) et mobile (960 × 1200).
- VIS-11 superpose des pixels d’une vraie capture du jeu de démonstration boutique sur une photo générée avec téléphone vierge. L’interface et le QR sont ceux de la démonstration locale ; aucune vraie campagne ni aucun QR utilisable n’est représenté.
- Captures produit VIS-24 à VIS-29 : les interfaces sont réelles, les données sont fictives et servent uniquement à la revue. Les vues mobile sont fournies pour les écrans où elles sont disponibles.
- VIS-27 comprend les captures du générateur et des exports A4/A5 créés avec les fonctions de production. Les exports utilisent une URL réservée en `.test`. Le QR statique présent dans la capture d’interface n’est qu’un aperçu.
- Captures de démonstration : roue restaurant, roue boutique, ticket boutique, confirmation avec CTA contextuel et e-mail simulé. Aucun e-mail n’a été envoyé.
- [Manifeste des fichiers](resources/asset-manifest.json) : dimensions, formats, octets et empreintes SHA-256.

## Périmètre et garde-fous

Livraison documentaire et graphique uniquement. Aucun fichier applicatif, parcours, moteur de jeu, prix, analytics ou consentement n’a été modifié. Les captures marchandes emploient des fixtures synthétiques sur les routes locales réservées à la démonstration. Les scènes générées sont identifiées comme illustratives ; elles ne représentent pas des clients, marchands, témoignages ou résultats Okado réels.

Les issues #910 (captures marchandes) et #912 (photographies) restent séparées et ouvertes, comme évolutions non bloquantes. #911 (témoignages authentiques) et #913 (modèles saisonniers) restent également distinctes. La maquette complète, DA-01, le merge et le déploiement de production ne font pas partie de cette étape. La PR #909 reste ouverte et non fusionnée.
