# Revue UX/UI du tableau de bord marchand — Issue #871

Date de revue : 29 novembre 2026. Toutes les captures sont des rendus de l’application avec des fixtures locales fictives, signalées dans l’interface. Elles ne proviennent pas d’un compte marchand réel.

## État initial et résultat

La page initiale présentait les indicateurs, le graphique, les campagnes, les contacts et les stocks, mais ne mettait pas l’action utile au premier plan. Le premier écran ne distinguait pas un compte sans jeu d’un compte prêt à diffuser. Un graphique sans activité dessinait une ligne de zéros.

La comparaison principale utilise la même fixture avant/après : 3 campagnes actives, 55 participations, 12 lots consommés et un taux de consommation de 63 %. Le titre et la hiérarchie évoluent; les indicateurs ne changent pas.

| Avant | Après |
| --- | --- |
| ![Accueil avant, ordinateur, fixture locale](before-desktop-1440x1000.png) | ![Accueil après, ordinateur, même fixture locale](after-current-desktop-1440x1000.png) |
| ![Accueil avant, mobile, capture recadrée à 390 × 844](before-mobile-390x844.png) | ![Accueil après, mobile, même fixture locale](after-current-mobile-390x844.png) |

La capture mobile initiale était une capture pleine page de 390 × 2366; l’image montrée ici en est la fenêtre supérieure de 390 × 844. Le fichier avant sur ordinateur est la capture originale de 1440 × 1000.

## Règles d’affichage livrées

- **Aucun jeu** : carte « Créez votre premier jeu » et accès direct au Wizard existant. Les indicateurs et les autres sections restent accessibles.
- **Jeu publié, zéro participation** : carte de diffusion avec le QR existant et l’affiche existante lorsque le tableau de bord porte sur un seul établissement et qu’un seul jeu est actif. Avec plusieurs jeux actifs, lien vers les campagnes. La fixture comporte des scans et zéro participation : ce cas reste un conseil de diffusion, sans diagnostic d’échec.
- **Première participation** : lorsque le compte individuel affiche exactement une participation cumulée, carte « Votre première participation est enregistrée » et lien vers Résultats (`/data`). Elle disparaît au-delà de 1; aucun seuil de progression n’est inventé.
- **Usage régulier** : pas de carte d’onboarding; les indicateurs, l’activité et les sections de pilotage dominent.
- **Vue agrégée multisite** : pas d’action QR ou affiche liée à une campagne d’un autre établissement. Les CTA personnalisés sont réservés au contexte d’un site unique.
- **Campagne inactive** : état générique « Campagne inactive ». Le contrat actuel ne permet pas de préciser pause, arrêt ou brouillon.
- **Graphique sans activité sur la période choisie** : message accessible, sans série ni légende trompeuse.
- **Essai proche de sa fin** : seule l’information déjà présente dans la navigation est montrée. Aucun nouveau bandeau commercial ne la duplique; l’abonnement actif garde son libellé existant.

### Limites métier remontées

Le modèle de campagne renvoyé au tableau de bord ne contient que `isActive` et ne fournit pas de statut brouillon distinct. Je n’ai donc pas ajouté la carte « Reprendre mon jeu » et n’ai pas renommé une campagne inactive en brouillon. Une évolution future demanderait un statut fiable fourni par le contrat métier et une route de reprise vérifiée.

Les participations ne prouvent pas qu’un client externe a joué. Aucun texte ne fait cette affirmation. Le téléchargement du QR n’est pas traité comme preuve de diffusion. La distinction des scans sans participation n’ajoute pas de valeur assez sûre ici; le cas est groupé avec le conseil de diffusion.

Les conseils sectoriels sont omis : aucun nouveau calcul ni appel n’est ajouté pour personnaliser les conseils à partir d’informations dont la fiabilité n’est pas confirmée. Aucun événement PostHog, mécanisme de progression, changement de consentement ou automatisation Brevo n’est ajouté.

### Finalisation de la PR #872

