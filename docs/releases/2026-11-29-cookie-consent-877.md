# Issue #877 — Finalisation locale de la variante C

**Date du rapport :** 30 novembre 2026
**Branche :** codex/issue-877-cookie-consent
**Base vérifiée :** 4b1a44b64d639f5e22377775fde6c5736bf00083 (origin/main, issue #889), rebase local terminé sans conflit.

## Résultat produit

La variante C est intégrée dans les composants de consentement du site vitrine et du SaaS. Le panneau blanc, l’icône, les arrondis et les espacements sont conservés. Les composants de connexion et d’inscription ne sont pas modifiés.

Le premier niveau affiche :

> **Des cookies pour améliorer Okado**
> Votre accès reste inchangé. Avec votre accord, les cookies de mesure nous aident à améliorer Okado et peuvent être associés à votre compte marchand. Vous pouvez changer d’avis à tout moment.

Les détails identifient Okado comme responsable, nomment les fournisseurs concernés, décrivent les finalités, les données utilisées, la durée et les domaines de conservation, le retrait du choix et l’exclusion des pages de jeu. La mesure sans cookie y est décrite sans la présenter comme automatiquement dispensée de consentement.

L’identifiant de projet PostHog et le statut de configuration distante ne sont pas exposés dans le bandeau. Ces éléments restent dans cette documentation technique. Aucun réglage distant PostHog n’a été modifié et aucun état de production n’a été consulté.

## Boutons et disposition

- **Accepter les cookies** : fond #611F69, texte blanc, bordure violette.
- **Continuer sans accepter** : fond blanc, texte violet, bordure violette de 1 px.
- Dimensions égales, hauteur 44 px, taille 14 px, graisse 600 et rayon 4 px. Les libellés restent sur une ligne.
- Disposition horizontale à partir de 414 px ; disposition verticale à 390 px et en dessous.
- Les deux choix restent disponibles directement en un clic.
- « Fermer sans enregistrer mon choix » ferme le panneau sans enregistrer de choix ; les mesures soumises au consentement restent désactivées en l’absence d’accord préalable.

À 390 × 844 px, le bandeau mesure **326 px de haut**, mesure Playwright relevée sur /connexion. Le panneau fixe recouvre encore une partie basse des formulaires tant qu’il est affiché ; son bouton de fermeture rend les champs sous-jacents accessibles sans créer de préférence.

## Captures finales

Les six captures SaaS ci-dessous ont été produites après rebase sur origin/main, avec le formulaire compact de l’issue #878. Les appels PostHog et Vercel sont interceptés par les tests ; elles ne constituent pas une preuve de comportement en production.

### SaaS — connexion et inscription

- [Connexion — 390 × 844](assets/issue-877/final/web-app/connexion-390x844-avec-bandeau.png)
- [Connexion — 414 × 844](assets/issue-877/final/web-app/connexion-414x844-avec-bandeau.png)
- [Connexion — 1280 × 720](assets/issue-877/final/web-app/connexion-1280x720-avec-bandeau.png)
- [Inscription — 390 × 844](assets/issue-877/final/web-app/inscription-390x844-avec-bandeau.png)
- [Inscription — 414 × 844](assets/issue-877/final/web-app/inscription-414x844-avec-bandeau.png)
- [Inscription — 1280 × 720](assets/issue-877/final/web-app/inscription-1280x720-avec-bandeau.png)

### Site vitrine

- [Bandeau — 390 × 844](assets/issue-877/final/landing-page/banner-390x844.png)
- [Bandeau — 1280 × 720](assets/issue-877/final/landing-page/banner-1280x720.png)

La capture détaillée du bandeau vitrine conservée dans final/landing-page/details-390x844.png précède le dernier ajustement de formulation. Elle n’est pas référencée comme capture finale. Les captures du dossier after/ sont des références historiques ; utiliser final/ pour vérifier la présentation des boutons.

## Consentement, mesure et règles métier

Les comportements d’acceptation, de refus, d’absence de choix, de retrait, la durée de conservation des préférences (180 jours), leur partage entre domaines, les événements, l’identité, l’attribution, Vercel Analytics, le replay bêta et les cookies techniques sont préservés. Les assertions de consentement et de suivi n’ont pas été supprimées ni affaiblies.

La fermeture du bandeau sans choix a été contrôlée sur les six tailles de capture : aucun cookie de préférence ou ph_* n’est créé et aucun appel de mesure soumis au consentement n’est observé dans la fixture.

### Analyse de game-cookie-free

Comparaison initiale dans des conditions Playwright identiques : origin/main passait **8/8** et le commit initial #877 **7/8**. L’instrumentation de diagnostic, ensuite retirée, a établi que :

- Le cookie ph_* existe déjà après acceptation sur la page marchande, avant le clic de navigation.
- Le préchargement Next.js de la destination le transmet dans l’en-tête Cookie pendant que le navigateur est encore sur la page marchande.
- Le jeu ne crée ni ne renouvelle ce cookie. Sur le commit initial #877, sa valeur et son expiration restaient inchangées après l’arrivée sur le jeu ; la version main supprimait le stockage d’identité PostHog à l’entrée dans cette route.
- Dans la fixture locale, aucune requête PostHog ou Vercel n’a été observée sur le jeu. Toutefois, le composant Vercel Analytics était monté et son beforeSend exécuté dans le commit initial #877.
- La régression provenait de la suppression, dans #877, de la synchronisation au changement de route et de la garde excluant Vercel Analytics des routes de jeu.

La synchronisation, la garde Vercel Analytics et le gestionnaire OPEN_COOKIE_PREFERENCES utilisé par l’espace marchand ont été restaurés depuis main. Après rebase sur origin/main à jour, le test inchangé game-cookie-free.spec.ts passe **8/8**. Ce résultat provient du navigateur de test local ; aucun test de production n’a été effectué.

Les règles des issues #800 et #801 sont préservées : pas de bandeau ni de mesure cookie sur jeu ou aperçu ; préférence marchande conservée ; cookies techniques de scan et de limite de participation maintenus.

### Replay bêta et onboarding

Les tests ont utilisé phc_consent_fixture, une clé fictive locale et des routes interceptées. Aucune mesure réelle n’a été envoyée à PostHog.

- Premier lancement E2E bêta sans variables de fixture : **0/14**, car le replay et le bandeau ne s’initialisaient pas sans clé locale.
- Relance avec les variables locales utilisées par le workflow de test : E2E bêta **14/14** ; test unitaire bêta **8/8**.
- Les trois tests historiques d’onboarding et de tracking passent **3/3** sur la branche #877 rebasée.
- Les mêmes trois tests passent **3/3** sur le worktree final #880 (c199d62). Le composant de consentement et quatre seuls libellés E2E ont été superposés temporairement ; les deux fichiers suivis ont ensuite été restaurés à leurs hashes d’origine. L’archive utilisateur préexistante du worktree #880 est restée intacte.

### Mesure sans cookies

Le code des deux applications configure une mesure sans cookie, sans stockage navigateur persistant et sans profil marchand, avec exclusion des pages de jeu. La documentation technique indique que l’activation distante dans le projet PostHog 212872/EU n’a pas été vérifiée. Ce réglage n’a pas été modifié. Les tests locaux ne démontrent ni son activation en production, ni son fonctionnement réel en production, ni une exemption de consentement.

## Résultats des contrôles locaux

| Contrôle | Résultat |
| --- | --- |
| e2e/game-cookie-free.spec.ts après rebase | **8/8** |
| e2e/beta-replay.spec.ts, avec fixtures locales | **14/14** |
| test:beta-replay | **8/8** |
| Bandeau et formulaires, 390/414/1280 px, connexion et inscription | **6/6** |
| Inscription compacte #878 — contrôle du consentement | **1/1** |
| Tests historiques onboarding/tracking sur #877 | **3/3** |
| Tests historiques onboarding/tracking sur le worktree #880 | **3/3** |
| test:analytics-consent | **14/14** |
| test:analytics-routes | **2/2** |
| verify:source | réussi, 7 fichiers contrôlés |
| npm run lint | 0 erreur, 4 avertissements préexistants hors changement |

Les sélecteurs E2E qui ne correspondaient plus aux libellés et champs du formulaire compact #878 ont été actualisés. Le contrôle du refus sans choix, l’absence de traceurs, les actions des formulaires et les assertions d’événements n’ont pas été supprimés. Aucun fichier source de connexion ou d’inscription n’a été modifié.

Les E2E landing précédemment exécutés en local avaient donné 33 réussites et 3 ignorés ; ils n’ont pas été relancés localement après rebase, par manque d’espace disque. Aucun build local n’a été relancé après rebase. Les contrôles de compilation et E2E post-rebase ci-dessous ont été confiés aux pipelines distants, sans nettoyage local.

## Vérifications distantes — GitHub et Vercel

La branche a été rebasée sans conflit sur `origin/main` au commit `22e2e0eb8ef3ea3d1d80221ace8235499b5c1a5fa` (#892). La PR brouillon [#893](https://github.com/Znybnl/growth/pull/893) est liée à l’issue #877. Le run GitHub Actions **Quality gate #1317** (`46406492814`) a été exécuté sur le commit applicatif `13f155ae8eac61292c6c21ace8235499b5c1a5fa`.

| Contrôle distant | Résultat |
| --- | --- |
| Vérification source, lint SaaS, tests consentement, replay bêta, couverture analytics, onboarding/tracking et build SaaS | **Réussi** |
| Lint et build vitrine | **Réussis** |
| E2E vitrine (chargement différé, démo et consentement) | **Échec** : une assertion de contenu dans `tests/analytics-consent-scenarios.ts:83` attend encore le texte interne « n’a pas été vérifiée », retiré du bandeau et conservé dans cette documentation technique comme demandé. Ce n’est pas un échec d’assertion sur le comportement du consentement. |
| Notice opérationnelle, desktop/mobile | **Ignorée** après l’échec E2E précédent. |
| Identité PostHog et consentement, tests SDK interceptés | **Échec** sur la même assertion de texte obsolète à `tests/analytics-consent-scenarios.ts:83`. |
| Contrôles visuels `@visual-1280` | **140 réussis, 1 ignoré, 2 échoués** : sur `/connexion` et `/inscription` à 414 × 844, le contrôle `cookie-consent-form-access.spec.ts:66` mesure un retour sur deux lignes d’un libellé de bouton alors qu’il en attend une. Cela diffère du contrôle local 6/6. Aucune modification graphique n’a été faite à la suite de ce résultat. |
| Statut Vercel — SaaS | **READY**, [preview growth](https://growth-d1fjgnuwe-pierrehbrunelle-8100s-projects.vercel.app/) |
| Statut Vercel — vitrine | **READY**, [preview okado-index](https://okado-index-fm8ga5rrx-pierrehbrunelle-8100s-projects.vercel.app/) |

Les deux previews sont des environnements de prévisualisation associés au commit de la PR ; aucun déploiement de production ou promotion n’a été lancé. Les échecs de contenu et de retour à la ligne restent visibles dans les checks de la PR. Les assertions n’ont pas été neutralisées ni modifiées.

## Réserve juridique

Le bouton d’acceptation violet rempli et le bouton de refus blanc contouré respectent la direction validée, mais leur différence de remplissage peut donner davantage de poids visuel à l’acceptation. La CNIL rappelle que refuser doit être aussi facile qu’accepter et recommande d’éviter les interfaces qui mettent visuellement un choix plus en valeur. Sa recommandation consolidée conseille des boutons de même taille, de lisibilité comparable et mis en évidence de manière identique.

Cette présentation n’est pas juridiquement validée. Une validation appropriée par les responsables juridique/confidentialité est nécessaire avant toute mise en production. Deux boutons de même apparence constituent l’option à plus faible risque ; elle n’est pas appliquée ici, conformément à la direction graphique validée.

Sources : [FAQ CNIL — modalités de refus et différences de design](https://www.cnil.fr/fr/cookies-et-autres-traceurs/regles/cookies/FAQ) · [Recommandation CNIL consolidée, janvier 2026](https://www.cnil.fr/sites/default/files/2026-01/recommandation_cookies_consolidee.pdf).

## Livraison

Aucune dépendance, migration, infrastructure, règle métier ou configuration distante n’a été ajoutée ou modifiée. La branche `codex/issue-877-cookie-consent` est poussée et la PR brouillon #893 est ouverte pour validation. Aucun merge, promotion ou déploiement en production n’a été effectué. Le pipeline distant a exécuté les builds post-rebase ; les builds locaux n’ont pas été relancés en raison de l’espace disque disponible.
