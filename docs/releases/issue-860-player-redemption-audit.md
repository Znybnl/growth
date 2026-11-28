# Audit du parcours joueur et de la remise des gains — Issue #860

**Date :** 28 novembre 2026  
**Version examinée :** `origin/main` au commit `1285785` (Next.js 16.4.6)  
**Branche de correction :** `codex/player-redemption-audit-860`  
**Environnements utilisés :** worktree local uniquement. Supabase désactivé pour les E2E; aucune donnée de production, participation, stock, retrait, notification ou e-mail réel n’a été utilisé.

## Synthèse

L’issue #860 a été créée pour réunir l’audit et les corrections ciblées. Le niveau P0 correspond à la priorité demandée pour le chantier : **aucun défaut P0 n’a été reproduit dans les scénarios locaux exécutés**. Les corrections préparées dans cette branche réduisent les données rendues au public, les champs envoyés à PostHog et les nouveaux journaux support; elles ajoutent une alternative clavier au grattage et clarifient le retrait exceptionnel. Le GET public n’est pas encore limité dans cette PR : il est isolé dans un suivi dédié conformément au découpage demandé.

Les contrôles locaux confirment la compilation, les tests ciblés de parcours/SQL et les E2E publics disponibles. Une fixture Playwright rend le vrai composant du jeu avec des réponses API contrôlées : elle vérifie la révélation clavier en immersif à 320 et 390 px et en classique desktop. L’audit reste partiel pour les parcours gagnants et retraits réels, les appareils physiques, les mesures de performance et les e-mails. Aucun score de conformité ne peut donc être affirmé. À titre d’orientation seulement, l’état initial est estimé à **7/10 pour le parcours joueur** et **7/10 pour le retrait**, avec un niveau de confiance faible faute de recette complète.

