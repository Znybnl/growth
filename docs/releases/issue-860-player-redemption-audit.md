# Audit du parcours joueur et de la remise des gains — Issue #860

**Date :** 28 novembre 2026  
**Version examinée :** `origin/main` au commit `78e6264` (Next.js 16.4.6)<br>
**Branche de correction :** `codex/player-redemption-audit-860`  
**Environnements utilisés :** worktree local uniquement. Supabase désactivé pour les E2E; aucune donnée de production, participation, stock, retrait, notification ou e-mail réel n’a été utilisé.

## Synthèse

L’issue #860 a été créée pour réunir l’audit et les corrections ciblées. Le niveau P0 correspond à la priorité demandée pour le chantier : **aucun défaut P0 n’a été reproduit dans les scénarios locaux exécutés**. Les corrections préparées dans cette branche réduisent les données rendues au public, les champs envoyés à PostHog et les nouveaux journaux support; elles ajoutent une alternative clavier au grattage et clarifient le retrait exceptionnel. La lecture publique reste sans limiteur applicatif dédié conformément à la décision de l’issue #864. Pour un code valide, la page rend côté serveur uniquement la projection allowlistée et évite un GET initial du navigateur; l’E2E synthétique vérifie aussi l’absence de coordonnées joueur dans le HTML. Le GET reste un repli quand le serveur ne fournit pas de contexte; React Strict Mode peut le rejouer deux fois en mode `next dev`, sans mesure équivalente de production.

Les contrôles locaux confirment la compilation, les tests ciblés de parcours/SQL et les E2E publics disponibles. Une fixture Playwright rend le vrai composant du jeu avec des réponses API contrôlées : elle vérifie la révélation clavier en immersif à 320 et 390 px et en classique desktop. L’audit reste partiel pour les parcours gagnants et retraits réels, les appareils physiques, les mesures de performance et les e-mails. Aucun score de conformité ne peut donc être affirmé. À titre d’orientation seulement, l’état initial est estimé à **7/10 pour le parcours joueur** et **7/10 pour le retrait**, avec un niveau de confiance faible faute de recette complète.

**Risque résiduel à signaler :** le code historique conserve 32 bits d’entropie et la consultation du gain est publique à partir de ce code. Aucune tentative d’énumération, donnée de production ni configuration WAF personnalisée n’a été examinée. Le propriétaire a choisi de préserver le parcours et de ne pas ajouter le limiteur proposé faute de mesure probante. Les corrections de cette PR réduisent les données exposées et les nouvelles écritures; elles ne changent pas le code ni ne nettoient l’historique.

### Points forts constatés

- Le résultat est préparé côté serveur et la prévisualisation reste isolée du jeu réel.
- Les RPC de retrait sont transactionnelles, contrôlent le périmètre marchand et distinguent le retrait standard du retrait forcé.
- Le retrait forcé exige le PIN et un motif; son journal métier conserve les éléments minimum approuvés, dont le code et le motif.
- Les tests SQL locaux couvrent la réutilisation idempotente, le refus d’une réutilisation incompatible, les règles de validité et d’achat obligatoire, et le refus d’accès `anon`/`authenticated` aux RPC protégées.

### Parcours réels documentés

```mermaid
flowchart LR
  QR[QR de diffusion] --> PAGE[Page publique du jeu]
  PAGE --> GATE{Action ou coordonnées préalables requises ?}
  GATE -->|oui| ACTION[Action / formulaire configuré]
  GATE -->|non| PREP[Préparation de session côté serveur]
  ACTION --> PREP
  PREP --> RESULT[Résultat de session]
  RESULT -->|perte| LOST[État perdant]
  RESULT -->|gain| WIN[Affichage du gain]
  WIN --> CONTACT{Coordonnées nécessaires ?}
  CONTACT -->|oui| FINAL[Finalisation et e-mail selon le parcours]
  CONTACT -->|non| CODE[Code et QR de retrait]
  FINAL --> CODE

  CODE --> PLAYER[Présentation au commerce]
  PLAYER --> CASHIER[Recherche dans /caisse]
  CASHIER --> CHECK[Gain, conditions, période et statut]
  CHECK --> PIN[PIN marchand]
  CHECK -->|retrait forcé| REASON[Motif + PIN]
  PIN --> RPC[RPC transactionnelle]
  REASON --> RPC
  RPC --> AUDIT[Confirmation et journal métier]
```

