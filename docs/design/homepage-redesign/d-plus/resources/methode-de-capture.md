# Méthode de capture et limites

## Captures d’interface

Captures réalisées le 3 décembre 2026 dans un worktree local temporaire basé sur le commit de la PR #909. Elles documentent l’interface de démonstration ; elles ne prouvent pas le déploiement d’un environnement de préproduction ni l’usage d’un compte marchand réel.

Routes locales utilisées :

| Ressource | Route de preuve |
|---|---|
| VIS-24 tableau de bord | `/dev/template-rendering-proof?mode=dashboard-responsive-marketing&business=restaurant` |
| VIS-25 éditeur de jeu | `/dev/template-rendering-proof?mode=editor&template=classic&business=restaurant` |
| VIS-26 lots | `/dev/template-rendering-proof?mode=wizard&template=classic&business=beauty&prizes=headspa` · étape « Les lots » |
| VIS-27 affiche | `/dev/template-rendering-proof?mode=poster-download&template=classic&business=restaurant` |
| VIS-28 gains | `/dev/results-proof?scenario=activity&layout=after` |
| VIS-29 contacts | `/dev/results-proof?scenario=activity&layout=after` · même page « Contacts et gains », capture positionnée sur les enregistrements de contact |

Les vues desktop ont été prises entre 1238 et 1600 px de large selon le rapport d’écran de chaque route ; les rendus mobiles utilisent un viewport de 390 px, sauf la vue complète de contacts. Les dimensions réelles des fichiers PNG sont reportées par [le manifeste](asset-manifest.json). Les vues desktop et mobile sont des captures séparées de la vraie interface, pas des maquettes d’application.

Pour VIS-26, le formulaire réel de modification d’un lot a été utilisé afin d’afficher un stock et des conditions fictifs. Les pourcentages montrés sont les valeurs de test de la fixture ; ils ne décrivent pas une configuration de production.

## Cloisonnement et confidentialité

- Fixtures synthétiques uniquement, réservées à la preuve locale ; aucun compte de production ou données d’un marchand/joueur réel n’a été utilisé.
- Les adresses de courriel visibles sont des valeurs fictives sous `.test`.
- La préférence d’analytics a été explicitement réglée sur refus pendant les captures.
- Les appels HTTPS externes ont été bloqués par le navigateur automatisé ; les routes `/api/**` de la preuve ont été remplacées par des réponses locales synthétiques.
- Les captures de la démonstration ne contiennent aucun flux d’e-mail ou de mesure analytique réel.

## E-mail, QR et démonstration

Les images de l’e-mail représentent uniquement l’état simulé « Voir l’e-mail » de la démo : aucun message n’a été envoyé. Les icônes QR de la démo et l’aperçu QR statique du générateur ne sont pas fonctionnels. Le QR des exports d’affiche encode une URL réservée à l’usage de test, se terminant en `.test`.

## Ce que cette recette ne couvre pas

Ces captures n’attestent pas l’acceptation commerciale du lot, une disponibilité de préproduction, une validation de sécurité de l’application, une délivrabilité d’e-mail, un gain/résultat réel, un consentement de personnes photographiées ou une performance commerciale. La banque photographique est générée et illustrative ; elle n’emploie pas de modèle, commerce ou client réel identifié.
