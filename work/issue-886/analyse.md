# Issue #886 — compte rendu

## État

- Issue : [#886 — Optimiser le Wizard](https://github.com/Znybnl/growth/issues/886)
- Branche dédiée : codex/issue-886-wizard-ux
- Base locale actualisée : origin/main, commit fd0ef4c.
- Deux changements UX limités aux textes ont été intégrés. Aucun push, PR ou déploiement.
- L'issue #885 a été ajoutée aux dépendances de #886. La worktree qui la concerne n'a pas été modifiée.

## Analyse de l'interface actuelle

Le Wizard conserve les cinq étapes prévues : Le jeu, La promesse, L'apparence, Les lots et Les actions. Sur petit écran, la progression devient un sélecteur compact; sur ordinateur, elle montre les étapes. La page affiche aussi le titre de l'étape active.

L'étape Le jeu est déjà courte et conserve ses deux choix. La description de la roue, « Un moment spectaculaire, idéal sur un comptoir », décrit surtout un contexte d'utilisation; elle explique moins clairement l'expérience proposée. La description du ticket, « Un geste tactile simple et immédiat sur mobile », est déjà concise et concrète.

Dans La promesse, les libellés distinguent le nom marchand du texte destiné au client. L'aide du nom précise où il apparaît, mais pas son utilité pour retrouver le jeu. Le texte public et ses limites restent sous l'issue #844.

L'apparence présente déjà des galeries avec aperçu et sélection explicite. Sur mobile, quatre raccourcis mènent directement aux modèles, aux couleurs et textes, au logo, puis au fond et aux autres réglages. Les paramètres avancés restent ouverts conformément à #714.

L'étape Les lots est couverte par l'issue ouverte #885, qui reprend le périmètre de #806 et modifie le composant partagé campaign-wizard.tsx. Elle reste hors des changements proposés ici.

L'étape Les actions dispose déjà d'une bibliothèque, d'états configuré/à configurer/déjà ajoutée, d'une séquence par visite et de commandes accessibles au clavier. Ces décisions de #564 sont conservées.

La barre de sauvegarde, les actions de publication et les confirmations existantes sont conservées. Les parcours récents #315, #577 et #875 ne sont pas rouverts.

## Benchmark ciblé

- [Canva — utiliser les modèles](https://www.canva.com/help/use-templates/) permet de prévisualiser un modèle avant de le personnaliser. À retenir : garder l'aperçu et l'état sélectionné immédiatement visibles dans la galerie existante.
- [Typeform — kits de marque](https://help.typeform.com/hc/en-us/articles/6903894666004-Use-brand-kits-to-design-your-forms) associe une prévisualisation centrale à des réglages de style et à un basculement ordinateur/mobile. Okado dispose déjà d'un aperçu en direct; le contrôle responsive doit rester visible dans les recettes locales.
- [Shopify — éditeur de thème](https://help.shopify.com/en/manual/online-store/themes/customizing-themes/theme-editor/features-overview) met à jour l'aperçu quand les réglages changent et permet un aperçu mobile. Garder le lien direct entre réglage et aperçu est pertinent; aucune nouvelle sauvegarde automatique n'est proposée pour Okado.
- [Framer — prévisualiser un site](https://www.framer.com/help/articles/how-to-preview-your-site/) recommande de vérifier mise en page, interactions et tailles de viewport avant publication.
- [Webflow — mode aperçu](https://help.webflow.com/hc/en-us/articles/40881969908627-Preview-mode) permet de revoir les interactions dans le rendu avant publication.
- [dPromotion — réglages de l'éditeur de roue](https://en.dpromotion.io/support/user_guide/roulette_editor_setting_en) et [Qualifio — création d'un jeu](https://support.qualifio.com/hc/en-us/articles/13165782266780-How-to-build-a-maze-muncher-in-Qualifio) confirment l'intérêt de modèles visuels, d'un éditeur direct et d'un aperçu. [Drimify — bases de création](https://help.drimify.com/en/article/basics-of-how-to-create-a-game-jzuouc/) enregistre les sessions d'aperçu comme des participations; ce comportement ne convient pas à Okado et ne doit pas être repris.

Le benchmark confirme surtout des pratiques déjà présentes dans Okado. Il ne justifie pas une refonte des composants.

## Captures de référence

Ces captures viennent des fixtures de développement locales, avec les API interceptées et aucun appel externe.

- [Le jeu — mobile 390 × 740](baseline/jeu-mobile-390x740.png)
- [Le jeu — ordinateur 1280 × 720](baseline/jeu-desktop-1280x720.png)
- [La promesse — ordinateur 1280 × 720](baseline/promesse-desktop-1280x720.png)
- [L'apparence — mobile 320 × 568](baseline/apparence-mobile-320x568.png)
- [L'apparence — ordinateur 1280 × 720](baseline/apparence-desktop-1280x720.png)

## Choix retenu après analyse

Limiter le changement à deux textes dans campaign-wizard.tsx :

1. Remplacer la description de la roue par : « Une animation ludique qui attire l'attention et donne envie de participer. » Elle explique mieux la proposition que la référence au comptoir.
2. Remplacer l'aide du nom interne par : « Ce nom vous permet de retrouver votre jeu dans votre espace marchand. » Elle explique l'usage du nom et distingue davantage ce champ du texte vu par les clients.

Garder inchangés le texte du ticket, la promesse publique et ses sous-titres, les réglages d'apparence, les lots, les actions, la navigation et la sauvegarde. L'issue #844 reste ouverte ; la PR #845 qui proposait sa limite et son avertissement a été fermée sans merge. Son statut est documenté ci-dessous. Aucun changement de validation ou de limite n'est inclus.

Les deux textes n'affectent ni les données enregistrées, ni les règles métier, ni les permissions, ni le tracking, ni les appels Supabase, ni le rendu des jeux publics. Aucun nouveau composant ou dépendance n'est nécessaire.

## Vérifications

Commande exécutée depuis la branche dédiée :

    npm run test:e2e -w @okado/web-app -- --project=chromium e2e/wizard-responsive.spec.ts e2e/wizard-mobile-navigation.spec.ts

Résultat avant et après changement : 13 tests passés à chaque exécution. Les fixtures couvrent notamment 320, 390, 412, 768, 1024, 1280, 1366, 1440, 1536 et 1920 px, et les hauteurs 568, 600, 720, 740, 844, 900 et 1080 px. Les interactions testées comprennent la progression, les raccourcis d'apparence, l'aperçu et l'absence de débordement. Le test mobile vérifie également les deux nouveaux textes.

Lint : npm run lint:web passe sans erreur. Il signale quatre avertissements préexistants dans sign-up-form.tsx, account-location-panel.tsx et location-manager.tsx, tous relatifs à window.location.assign.

Build et TypeScript : npm run build:web réussit avec Next.js 16.4.6. Le build a émis deux lignes de télémétrie de rendu pour page.account et page.results marquées success=false, sans faire échouer le build; ces pages ne sont pas dans le périmètre Wizard.

La console de développement a signalé avant et après une image de modèle détectée comme LCP (beauty-rose-satin.webp). Aucun asset n'a été modifié. Aucune mesure de performance chiffrée n'a été faite : le changement n'ajoute aucun calcul, chargement, appel réseau ni dépendance.

Les captures après sont disponibles dans after/ : les mêmes cinq écrans et dimensions que les captures de référence. Elles montrent que le texte de la roue reste sur deux lignes à 390 px et que la navigation et la sélection du modèle n'ont pas changé.

## Évaluation comparative

Évaluation qualitative sur les captures et les parcours locaux, sans étude utilisateur. Les règles métier, performances, fidélité du jeu et non-régression restent des exigences impératives, non des critères compensables par la note.

| Critère | Poids | Avant | Après |
|---|---:|---:|---:|
| Simplicité du parcours | 20 % | 7,3 | 7,5 |
| Ergonomie de personnalisation | 20 % | 7,5 | 7,5 |
| Accompagnement vers la publication | 15 % | 7,2 | 7,2 |
| Qualité et fidélité de l'aperçu | 15 % | 8,0 | 8,0 |
| Expérience mobile | 15 % | 7,3 | 7,3 |
| Qualité esthétique et professionnalisme | 10 % | 7,5 | 7,5 |
| Accessibilité | 5 % | 7,1 | 7,2 |
| **Moyenne pondérée** | **100 %** | **7,4** | **7,5** |

Le léger gain concerne uniquement la compréhension du choix de jeu et de la fonction du nom interne. Il ne constitue pas une preuve de hausse de conversion.

## Périmètre vérifié et limites

Aucune donnée existante, modèle, personnalisation, règle métier, probabilité, stock, permission, événement analytics, sauvegarde, publication, appel Supabase ou isolation de prévisualisation n'a été modifié. Les E2E utilisent le vrai Wizard dans des fixtures synthétiques locales avec les API interceptées; aucune campagne de production, participation réelle, écriture métier, publication ou e-mail n'a été utilisée.

Les étapes Apparence et Actions, la confirmation d'enregistrement, le mécanisme de prévisualisation et l'étape Lots ont été laissés inchangés. Les issues #844 et #885 restent des dépendances séparées. Les captures montrent les composants avec fixtures et ne prouvent pas les parcours authentifiés réels.

## Statut de l'issue #844 et de la PR #845

L'issue [#844](https://github.com/Znybnl/growth/issues/844) est toujours ouverte. La PR [#845](https://github.com/Znybnl/growth/pull/845), qui proposait une limite de 100 caractères et un avertissement au-delà de 50 caractères, a été fermée le 28 novembre 2026 par le propriétaire sans merge (`merged: false`). Son événement de fermeture ne contient aucun motif (`state_reason: null`) et l'historique ne contient pas de commentaire explicatif ; le seul commentaire est l'avis automatique Vercel. Le journal ne permet donc pas d'établir la raison produit de cette fermeture.

Le contrôle GitHub « Quality gate » de ce commit était réussi et les previews Vercel étaient prêtes. Aucun échec CI ou Vercel visible n'explique la fermeture. Le statut réel est donc : évolution proposée dans une PR fermée, non intégrée, issue toujours ouverte. Elle n'est pas réimplémentée dans #886 ; les limites actuelles de la promesse restent inchangées.

## Fichiers modifiés

- apps/web-app/src/components/merchant/campaign-wizard.tsx
- apps/web-app/e2e/wizard-mobile-navigation.spec.ts
- work/issue-886/analyse.md
- Captures avant et après dans work/issue-886/baseline/ et work/issue-886/after/

Commit local de l'intégration : fa41467 (fix(wizard): clarify game copy (#886)). Le compte rendu mis à jour et les captures sont livrés dans le commit documentaire suivant de cette branche. Aucun push, preview Vercel, merge ou déploiement n'a été lancé.