**Risque résiduel : moyen à élevé** jusqu’à la décision sur l’entropie et la limitation des recherches de codes, ainsi qu’au traitement autorisé des anciennes lignes de journaux. Les corrections de cette PR réduisent les expositions futures; elles ne nettoient pas l’historique.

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
| A-01 | **P1 — corrigé sur la branche** | `/redeem/[code]`, `GET /api/public/redeem/[code]`, QR de gain | L’ancien contrat public contenait le prénom, l’e-mail complet côté serveur, l’e-mail masqué, des identifiants internes et une copie du code. Le chemin du code reste nécessaire au QR historique et peut apparaître dans les journaux HTTP; aucun journal de production n’a été consulté. | Projection par liste blanche sans prénom, e-mail masqué, identifiants internes ni copie serveur du code; le document initial ne charge que le shell et la page interroge l'API en GET `no-store`; réponses et QR `private, no-store`, politique `no-referrer`; noms génériques dans `Content-Disposition` et l'attribut de téléchargement. L’e-mail masqué n’a pas d’utilité pour autoriser le retrait. Tests de projection et E2E des en-têtes réussis. Les anciennes URLs restent compatibles. |
| A-02 | **P1 — corrigé pour les nouveaux journaux** | Journalisation opérationnelle / `business_logs` | Les appels de retrait et de finalisation pouvaient envoyer e-mail, identifiants de joueur/opérateur, code de retrait et motif libre au logger commun (mémoire, console et table). Le code/PIN ne doit jamais apparaître dans les journaux. | Sanitizer central : supprime coordonnées, identifiants personnels, codes, PIN, secrets et motifs libres; l’insertion n’écrit plus les colonnes `email` et `redemption_code`. Le journal métier `cashier_redemption_audits` reste intact selon la règle approuvée. **Les anciennes lignes ne sont pas modifiées.** |
| A-03 | **P1 — corrigé** | Ticket à gratter public | La toile n’écoutait que les événements pointeur; elle n’était pas une commande clavier. Une personne ne pouvant pas gratter ne disposait d’aucune alternative. | Ajout de « Révéler le résultat » pour les templates immersifs et classiques. L’action réutilise la session déjà préparée, enregistre au plus une participation et ne demande aucun nouveau tirage. Garde par identifiant de session et test unitaire d’idempotence. Vérification manuelle sur appareil/lecteur d’écran non réalisée. |
| A-04 | **Partiellement traité — correctif GET préparé dans #864** | Code public de retrait et consultation par QR/code | Le code SQL historique a 32 bits (`SORA-` + 8 hexadécimaux); la vraie lecture passe par `GET /api/public/redeem/[code]`. Le WAF Vercel n’a pas pu être inspecté. Aucune tentative d’énumération ni requête de production n’a été faite. | GET limité avant la recherche par RPC Supabase, clé SHA-256 de l'empreinte client IP + agent, quota initial 60/5 min partagé entre codes et aucun verrou par gain. 429 + `Retry-After`; 503 contrôlé sans stockage partagé en production. La page HTML ne consulte pas le code. Jeton QR distinct de 128 bits, compatibilité détaillée des producteurs/consommateurs et validation du format manuel restent à traiter; l'impact sur IP partagées et l'atomicité entre connexions restent à vérifier sur Supabase local (#865). |
| A-05 | **Corrigé sur la branche** | Retrait exceptionnel / documentation et UI | L’issue #860 avait relevé la lacune entre `DOMAIN_RULES.md` et la question ouverte de `PRODUCT.md`. Aucun défaut d’éligibilité ou de double retrait n’a été reproduit. | Critères d’affichage ajoutés dans `PRODUCT.md` et harmonisés avec `DOMAIN_RULES.md`; libellés « Retrait exceptionnel » et confirmation explicite dans les deux interfaces. Éligibilité inchangée; motif (8 caractères minimum), PIN, achat requis, contrôle transactionnel et idempotence préservés. |
| A-06 | **Partiellement traité — cause probable, non prouvée** | Harnais E2E et premier clic | La trace de l'échec historique laissait le jeu sur l’écran initial, sans popin ni erreur JavaScript. Les erreurs de la première série de finalisation venaient aussi d'assertions encore liées à l'ancien nom de fichier QR; les parcours atteignaient leur confirmation. | L'E2E attend l'état réseau stable avant le premier clic, sans délai arbitraire ni retry ajouté. La course d'hydratation reste une hypothèse cohérente avec la capture de l'écran initial, pas une cause démontrée. La suite finale combinée des quatre specs a passé 44/44 sans retry; cela ne prouve pas la cause historique, qui reste à observer sous charge Webpack répétée. |
| A-07 | **Partiellement vérifié — suivi #865** | Retraits concurrents | Les tests SQL couvrent des appels répétés séquentiels avec la même clé et le refus d’une réutilisation incompatible. Une véritable course de deux requêtes distinctes n’a pas été exercée dans un serveur Supabase local. | Issue #865 créée pour fixtures et tests de concurrence. En attendant Supabase CLI/Docker/Podman local, aucune conclusion n'est tirée sur le scénario concurrent. |
| A-08 | **P1 — corrigé sur la branche** | PostHog, événements de gain/retrait et e-mail | Le catalogue autorisait `leadId`; le code associait encore les événements de remise/e-mail à un identifiant de joueur et transmettait aussi `deliveryId` et du texte d’erreur fournisseur. Cela contredisait la règle `DOMAIN_RULES.md` qui exclut les données joueur et textes libres des événements. | Suppression de ces propriétés et distinct IDs joueur pour les captures concernées; échecs e-mail réduits à une catégorie technique; sanitizer bloque désormais IDs joueur/client/livraison et code de retrait. Test unitaire dédié ajouté. Le consentement PostHog ne change pas. |

## Codes, URL et limiteur — décision préparée

Le code manuel actuellement créé par les migrations est `SORA-` suivi de huit chiffres hexadécimaux, soit 32 bits d'entropie. La mémoire locale utilise un autre format `OK-` à huit caractères base36; aucune de ces valeurs existantes ne sera régénérée. Les anciens e-mails, rappels, QR et pages de Caisse doivent rester lisibles pendant la migration.

| Option de code manuel | Entropie approximative | Saisie | Compatibilité / coût |
|---|---:|---|---|
| Format actuel `SORA-XXXXXXXX` hexadécimal | 32 bits | Très court; `0/1` peuvent se confondre avec des lettres selon la police | Compatibilité maximale, mais faible résistance si recherche en ligne; à maintenir seulement pour les valeurs historiques. |
| Base32 Crockford 12 caractères, groupés `XXXX-XXXX-XXXX` | 60 bits | Modéré; alphabet sans I, L, O, U et normalisation possible des erreurs de saisie | Champ et générateur à adapter; transition rétrocompatible en reconnaissant les deux formats. |
| Base32 Crockford 16 caractères, groupés `XXXX-XXXX-XXXX-XXXX` | 80 bits | Plus long, mais quatre groupes lisibles; option recommandée pour un secours manuel | Renforce fortement l'espace de recherche; adaptations du champ Caisse, exports, e-mails et validation nécessaires. Changement soumis à approbation. |
| Base32 Crockford 20 caractères, groupés par quatre | 100 bits | Saisie lourde au comptoir | Résistance supérieure mais plus de fautes et d'assistance; complexité similaire à 16 caractères. |