Le schéma résume les branches présentes; il ne constitue pas une preuve de recette de chaque variante.

## Registre des anomalies

| ID | Gravité / statut | Écran ou système | Preuve et impact | Suite |
|---|---|---|---|---|
| A-01 | **P1 — corrigé sur la branche** | `/redeem/[code]`, `GET /api/public/redeem/[code]`, QR de gain | L’ancien contrat public contenait le prénom, l’e-mail complet côté serveur, l’e-mail masqué, des identifiants internes et une copie du code. Le chemin du code reste nécessaire au QR historique et peut apparaître dans les journaux HTTP; aucun journal de production n’a été consulté. | Projection par liste blanche sans prénom, e-mail masqué, identifiants internes ni copie serveur du code; le rendu serveur passe au client uniquement les champs publics nécessaires. Le GET API `no-store` reste disponible en repli; réponses et QR `private, no-store`, politique `no-referrer`; noms génériques dans `Content-Disposition` et l'attribut de téléchargement. E2E : gain synthétique rendu sans GET initial navigateur et sans e-mail/identifiant joueur dans le HTML. L’e-mail masqué n’a pas d’utilité pour autoriser le retrait. Les anciennes URLs restent compatibles. |
| A-02 | **P1 — corrigé pour les nouveaux journaux** | Journalisation opérationnelle / `business_logs` | Les appels de retrait et de finalisation pouvaient envoyer e-mail, identifiants de joueur/opérateur, code de retrait et motif libre au logger commun (mémoire, console et table). Le code/PIN ne doit jamais apparaître dans les journaux. | Sanitizer central : supprime coordonnées, identifiants personnels, codes, PIN, secrets et motifs libres; l’insertion n’écrit plus les colonnes `email` et `redemption_code`. Le journal métier `cashier_redemption_audits` reste intact selon la règle approuvée. **Les anciennes lignes ne sont pas modifiées.** |
| A-03 | **P1 — corrigé** | Ticket à gratter public | La toile n’écoutait que les événements pointeur; elle n’était pas une commande clavier. Une personne ne pouvant pas gratter ne disposait d’aucune alternative. | Ajout de « Révéler le résultat » pour les templates immersifs et classiques. L’action réutilise la session déjà préparée, enregistre au plus une participation et ne demande aucun nouveau tirage. Garde par identifiant de session et test unitaire d’idempotence. Vérification manuelle sur appareil/lecteur d’écran non réalisée. |
| A-04 | **Décision — aucun changement de format ou de limiteur dédié** | Code public de retrait et consultation par QR/code | Le code SQL historique a 32 bits (`SORA-` + 8 hexadécimaux). L’API GET de lecture est publique; aucune tentative d’énumération ni requête de production n’a été faite. Le WAF Vercel n’a pas pu être inspecté. | Préserver le code manuel, sa génération, les QR et les règles de retrait existantes. Le limiteur applicatif proposé à 60 requêtes/5 min n’est pas justifié par des mesures et peut pénaliser les joueurs derrière une IP partagée; la PR #867 a été fermée sans merge et l’issue #864 close comme non planifiée. Les protections PIN existantes restent inchangées. Le code permet la consultation prévue du gain, mais n’autorise pas à lui seul son retrait. |
| A-05 | **Corrigé sur la branche** | Retrait exceptionnel / documentation et UI | L’issue #860 avait relevé la lacune entre `DOMAIN_RULES.md` et la question ouverte de `PRODUCT.md`. Aucun défaut d’éligibilité ou de double retrait n’a été reproduit. | Critères d’affichage ajoutés dans `PRODUCT.md` et harmonisés avec `DOMAIN_RULES.md`; vocabulaire clarifié dans les deux interfaces. Aucune étape ni confirmation nouvelle : séquence PIN puis formulaire de validation déjà existante. Éligibilité inchangée; motif (8 caractères minimum), PIN, achat requis, contrôle transactionnel, journal métier et idempotence préservés. |
| A-06 | **Partiellement traité — cause probable, non prouvée** | Harnais E2E et premier clic | La trace de l'échec historique laissait le jeu sur l’écran initial, sans popin ni erreur JavaScript. Les erreurs de la première série de finalisation venaient aussi d'assertions encore liées à l'ancien nom de fichier QR; les parcours atteignaient leur confirmation. | L'E2E attend l'état réseau stable avant le premier clic, sans délai arbitraire ni retry ajouté. La course d'hydratation reste une hypothèse cohérente avec la capture de l'écran initial, pas une cause démontrée. La suite finale combinée des quatre specs a passé 45/45 sans retry; cela ne prouve pas la cause historique, qui reste à observer sous charge Webpack répétée. |
| A-07 | **Partiellement vérifié — environnement local non retenu** | Retraits concurrents | Les tests SQL couvrent des appels répétés séquentiels avec la même clé et le refus d’une réutilisation incompatible. Une véritable course de deux requêtes distinctes n’a pas été exercée dans un serveur Supabase local. | L’issue #865 a été close comme non planifiée : installer et maintenir Supabase local est disproportionné pour ce périmètre. Les tests simulés ne prouvent pas le comportement d’une course réelle sur Supabase; aucun test de production n’a été effectué. |
| A-08 | **P1 — corrigé sur la branche** | PostHog, événements de gain/retrait et e-mail | Le catalogue autorisait `leadId`; le code associait encore les événements de remise/e-mail à un identifiant de joueur et transmettait aussi `deliveryId` et du texte d’erreur fournisseur. Cela contredisait la règle `DOMAIN_RULES.md` qui exclut les données joueur et textes libres des événements. | Suppression de ces propriétés et distinct IDs joueur pour les captures concernées; échecs e-mail réduits à une catégorie technique; sanitizer bloque désormais IDs joueur/client/livraison et code de retrait. Test unitaire dédié ajouté. Le consentement PostHog ne change pas. |