- Le graphique monte son `ResizeObserver` seulement lorsque le graphique est rendu et le démonte lorsqu’une période redevient vide. Le changement de période vide → active → vide → active est couvert, ainsi que les redimensionnements ordinateur/mobile.
- Pour un compte sans `workspaceId`, l’accompagnement à la diffusion est masqué quand `getMerchantBillingSummary` indique un accès commercial verrouillé. Cette décision réutilise les données déjà chargées et le helper d’accès existant.
- Pour un compte rattaché à un workspace, le dashboard ne reçoit pas l’état de facturation effectif du workspace. Le parcours public le résout séparément dans `merchant_workspaces`. Sans lecture supplémentaire, le dashboard ne peut donc pas déterminer sûrement l’accès dans ce cas ; l’accompagnement reste inchangé pour une vue d’établissement et cette limite est conservée. La vue agrégée multisite continue de masquer les actions spécifiques à un établissement.
- Quand l’accompagnement à la diffusion apparaît, « Créer un jeu » conserve son lien mais devient secondaire ; « Afficher mon QR code » reste l’action principale. Les autres états gardent leur hiérarchie actuelle.

## Fonctions préservées

Les définitions et calculs de participation, consommation, gains et taux ne changent pas. La recherche, la liste des campagnes, les contacts récents différés, les lots à remettre, les stocks, les alertes opérationnelles, la sélection d’établissement, les permissions, les liens QR/affiche et le Wizard existants restent en place. Les règles de données multisite ne changent pas.

## Évaluation visuelle comparative

Notes qualitatives réévaluées à partir des captures avant/après selon le barème demandé. Les notes avant reconstituées ne sont pas les notes détaillées de l’audit initial; son score global communiqué était 6,1/10. Le score après est pondéré par les poids fournis et n’est pas présenté comme une mesure utilisateur.

| Critère | Poids | Avant → après | Justification après |
| --- | ---: | ---: | --- |
| Esthétique et professionnalisme | 15 % | 6,5 → 8 | Cartes KPI mieux délimitées et hiérarchie plus soignée; coquille Okado conservée. |
| Hiérarchie visuelle | 15 % | 5,5 → 8,5 | La prochaine action apparaît avant les indicateurs uniquement quand elle est pertinente. |
| Simplicité d’utilisation | 15 % | 6 → 8 | Accès direct aux parcours existants, sans étape supplémentaire. |
| Accompagnement à l’activation | 20 % | 4,5 → 8 | Création, diffusion et première participation ont un contexte et un lien utiles. |
| Lisibilité des données | 10 % | 7 → 8,5 | Indicateurs conservés; le graphique vide explique l’absence d’activité sans tracer de faux zéros. |
| Cohérence avec Okado | 10 % | 8 → 9 | Vocabulaire « jeu », CTA et fonctionnalités réutilisés; pas de nouveau système métier. |
| Expérience mobile | 10 % | 5,5 → 8 | Cartes d’action empilées, KPI compacts et contrôles visibles sans débordement aux largeurs vérifiées. |
| Accessibilité | 5 % | 6,5 → 7,5 | État vide annoncé, icônes décoratives masquées et QR activable au clavier; audit automatique des contrastes non réalisé. |

Score pondéré indicatif : **5,98/10 avant** et **8,2/10 après**. L’interface progresse nettement, mais la cible qualitative de 9/10 n’est pas revendiquée.

## Captures de l’application

Toutes les captures après sont des vues de l’application Next.js réelle sur la route de preuve disponible uniquement en développement, avec données locales synthétiques.

