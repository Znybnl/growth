# Sécurité de l'outillage de développement — #571

## Actualisation du 7 décembre 2026 — avis retirés et audit propre

La consultation du [GHSA-fc5q-39xc-vjpf sur picomatch](https://github.com/advisories/GHSA-fc5q-39xc-vjpf) confirme son retrait par GitHub le 18 novembre 2026 comme ne décrivant pas un problème de sécurité. Le [GHSA-gcqx-w48m-w2h4 sur deepmerge](https://github.com/advisories/GHSA-gcqx-w48m-w2h4) a été retiré le 16 novembre 2026 pour la même raison. Ces deux avis ne constituent donc plus des vulnérabilités actuelles.

Sur `main` au commit `1827c39`, les commandes `npm audit --json` et `npm audit --omit=dev --json` ont toutes deux retourné un code de sortie nul et **zéro vulnérabilité**. L'inventaire local confirme `posthog-js@1.438.11`, `dompurify@3.5.1` sous la landing page, et les versions transitives de `picomatch` `4.0.4`, `4.0.7` et `2.3.2`. Aucun changement de dépendance ni override n'a été nécessaire.

La base de la PR #944 était `26e909b`. Depuis, `main` a avancé à `1827c39` avec le commit #936, qui touche le rendu de modèles de jeu et `docs/TEST_STRATEGY.md`, sans recouvrement avec les six chemins modifiés par #944. L'audit est ici rejoué sur le lockfile actuel, identique sur ce périmètre; aucun merge de base ni force-push n'a été nécessaire.

La PR #944 retire en conséquence les exceptions historiques deepmerge et picomatch du garde-fou. Les seuils de production et de développement sont zéro vulnérabilité ; un rapport incomplet, une erreur du registre ou un code de sortie non nul reste bloquant. Les tests simulent désormais explicitement les deux anciens avis et vérifient qu'ils ne bénéficient plus d'une tolérance. Ce constat est daté et devra être actualisé si l'audit du registre change.

## Actualisation du 18 novembre 2026 — exception temporaire picomatch

La vérification de `origin/main` identifie un seul avis racine dans l'audit complet :
[GHSA-fc5q-39xc-vjpf](https://github.com/advisories/GHSA-fc5q-39xc-vjpf), classé high
pour `picomatch` jusqu'à `4.0.7` inclus. Le registre ne propose pas de version corrigée
dans cet avis au moment de cette vérification; `4.0.7` est la version publiée observée.
Les 19 entrées rapportées par npm sont `picomatch` et ses dépendances parentes dans
les chaînes d'outils `shadcn`/ESLint, et correspondent toutes à ce même avis. Elles
concernent les dépendances de développement. L'audit de production reste propre.

Une exception temporaire est donc inscrite dans le garde-fou CI jusqu'au **2 décembre
2026 inclus**, avec réexamen avant échéance. Elle ne tolère que ces 19 noms exacts,
19 niveaux high, zéro autre niveau et l'URL/range de cet avis sur `picomatch`. Un
nouveau nom, avis, niveau, total, rapport incomplet, panne du registre, audit de
production affecté ou exécution après échéance échoue au contrôle. Aucune mise à jour
Next.js supplémentaire n'est requise ici : les deux applications utilisent déjà
Next.js et `eslint-config-next` **16.4.6**. La mise à niveau récente est conservée.

Cette exception documente un blocage de l'outillage, pas une correction de la
dépendance. Dès qu'une version corrigée compatible est publiée, la chaîne doit être
mise à jour et l'exception retirée; sinon, le propriétaire doit la réévaluer avant
le 2 décembre.

## État vérifié le 25 octobre 2026 — analyse historique

L'audit complet du 25 octobre 2026 sur `origin/main` signale **un paquet high**,
`zod@4.4.3`. L'audit de production signale zéro vulnérabilité. Les 20 paquets
initiaux, puis les neuf alertes de propagation sur braces observées le 23 octobre,
ne constituent pas le résultat actuel du registre.

`braces` reste en version 3.0.3 et n'est plus signalé par cet audit. Nous ne
présentons donc pas cette disparition comme une correction de code réalisée ici,
ni comme une preuve d'absence de risque. Les résultats sont datés ; ils dépendent
du catalogue d'avis du registre. Aucun avis n'est filtré ou accepté en exception.

Correction limitée : `npm update zod --package-lock-only --ignore-scripts` met à
jour **uniquement zod 4.4.3 → 4.6.7** et son intégrité dans le lockfile. Toutes
les contraintes parentes autorisent cette version 4.x ; aucun override, downgrade,
suppression de CLI ou `npm audit fix --force`. Next et eslint-config-next restent
exacts à **16.4.2** dans les deux applications.

## Chaînes et conditions d'exposition

Source de l'avis actuel : [GHSA-mrhx-c7xc-m3w5](https://github.com/advisories/GHSA-mrhx-c7xc-m3w5).
Les versions antérieures à 4.6.6 sont affectées par une consommation mémoire
excessive lors de validations de collections malveillantes. Ce n'est pas une
preuve d'exploitation d'Okado.

`npm explain zod` et `npm ls --all` identifient ces chemins de développement :

- les deux apps → eslint-config-next 16.4.2 → eslint-plugin-react-hooks 7.1.1
  → zod (direct et via zod-validation-error 4.0.2) ;
- les deux apps → shadcn 4.22.1 → zod, @shadcn/registry 0.2.0 → zod,
  @modelcontextprotocol/sdk 1.32.1 → zod / zod-to-json-schema 3.25.2 → zod.

ESLint est réellement exécuté en local et en CI ; shadcn est disponible comme CLI
et fournit aussi `shadcn/tailwind.css`, importé par les deux apps. Il ne peut pas
être supprimé comme un paquet entièrement inutilisé. Aucun serveur MCP de ce
paquet n'est lancé par les scripts du dépôt. Les usages observés sont l'analyse
des fichiers/configurations et, pour un CLI exécuté manuellement, de registres
externes : des entrées non fiables peuvent affecter le processus développeur/CI.
Le dépôt n'importe pas Zod dans les routes de jeu ou de données client.

Inventaire des dépendances historiques encore présentes, non signalées par
l'audit actuel (versions lues dans le lockfile) :

| Chaîne | Versions observées |
|---|---|
| Next ESLint / shadcn → fast-glob → micromatch → braces | fast-glob 3.3.1 et 3.3.3 ; micromatch 4.0.8 ; braces 3.0.3 |
| shadcn / MCP / transformations | shadcn 4.22.1 ; MCP SDK 1.32.1 ; Hono 4.13.13 ; ts-morph 26.0.0 |
| Autres transitives de développement citées dans l'issue | proxy-addr 2.0.8 ; brace-expansion 1.1.21 / 5.0.12 ; browserslist 4.29.4 ; fast-uri 3.1.9 ; ip-address 10.7.4 ; js-yaml 4.3.2 ; postcss-selector-parser 7.1.7 ; qs 6.16.1 ; undici 7.30.1 |

## Prévention

Le garde-fou `npm run check:dependencies` contrôle la production et l'alignement
Next/ESLint des deux apps, sans exception de vulnérabilité. `npm run
check:dependencies:all` ajoute les dépendances de développement et n'accepte que les
empreintes documentées plus haut. Une réponse absente, incomplète, malformée, un avis
différent ou l'exception picomatch après son échéance échoue au contrôle. La CI peut
donc encore bloquer sur tout nouvel avis d'outillage.

## Vérifications et livraison

- `npm ci` : réussi, lockfile reproductible, zéro avis au réinstall.
- `npm run check:dependencies` et `npm run check:dependencies:all` : réussis,
  zéro avis dans les deux périmètres.
- `npm run test:dependency-audit -w @okado/web-app` : 9 tests réussis, dont les
  commandes Windows/Linux, avis de développement, pannes et alignement.
- `npm run lint` : les deux apps réussissent ; quatre avertissements SaaS
  préexistants hors périmètre, aucun avertissement landing.
- `npm run build:web` et `npm run build:landing` : réussis. Un premier build
  SaaS avait rencontré des types générés d'une autre branche ; déplacer le cache
  local `.next/dev` périmé a permis de régénérer les types, sans changement source.
- `npm run test:metrics -w @okado/web-app` : 21 tests réussis.
- `npm run test:wheel-segments -w @okado/web-app` : 4 tests réussis.
- `npx --no-install shadcn --version` : 4.22.1, CLI démarré avec Zod 4.6.7.
- `npm run verify:source`, syntaxe Node des scripts, YAML CI et `git diff --check` :
  réussis. Aucun écran modifié, donc pas de nouvelle validation visuelle requise.

Total : **34 tests automatisés réussis**, sans tests ni mutation en production.

Aucun changement d'écran, métier, authentification, permission, schéma SQL,
donnée personnelle ou secret. Aucun test offensif ni envoi d'e-mail réel.
La PR reste soumise à validation propriétaire avant merge/déploiement. Retour
arrière par revert du lockfile et du garde-fou ; cela réintroduirait l'avis Zod
et nécessite une décision explicite, pas un rollback silencieux de sécurité.
