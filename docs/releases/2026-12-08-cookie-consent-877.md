# Recette — bandeau de consentement (#877)

**Date :** 8 décembre 2026
**Variante retenue :** A, validée par le propriétaire.

## Résultat

Le site public et l’application utilisent le même bandeau large au bas de
l’écran. Les actions « Continuer sans accepter » et « Accepter les cookies »
sont visibles dès le premier niveau : horizontales sur ordinateur, empilées sur
téléphone. Le choix reste modifiable depuis « Gérer les cookies ».

Les détails de mesure et le lien Confidentialité restent accessibles sans
consentement. Le flux cookieless documenté reste indépendant du choix ; les
mesures PostHog avec cookies et Vercel Analytics restent soumises à l’accord.
Les préférences enregistrées, leur durée, le retrait, les identifiants et les
événements autorisés restent inchangés. Les parcours restent disponibles après
un refus. Aucun flux PostHog côté navigateur ni Vercel Analytics n’est monté sur
les pages publiques de jeu et leurs aperçus. Le garde-fou bloque aussi les
événements PostHog différés dont l’URL source pointe encore vers un jeu après
une navigation.

## Vérifications

- `npm run lint` : réussi, sans erreur ; quatre avertissements préexistants dans
  des composants d’inscription et de gestion d’établissement, hors périmètre.
- `npm run build:web` et `npm run build:landing` : réussis ; TypeScript inclus
  dans chaque build.
- `npm run test:analytics-consent --workspace @okado/web-app` : 14/14 tests
  réussis, y compris le chargement du SDK interrompu par une navigation vers un
  jeu, la suppression des cookies de mesure et le rejet d’un événement différé.
- Playwright `analytics-consent.spec.ts` : vitrine 4/4, SaaS 3/3. Les tests
  utilisent une clé fictive locale et interceptent les appels analytics.
- Playwright vitrine : conversion 7/7, performance mobile 2/2, contrôle visuel
  1/1.
- Playwright SaaS : identité, couverture analytics, relecture, accès au menu et
  onboarding vérifiés. Les 39 tests initiaux réussis et les deux cas
  d’onboarding repris après ajout du choix explicite de refus ont réussi (2/2).
- Tailles vérifiées : 1280×720, 1280×600, 390×844, 390×720, 320×740 et
  320×720. Les contrôles responsive confirment l’absence de débordement, les
  deux boutons visibles et les couleurs prévues.
- Les appels analytics et API utilisés par les tests sont interceptés ; aucun
  événement réel ni compte n’a été créé.

## Captures avant/après

Captures du bandeau seul, issues du navigateur local avec des données de test.

### Site public — ordinateur

| Avant | Après |
|---|---|
| ![Avant — site public sur ordinateur](./assets/issue-877/before-landing-desktop.png) | ![Après — site public sur ordinateur](./assets/issue-877/after-landing-desktop.png) |

### Site public — téléphone, 390 px

| Avant | Après |
|---|---|
| ![Avant — site public sur téléphone](./assets/issue-877/before-landing-mobile-390.png) | ![Après — site public sur téléphone](./assets/issue-877/after-landing-mobile-390.png) |

### SaaS — ordinateur

| Avant | Après |
|---|---|
| ![Avant — SaaS sur ordinateur](./assets/issue-877/before-web-app-desktop.png) | ![Après — SaaS sur ordinateur](./assets/issue-877/after-web-app-desktop.png) |

### SaaS — téléphone, 390 px

| Avant | Après |
|---|---|
| ![Avant — SaaS sur téléphone](./assets/issue-877/before-web-app-mobile-390.png) | ![Après — SaaS sur téléphone](./assets/issue-877/after-web-app-mobile-390.png) |

## Limite de livraison

Cette recette est locale. La PR #893 n’a pas été mise à jour : son issue
interdit le push déclenchant une preview sans autorisation explicite. Aucun
merge ni déploiement n’a été effectué.