| État | Ordinateur 1440 × 1000 | Mobile 390 × 844 |
| --- | --- | --- |
| Aucun jeu | [Capture](no-games-desktop-1440x1000.png) | [Capture](no-games-mobile-390x844.png) |
| Campagne inactive | [Capture](inactive-desktop-1440x1000.png) | [Capture](inactive-mobile-390x844.png) |
| Publié, aucune participation (91 scans dans la fixture) | [Capture](published-empty-desktop-1440x1000.png) | [Capture](published-empty-mobile-390x844.png) |
| Priorité visuelle à la diffusion, 1280 × 720 | [Capture](diffusion-prioritaire-1280x720.png) | — |
| Accès commercial expiré (sans workspace) : pas d’invitation à diffuser | [Capture](expired-access-desktop-1440x1000.png) | [Capture](expired-access-mobile-390x844.png) |
| Première participation | [Capture](first-participation-desktop-1440x1000.png) | [Capture](first-participation-mobile-390x844.png) |
| Usage régulier et abonnement actif | [Capture](regular-desktop-1440x1000.png) | [Capture](regular-mobile-390x844.png) |
| Essai : 3 jours restants | [Capture](trial-near-end-desktop-1440x1000.png) | [Capture](trial-near-end-mobile-390x844.png) |
| Vue multisite agrégée | [Capture](multi-site-desktop-1440x1000.png) | [Capture](multi-site-mobile-390x844.png) |
| Contacts récents conservés | [Capture](contacts-desktop.png) | [Capture](contacts-mobile.png) |
| Retraits et stocks conservés | [Capture](stock-desktop.png) | [Capture](stock-mobile.png) |

Un brouillon n’apparaît pas en capture, car le modèle actuel ne permet pas de le créer comme état de dashboard distinct de l’inactivité.

## Performances

La page conserve les appels existants à `getMerchantDashboard` ou `getMerchantWorkspaceDashboard`. La lecture des contacts récents reste lancée sans bloquer le chargement du dashboard et continue d’utiliser le même filtre de recherche. Aucune lecture Supabase, requête API, dépendance, configuration de jeu complète ou instrumentation supplémentaire n’a été ajoutée.

Le contrôle structurel avant/après est donc : **même chemin de données, aucune lecture ajoutée**. Les tests de performance de page et de métriques passent. Je ne publie pas de médiane de temps de réponse avant/après : les captures locales utilisent des fixtures et ne reproduisent pas un compte authentifié relié à une base identique. Une mesure chronométrée fiable nécessiterait les mêmes données et le même environnement sur les deux versions; aucune préproduction ni modification de production n’est utilisée dans ce chantier.

## Vérifications

- `npm run lint:web` : passe, quatre avertissements préexistants dans `sign-up-form.tsx`, `account-location-panel.tsx` et `location-manager.tsx`.
- `npx tsc --noEmit -p apps/web-app/tsconfig.json` : passe.
- `npm exec -- playwright test e2e/dashboard-activation.spec.ts e2e/dashboard-responsive.spec.ts` : 7 tests réussis, dont les transitions vide → active → vide → active du graphique, les changements de largeur, l’accès expiré, la hiérarchie des actions et les états responsive à 320, 390, 768, 1280 et 1440 px.
- `npm run test:metrics -w @okado/web-app` : 21 tests réussis.
- `npm run test:page-performance -w @okado/web-app` : 17 tests réussis.
- `npm run test:dependency-audit -w @okado/web-app` : 10 tests réussis.
- `npm run verify:source` : passe.
- `npm run build:web` : passe sur Next.js 16.4.6.
- `git -c core.whitespace=cr-at-eol diff --check` : passe (fin de ligne CRLF du dépôt Windows).

## Fichiers applicatifs touchés

- `apps/web-app/src/app/(merchant)/page.tsx`
- `apps/web-app/src/app/dev/dashboard-activation-proof/page.tsx`
- `apps/web-app/src/components/merchant/merchant-dashboard-content.tsx`
- `apps/web-app/src/components/merchant/merchant-dashboard-content.module.css`
- `apps/web-app/src/components/merchant/dashboard-qr-action.tsx`
- `apps/web-app/src/components/merchant/dashboard-activity-chart.tsx`
- `apps/web-app/src/components/merchant/dashboard-recent-campaigns.tsx`
- `apps/web-app/e2e/dashboard-activation.spec.ts`
- `apps/web-app/e2e/dashboard-responsive.spec.ts`

Aucune migration, dépendance ou modification du modèle de données n’est incluse.