## Codes, URL et limiteur — décision

Le code manuel actuellement créé par les migrations est `SORA-` suivi de huit chiffres hexadécimaux. À la demande du propriétaire, ce chantier conserve le format et la génération actuels, les QR existants, les règles PIN et le parcours de retrait. Aucun nouveau format ou jeton QR, aucune réémission et aucune migration ne sont introduits.

Le limiteur applicatif dédié proposé n’est pas retenu : le seuil de 60 consultations par cinq minutes ne reposait sur aucune mesure, et la clé IP + agent utilisateur pouvait pénaliser des joueurs partageant une connexion. Le code existant de limite des essais PIN n’est pas modifié. La PR #867 a été fermée sans merge et l’issue #864 clôturée comme non planifiée. Les réglages WAF personnalisés du projet Vercel n’ont pas pu être inspectés; aucune conclusion n’est tirée à leur sujet.

La page et l’API publiques permettent la consultation du gain à partir du code. Cette consultation n’a pas été testée par énumération et aucune donnée de production n’a été interrogée. L’audit ne démontre ni exploitation ni accès non autorisé. Toute évolution ultérieure du format ou de la protection devra partir d’éléments observés et d’une décision propriétaire, hors du périmètre de cette PR.

## Journaux historiques et portée de l'exposition

`business_logs` comporte des champs dédiés et un payload JSON qui pourraient contenir des données provenant de versions antérieures du logger; aucune ligne n’a été lue pour vérifier leur présence réelle. Le sanitizer des nouvelles écritures est proposé dans la PR #861 et n’est pas déployé. L’issue #866 suit uniquement un inventaire agrégé. La PR #868 propose une requête en lecture seule et un test sur données synthétiques; la requête n’a pas été exécutée sur les données de production et attend une autorisation explicite avant toute exécution réelle.

Le code confirme une **possibilité historique de présence** de données dans les pages et journaux; il ne prouve ni accès non autorisé ni exploitation. Aucune ligne de production, trace de requête, sauvegarde ou journal d'accès n'a été consulté. Le volume, les valeurs réellement conservées, la période de production et les consultations effectives restent inconnus. Une note propriétaire confidentielle contenant la chronologie source et les éléments à préserver a été préparée hors du dépôt public; aucune communication externe ou notification n'a été faite.

Aucun nettoyage historique ni SQL destructif n’est proposé ou livré. Les champs `payload` et `summary` sont consommés par les outils de support; leur effacement sans étude pourrait dégrader le diagnostic. Une éventuelle action ultérieure dépendra de l’inventaire autorisé, de l’analyse des usages support et d’une nouvelle décision; `cashier_redemption_audits` et ses archives restent hors périmètre.

## Accès au journal métier des retraits

