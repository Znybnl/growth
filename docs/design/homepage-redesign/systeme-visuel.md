# Système visuel proposé pour la direction B

**Statut :** proposition de design, non fusionnée et non appliquée au code produit. Les valeurs sont reprises du SFD. L’objectif DA-00 est d’en montrer les rôles dans une composition, pas d’en changer les décisions.

## Palette

| Token proposé | Valeur | Usage proposé |
|---|---|---|
| brand-primary | #6C00F6 | CTA principaux et liens d’action |
| brand-primary-hover | #5700CE | Survol et focus actif |
| brand-ink | #24142A | Titres et texte principal |
| brand-dark | #302039 | Un chapitre marchand ou une mise en scène forte |
| brand-lavender | #F4ECFF | Fonds alternés, sans contour systématique |
| brand-lavender-strong | #E9D8F9 | Motifs et séparation douce |
| brand-cream | #FFFCF9 | Fond général |
| brand-white | #FFFFFF | Surface d’interface lisible |
| text-secondary | #645D69 | Texte de soutien |
| border-subtle | #E8DFEA | Séparateur uniquement si utile |
| accent-gold | #D8B875 | Surprise et récompense |
| status-success | #28765B | Confirmation d’état |

La majorité des surfaces reste crème ou blanche. Pas de halo, transparence décorative ou dégradé global.

## Typographie

- Conserver Inter, chargé actuellement par l’application.
- Respecter les tailles cibles du SFD : H1 64–80 px sur grand écran, 48–56 px sur tablette, 36–42 px sur mobile ; H2 majeurs 48–56, 38–46 et 30–36 px.
- Texte courant 16–18 px et interligne 1,55–1,75.
- Donner aux CTA 16 px minimum et une distinction nette entre action principale et action secondaire.
- Étudier une autre police de titre seulement après approbation d’une maquette comparée à Inter.

## Grille et espacements

- Conteneur immersif jusqu’à 1440 px, contenu standard jusqu’à 1280 px, lecture éditoriale jusqu’à 860 px.
- Grille de 12 colonnes desktop, 8 tablette, 4 mobile.
- Gouttières de 24–32 px, 20–24 px, puis 12–16 px.
- Marges latérales 64–80 px, 24–40 px, puis 16–20 px.
- Échelle commune 4, 8, 12, 16, 24, 32, 48, 64, 80, 96, 120 et 144 px.
- Chapitres principaux séparés par environ 96–120 px sur desktop et 48–64 px sur mobile ; rapprocher les éléments qui forment une même histoire.

## Formes et profondeur

- Boutons : rayon 10–14 px ; contrôles : 8–12 px ; cartes : 16–20 px ; scène principale : 24–32 px.
- Supprimer les doubles bordures et les cartes imbriquées sans rôle.
- Réserver les ombres aux éléments qui doivent visuellement flotter : téléphone, panneau ou affiche.

## Motifs et mouvements

- VIS-01 : cercle segmenté inspiré d’une roue, géométrique et discret.
- VIS-02 : étoile quatre branches en violet ou champagne, peu fréquente.
- VIS-03 : trait de parcours du QR au cadeau.
- VIS-04 : une famille d’icônes à épaisseur cohérente, réutiliser Lucide existant.
- Animations intentionnelles de 150–350 ms, aucun défilement forcé ; respecter prefers-reduced-motion.

## Images et captures

- Utiliser les images de démonstration et modèles déjà publiés lorsque leur source et leur rôle sont identifiés.
- Donner à un seul objet la dominance visuelle dans chaque composition.
- Le visuel de l’affiche A5 existant reste une mise en situation illustrative ; son QR n’est pas décodable dans les vérifications faites. Ne pas le présenter comme QR de diffusion actif.
- L’image de confirmation du prototype est une vraie capture de la démo locale, lot 1 dessert, sans saisie de nom ou d’adresse.
- Le dashboard est une capture existante de l’espace Okado portant la mention données fictives.
- Les captures manquantes ne doivent pas être reconstruites comme des interfaces réelles. Voir #910 ; la diversité des photos reste #912.

## Règles d’accessibilité de composition

- Contraste vérifié pour chaque couple texte/fond avant implémentation.
- Conserver l’ordre de lecture lorsque les colonnes s’empilent.
- Les captures décoratives auront un texte alternatif vide ; les captures informatives décriront le produit affiché.
- La navigation et les commandes de démonstration gardent leurs noms accessibles, leur focus visible et leur alternative clavier existante.
- Le sens ne dépend ni de la couleur, ni de l’animation, ni du survol.
- Les cartes et champs ne doivent pas être réduits à du texte trop petit sur mobile.
