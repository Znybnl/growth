# Démonstration — états à préserver pour la future intégration

Ce document cadre la cohérence visuelle et éditoriale des trois captures de démonstration demandées par la SFD. Les planches comparatives DA-00 V2 affichent uniquement un état de Hero cohérent avec le restaurant ; elles ne reproduisent pas l’interaction du composant.

| État | Secteur et mécanique | Ressource / lot | Règle de cohérence |
|---|---|---|---|
| Avant participation · roue | Restaurants & cafés · roue de la fortune | game-restaurant.webp, jeu Le Bistro | Secteur sélectionné, libellé et roue portent le même contexte. |
| Avant participation · grattage | Boutiques & commerces · ticket à gratter | demo-retail.webp ou modèle Confetti du lot fonctionnel PR #909 | La sélection Boutique ne doit jamais montrer la capture Beauté ou la roue Le Bistro. |
| Confirmation du gain | Restaurants & cafés · roue de la fortune | Confirmation locale existante · « 1 dessert » fictif | Secteur, jeu, récompense et libellé de confirmation restent identiques. CTA contextuel après le gain conservé. |

Pour les six parcours (trois secteurs × deux mécaniques), le composant doit continuer à lier sélection, lots, segment gagnant, gain annoncé, confirmation et e-mail simulé. Le parcours de démonstration va jusqu’à l’e-mail de gain puis au CTA d’inscription ; redémarrage, changement de secteur, changement de mécanique et alternative accessible au grattage restent à couvrir par les tests E2E fonctionnels déjà prévus dans la PR #909.

Ces compositions DA-00 n’ajoutent aucun jeu, gain, CTA, comportement, champ ou collecte. La confirmation utilisée a été capturée dans la démonstration locale, sans coordonnées entrées ni e-mail envoyé. Le QR de la photographie d’affiche est illustratif et n’est pas présenté comme fonctionnel.