`cashier_redemption_audits` est distinct de `business_logs` et reste intact. La migration existante retire les privilèges de table à `public`, `anon` et `authenticated`; les migrations examinées n'activent toutefois pas RLS sur la table active (contrairement à son archive). Je n'ai trouvé aucun chemin public qui retourne ces lignes. C'est une défense d'accès direct par ACL, pas une preuve complète de tous les accès privilégiés. Le suivi #866 n'inclut pas cette table; toute décision RLS ou modification de son accès doit être examinée séparément et testée avec ses RPC `SECURITY DEFINER`.

## Validation technique

| Contrôle | Résultat |
|---|---|
| `npm ci` | Réussi; 0 vulnérabilité signalée par npm audit. |
| `test:metrics` | 21/21 réussis, dont tests SQL PGlite et idempotence séquentielle. |
| `test:participations` | 11/11 réussis après correction du harnais local. |
| `test:guaranteed-draw` | 11/11 réussis. |
| `test:preview-qr` | 7/7 réussis. |
| `test:wheel-segments` | 6/6 réussis. |
| `test:public-redemption-context` | 1/1 réussi : la liste blanche exclut prénom, adresse masquée, identifiant interne et copie du code. |
| `test:analytics-privacy` | 1/1 réussi : les propriétés player/lead/customer/delivery/code sont filtrées. |
| `test:support-log-sanitize` | 2/2 réussis. |
| `test:session-action-guard` | 1/1 réussi. |
| `e2e/public-safety.spec.ts` | 6/6 réussis sur Chromium local, avec Supabase désactivé. En plus des états de sécurité et du retrait exceptionnel simulé, un gain synthétique connu est rendu par le serveur sans GET initial du navigateur ni e-mail/identifiant de joueur dans le HTML. |
| E2E combinés `participation.spec.ts`, `gain-popins.spec.ts`, `game-screen-layout.spec.ts`, `public-safety.spec.ts` | 45/45 réussis sur Chromium local, sans retry, avec les API de parcours simulées et Supabase désactivé. Couvre gain, QR, repli de lecture, prévisualisation, participation, révélation clavier, mise en page et sécurité publique. |
| E2E de révélation clavier | 3/3 réussis (inclus dans les 45) : scratch immersif à 320 et 390 px, template classique à 1280 px. Vérifie une seule session préparée, une seule participation, un état `game_lost` cohérent et aucun tirage supplémentaire. |
| Lint | `npm run lint --workspace @okado/web-app` : 0 erreur après la suite Playwright; 4 avertissements `window.location.assign()` préexistants, aucun artefact Playwright parcouru. |
| Build / TypeScript | `npm run build --workspace @okado/web-app` : réussi sous Next.js 16.4.6; les pages `account` et `results` ont émis deux observations `okado.performance` en échec pendant la génération statique, sans faire échouer le build. Les mêmes observations ont été reproduites au build de `origin/main` dans le worktree #868; `server-performance.ts` et ces pages sont inchangés par #861, elles sont donc préexistantes et sans lien direct avec cette PR. |
| `git diff --check` | Vérifié avec `core.whitespace=cr-at-eol` pour reconnaître les fins de ligne CRLF. |
| Checks hébergés | Ils sont liés au SHA de la PR et leur état actuel se consulte directement dans GitHub. Le commit applicatif f6eb6b6 avait 2/2 checks Vercel réussis; le commit documentaire 249427c a ensuite relancé les contrôles. |

Les avertissements Node `MODULE_TYPELESS_PACKAGE_JSON` observés pendant les tests ne font pas échouer les suites.

## Captures de l’application locale — erreurs

Ces deux captures viennent de l’application locale réelle et montrent des erreurs effectivement vérifiées.

![Retrait introuvable — émulation mobile](issue-860-screenshots/redemption-not-found-mobile.png)

![Jeton de prévisualisation invalide — desktop](issue-860-screenshots/preview-invalid-desktop.png)

## Captures du composant avec fixture Playwright

Ces captures rendent le vrai composant React et son style avec campagne, résultat et API fictifs interceptés par Playwright. Elles vérifient visuellement l’emplacement du bouton clavier, notamment sur un viewport étroit de 320 px. Elles ne représentent pas une campagne publiée ni un retrait réel. Les six fichiers ont été produits par les trois scénarios d’E2E clavier décrits plus haut.