Pour les nouveaux QR, recommandation distincte : jeton aléatoire de 16 octets (`crypto.randomBytes(16)` côté serveur, 128 bits), stockage d'une empreinte SHA-256 unique et résolution côté serveur. L'URL de navigation peut porter le jeton dans un fragment `#t=…` (non transmis dans la requête HTTP), puis le client le poste dans le corps d'une route `no-store`. Pour éviter qu'une image QR d'e-mail renvoie le jeton dans un chemin ou une query Vercel, le générer côté serveur en pièce jointe inline CID, mécanisme déjà utilisé pour les logos. Les anciens QR `/redeem/{code}` restent pris en charge; les nouvelles relances, e-mails, exports, aperçu, Caisse et retraits standard/exceptionnel doivent être couverts par une transition sans réécriture des lignes existantes. Cette architecture demande une migration additive sur les gains et prévisualisations, des tests sur chaque producteur/consommateur et un plan de retour arrière qui conserve la résolution des anciennes valeurs.

Le limiteur `consume_public_rate_limit` stocke ses compteurs en Supabase et utilise un upsert atomique, donc le pointage est partagé entre les instances Vercel avec la configuration active. Il sert les essais PIN (8 par 5 minutes); la branche de suivi #864 l'applique aussi à la lecture publique GET (60 par 5 minutes). La clé comprend une empreinte SHA-256 de l'IP + agent et non le code; les codes valides/inconnus consomment le même quota, sans verrou individuel. Réponse 429 + `Retry-After`; 503 générique si le RPC échoue ou si Supabase n'est pas configuré en production; le fallback mémoire est autorisé seulement hors production pour ce GET. Les clients partageant IP et agent partageront toutefois la fenêtre; son effet sur un réseau d'établissement n'a pas encore été mesuré sur Supabase local. La configuration WAF du projet Vercel `growth` reste inconnue faute d'accès.

## Journaux historiques et portée de l'exposition

`business_logs` comporte des champs dédiés et un payload JSON susceptibles d'avoir reçu des données personnelles ou confidentielles au moyen de versions antérieures du logger. Le sanitizer des nouvelles écritures est uniquement présent sur la branche et n'est pas déployé. Issue #866 suit l'inventaire agrégé et le nettoyage ciblé; la requête devra produire uniquement des compteurs par champ, clé JSON, catégorie et période (minimum/maximum `created_at`), sans valeur ni échantillon.

Le code confirme une **possibilité historique de présence** de données dans les pages et journaux; il ne prouve ni accès non autorisé ni exploitation. Aucune ligne de production, trace de requête, sauvegarde ou journal d'accès n'a été consulté. Le volume, les valeurs réellement conservées, la période de production et les consultations effectives restent inconnus. Une note propriétaire confidentielle contenant la chronologie source et les éléments à préserver a été préparée hors du dépôt public; aucune communication externe ou notification n'a été faite.

