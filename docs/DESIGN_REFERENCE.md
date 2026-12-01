# Okado — Référence graphique principale

> **Statut :** référence graphique principale du SaaS, actualisée le 30 novembre 2026.
> L’audit [`UI_HOMOGENIZATION_AUDIT.md`](./UI_HOMOGENIZATION_AUDIT.md) reste une archive historique ; ses recommandations ne prévalent pas sur ce document ni sur les décisions produit ultérieures validées.

## Périmètre

Cette référence s’applique aux interfaces SaaS : espace marchand, administration, authentification, onboarding et chrome des éditeurs. Les jeux publics, les pages de gain et de retrait, ainsi que les aperçus conservent leur identité et leurs comportements actuels.

Les routes, API, données, permissions, règles métier, préférences de consentement et performances restent hors de son périmètre.

## Couleurs et typographie

| Rôle | Valeur | Usage |
| --- | --- | --- |
| Aubergine principal | `#611F69` | Action principale, focus et sélection active |
| Fond de page | `#FEFBFF` | Canvas principal du SaaS |
| Texte principal | `#1D1C1D` | Titres et texte courant |
| Prune profond | `#481A54` | Surfaces et états actifs déjà en place |
| Lavande | `#F9F0FF` | Accent, sélection et skeleton |
| Bordure lavande | `#EAC8FE` | Cartes, menus et séparateurs SaaS |
| Graphite | `#454245` | Texte secondaire soutenu |
| Gris moyen | `#696969` | Aide et métadonnées |
| Blanc | `#FFFFFF` | Cartes et champs |
| Toile lin locale | `#FCFCFC` | Surface locale existante ; ce n’est pas le fond de page |

La police des interfaces SaaS est **Inter**. Les polices des templates de jeux et des aperçus ne sont pas concernées. Les couleurs sémantiques restent réservées aux statuts et états correspondants. Aucune nouvelle couleur ni substitution de palette n’est introduite par cette référence.

## Formes, dimensions et densité

| Élément | Référence |
| --- | --- |
| Boutons | Rayon `4px` ; hauteur principale `44px`, secondaire `40px`, compacte `36px` |
| Champs | Rayon `12px`, hauteur courante `44px` |
| Cartes de section | Rayon `16px` |
| Cartes compactes et éléments de liste | Rayon `8px` |
| Modales | Rayon `32px` |
| Badges de statut | Rayon `4px`, avec couleur sémantique |

Les espacements suivent une base de `8px`; les sections du back-office gardent généralement `24–32px` d’écart. La densité déjà validée sur ordinateur et téléphone est conservée. Une référence de rayon ou de couleur ne justifie pas à elle seule de remplacer un style local : les exceptions de composant restent possibles quand elles répondent à un besoin identifié. Les tokens globaux ne sont pas modifiés pour effacer ces exceptions.

## Navigation marchande — #898

La navigation claire mesure 248 px et utilise un fond blanc, une bordure `#EDEAED` et le logo Okado. Le bouton aubergine « Créer un jeu » avec l’icône Plus précède les liens Accueil, Mes jeux, Résultats, Valider un retrait et Mon compte. La sélection associe une surface `#F9F0FF`, du texte et une icône aubergine, ainsi qu’un repère latéral. La rubrique Mes jeux conserve la route `/campaigns`.

Le statut de l’abonnement et les alertes opérationnelles précèdent la section Administration plateforme, visible pour les utilisateurs autorisés. Les alertes affichent une icône, un libellé et un compteur. Le pied présente le profil et les actions directes Aide et contact, Déconnexion et Gérer les cookies selon les conditions existantes. Le contexte d’établissement reste dans la barre supérieure.

Sous 1024 px, le tiroir défile dans une seule zone et offre une fermeture visible ainsi que la fermeture avec Échap ou le fond extérieur. Les contrôles hors écran sont exclus du clavier et le focus revient au déclencheur à la fermeture.

## Composants et comportements établis

Réutiliser les composants existants du workspace, notamment `WorkspaceShell`, `PageHeader`, `SectionCard`, `FormSection`, `MetricCard`, `ResponsiveTable`, `RowActionsMenu`, les badges de statut et les surfaces de dialogue. Les ajustements de finition privilégient un style local au composant concerné ; ils ne reconstruisent pas ces primitives.

- La liste Mes jeux donne un accès direct au QR code depuis chaque ligne.
- Dans le Wizard, les paramètres avancés de l’étape Apparence sont ouverts par défaut.
- Les en-têtes et colonnes de la liste Mes jeux ont été récemment corrigés ; cette correction est conservée.
- Les interfaces récemment optimisées gardent leur compacité lorsqu’elles sont satisfaisantes.

Les tableaux gardent leurs libellés et chiffres lisibles ; sur petit écran, la présentation existante en cartes est conservée. Les boutons, champs et statuts doivent rester utilisables au clavier, avec un focus visible et sans débordement horizontal involontaire.

## Réconciliation des documents

`DESIGN_REFERENCE.md` est la source normative pour les règles graphiques actuelles du SaaS. `UI_HOMOGENIZATION_AUDIT.md` est conservé comme audit daté du 10 juillet 2026. Ses recommandations historiques ne doivent pas être appliquées lorsqu’elles contredisent la présente référence ou une décision validée plus récente.