| Variante / viewport | Résultat prêt | Après révélation |
|---|---|---|
| Scratch immersif — 320 px | [Capture](issue-860-screenshots/scratch-immersive-320-ready-320.png) | [Capture](issue-860-screenshots/scratch-immersive-320-lost-320.png) |
| Scratch immersif — 390 px | [Capture](issue-860-screenshots/scratch-immersive-ready-390.png) | [Capture](issue-860-screenshots/scratch-immersive-lost-390.png) |
| Ticket classique — 1280 px | [Capture](issue-860-screenshots/scratch-classic-ready-1280.png) | [Capture](issue-860-screenshots/scratch-classic-lost-1280.png) |


Retrait exceptionnel, viewport 390 px — vrai composant et API fictive interceptée
par Playwright, après contrôle PIN et avant la confirmation finale :

![Retrait exceptionnel simulé — 390 px](issue-860-screenshots/redemption-exception-simulated-390.png)

## Limites et scénarios non exécutés

- Pas de Supabase local ni de campagne locale publiée avec gains déterministes; les captures retrait/exception sont simulées par API Playwright, celles du scratch utilisent une fixture. Aucune preuve de base locale n'est revendiquée.
- Pas de recette de bout en bout d’un gain issu d’un jeu publié relié à Supabase ni de toutes ses variantes conditionnelles; les scénarios Playwright utilisent des réponses synthétiques/interceptées et ne valident pas la persistance réelle.
- Pas de recette réelle des templates actifs, des longues valeurs, du responsive complet, des navigateurs intégrés ou des appareils iOS/Android.
- Pas d’audit WCAG automatisé ni de test manuel lecteur d’écran/focus complet; seule l’absence de commande clavier du ticket a été vérifiée puis corrigée dans le code.
- Pas de mesures reproductibles de performance ni de réseau ralenti. Les travaux de l’issue #395 ont été consultés, mais cette PR ne revendique aucun gain de performance.
- Pas d’e-mail de test envoyé; le contenu d’e-mail n’a pas été rendu dans un client de messagerie.
- Pas de requête, modification ou nettoyage en production; pas de vérification Vercel des journaux HTTP qui pourraient conserver le code présent dans le chemin `/redeem/[code]`.
- Pas de capture vidéo des animations ni de retrait concurrent réel.

## Décisions demandées et recommandation

1. **Recommandation — parcours de retrait :** conserver le code/QR et les règles métier existants; ne pas fusionner le limiteur proposé. L’issue #864 et la PR #867 sont closes.
2. **Recommandation — journaux historiques ([#866](https://github.com/Znybnl/growth/issues/866)) :** valider la PR #868 comme outil d’inventaire en lecture seule, puis demander une autorisation avant toute requête sur les données réelles. Ne pas effacer de champs dans le cadre actuel.
3. **Recommandation — concurrence ([#865](https://github.com/Znybnl/growth/issues/865)) :** conserver la limite de preuve documentée; l’environnement Supabase local n’est pas retenu pour ce périmètre. Les tests locaux ne prouvent pas une course réelle entre transactions Supabase.
4. **Retrait exceptionnel :** critères désormais écrits dans `docs/PRODUCT.md` et harmonisés avec `docs/DOMAIN_RULES.md`; éligibilité métier, PIN, code et idempotence inchangés.

## Fichiers touchés

- `apps/web-app/src/app/api/merchant/cashier/redeem/route.ts`
- `apps/web-app/src/app/api/public/redeem/[code]/route.ts`
- `apps/web-app/src/app/redeem/[code]/page.tsx`
- `apps/web-app/src/components/public/campaign-experience.tsx`
- `apps/web-app/src/components/public/express-redemption.tsx`
- `apps/web-app/src/components/public/immersive-scratch-ticket.tsx`
- `apps/web-app/src/lib/public-redemption-context.ts` et son test
- `apps/web-app/src/lib/session-action-guard.ts` et son test
- `apps/web-app/src/lib/support-log.ts`
- `apps/web-app/src/lib/support-log-sanitize.ts` et son test
- `apps/web-app/src/lib/participation-api.test.mjs`
- `apps/web-app/e2e/fixtures/participation.tsx`, `apps/web-app/e2e/participation.spec.ts` et `apps/web-app/src/app/dev/participation-proof/page.tsx`
- `apps/web-app/package.json`
- `docs/releases/issue-860-player-redemption-audit.md` et les huit captures référencées

**Retour arrière du code :** revert de la PR. Aucune migration SQL n’est incluse.