La migration de nettoyage proposée devra retirer uniquement les valeurs personnelles/confidentielles des `business_logs` historiques, conserver événement, niveau, dates et agrégats utiles, et ne jamais modifier `cashier_redemption_audits` ou ses archives. L'inventaire avant/après est agrégé. Le rollback logique n'existe pas : seule une restauration d'une sauvegarde antérieure permettrait de récupérer les champs, et cette sauvegarde réintroduirait les données nettoyées; cela doit être explicite dans la décision de lancement.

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
| `test:public-redemption-rate-limit` (#864) | 11/11 réussis : quota GET avant lecture, quotas identiques pour codes valides/inconnus, 429/Retry-After, panne/config absente en production vers 503, empreinte client hachée, séparation des clients et tests de la fonction SQL existante sous appels parallèles PGlite. PGlite est une instance locale à connexion unique; cela ne prouve pas une contention multi-connexion ou Supabase/Vercel réel. |
| `test:support-log-sanitize` | 2/2 réussis. |
| `test:session-action-guard` | 1/1 réussi. |
| `e2e/public-safety.spec.ts` | 5/5 réussis sur Chromium local, avec Supabase désactivé. États couverts : destination image invalide, jeton de prévisualisation invalide, code de retrait introuvable avec en-têtes privés, détail du retrait exceptionnel avec API simulée à 390 px, génération SVG du QR avec nom de fichier générique. |
| E2E combinés `participation.spec.ts`, `gain-popins.spec.ts`, `game-screen-layout.spec.ts`, `public-safety.spec.ts` | 44/44 réussis sur Chromium local, sans retry, avec les API de parcours simulées et Supabase désactivé. Couvre gain, QR, reprise après erreur, prévisualisation, participation, révélation clavier, mise en page et sécurité publique. |
| E2E de révélation clavier | 3/3 réussis (inclus dans les 44) : scratch immersif à 320 et 390 px, template classique à 1280 px. Vérifie une seule session préparée, une seule participation, un état `game_lost` cohérent et aucun tirage supplémentaire. |
| Lint | `npm run lint --workspace @okado/web-app` : 0 erreur après la suite Playwright; 4 avertissements `window.location.assign()` préexistants, aucun artefact Playwright parcouru. |
| Build / TypeScript | `npm run build --workspace @okado/web-app` : réussi sous Next.js 16.4.6; les pages `account` et `results` ont émis deux observations `okado.performance` en échec pendant la génération statique, sans faire échouer le build. |
| `git diff --check` | Vérifié avec `core.whitespace=cr-at-eol` pour reconnaître les fins de ligne CRLF. |
| Checks Vercel sur la PR | 2/2 réussis (`growth`, `okado-index`). Aucun statut GitHub Actions n’est apparu dans les statuts consultés. |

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

- Pas de Supabase local ni de campagne locale publiée avec gains déterministes; les captures retrait/exception sont simulées par API Playwright, celles du scratch utilisent une fixture. Les tests du quota utilisent un RPC mocké et le SQL réel de la fonction dans PGlite, mais aucune base locale multi-connexion/Supabase n'a été testée.
- Pas de recette de bout en bout d’un gain réel ou de ses variantes conditionnelles; l’E2E agrégé a connu un timeout flaky sur une attente de dialogue de gain, réussi au retry.
- Pas de recette réelle des templates actifs, des longues valeurs, du responsive complet, des navigateurs intégrés ou des appareils iOS/Android.
- Pas d’audit WCAG automatisé ni de test manuel lecteur d’écran/focus complet; seule l’absence de commande clavier du ticket a été vérifiée puis corrigée dans le code.
- Pas de mesures reproductibles de performance ni de réseau ralenti. Les travaux de l’issue #395 ont été consultés, mais cette PR ne revendique aucun gain de performance.
- Pas d’e-mail de test envoyé; le contenu d’e-mail n’a pas été rendu dans un client de messagerie.
- Pas de requête, modification ou nettoyage en production; pas de vérification Vercel des journaux HTTP qui pourraient conserver le code présent dans le chemin `/redeem/[code]`.
- Pas de capture vidéo des animations ni de retrait concurrent réel.

## Décisions demandées et recommandation

1. **Recommandation — codes et limiteur ([#864](https://github.com/Znybnl/growth/issues/864)) :** conserver la limite GET préparée sur la branche de suivi, sans verrou par code, puis valider le seuil avec une fixture locale; poursuivre séparément le jeton QR distinct de 128 bits. Ne pas changer le code manuel avant validation. Proposition manuelle à valider : 16 caractères Base32 Crockford (80 bits), quatre groupes de quatre; les valeurs et QR existants restent valides sans réémission.
2. **Recommandation — journaux historiques ([#866](https://github.com/Znybnl/growth/issues/866)) :** lancer l'inventaire agrégé, puis faire revoir la migration idempotente préparée. La table `cashier_redemption_audits` reste intacte. Le rollback du nettoyage réintroduirait les données à partir d'une sauvegarde antérieure.
3. **Recommandation — fixtures/concurrence ([#865](https://github.com/Znybnl/growth/issues/865)) :** mettre en place l'environnement Supabase local et les scénarios E2E/intégrité; l'environnement de travail courant n'a ni CLI Supabase ni Docker/Podman.
4. **Retrait exceptionnel :** critères désormais écrits dans `docs/PRODUCT.md` et harmonisés avec `docs/DOMAIN_RULES.md`; éligibilité métier inchangée.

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
