# Livraison groupée des corrections Fidélité

Le prochain déploiement de `growth` est réservé à C pour l’activation des Contacts historiques sur Boutique Démo. Attendre la confirmation de la livraison avant de publier le candidat Fidélité ou de lancer une prévisualisation.

## Retours visuels, expéditeurs et consentement

- Regrouper [#1171](https://github.com/Znybnl/growth/pull/1171), [#1175](https://github.com/Znybnl/growth/pull/1175) et [#1177](https://github.com/Znybnl/growth/pull/1177) sur le dernier `main`, après la livraison de C. Le candidat local combine déjà les trois. La page cliente conserve le retour visuel du renvoi de code et le choix facultatif. Le service d’identité partage le choix d’expéditeur entre la demande et le renvoi.
- Publier un candidat consolidé, puis vérifier le Quality Gate et les deux statuts Vercel sur son SHA. Réutiliser les mêmes résultats pour la revue des trois lots. Après autorisation, fusionner le candidat unique puis vérifier le déploiement de `growth` à Dublin.
- Livrer `OKADO_LOYALTY_MARKETING_CONSENT_ENABLED` et `OKADO_TRANSACTIONAL_SENDER_ENABLED` désactivés tant que leur activation n’est pas autorisée. Avec le flag Consentement désactivé, le parcours d’identification utilise les RPC OTP existantes. L’installation de la migration de [#1177](./fidelite-consentement-marketing.md) demande une autorisation distincte, puis ses précontrôles et postcontrôles avant activation. En cas d’arrêt, désactiver le flag avant tout retour applicatif et conserver les preuves déjà inscrites.
- Tester la réception et la réponse lors de la recette e-mail autorisée. La réception réelle et la délivrabilité sont distinctes des tests du contenu et des en-têtes avec un transport simulé.

## Accueil R10

- Conserver [#1176](https://github.com/Znybnl/growth/pull/1176) séparée du premier candidat. Consolider le lecteur de B [#1172](https://github.com/Znybnl/growth/pull/1172) et le certificat de C [#1180](https://github.com/Znybnl/growth/pull/1180) sur leurs révisions finales. Inclure chaque migration additive une seule fois.
- Vérifier les profils de compte, les droits et le changement de site, les panneaux indépendants, les jours inconnus et les zéros certifiés. Toute absence de preuve doit rester visible sans chiffre supposé.
- Garder `OKADO_MERCHANT_HOME_R10_ENABLED` et `OKADO_CONTACTS_HOME_LIVE_REFRESH_ENABLED` désactivés jusqu’à validation de l’accueil et qualification de la cadence, respectivement.
