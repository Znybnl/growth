# Déploiements Vercel et quota Hobby

Chantier F · [Issue #1173](https://github.com/Znybnl/growth/issues/1173) · Base de l’audit `433d45b`, le 1er janvier 2027. La PR [#1168](https://github.com/Znybnl/growth/pull/1168) a isolé `docs/` dans le cadre de [#1167](https://github.com/Znybnl/growth/issues/1167). La PR [#1169](https://github.com/Znybnl/growth/pull/1169) a ensuite prouvé le saut natif des deux projets sur son candidat documentaire et lors du merge. Les 12 jobs du Quality Gate ont réussi sur les deux SHA.

## Réglages et dépendances

| Projet | Domaine | Root Directory | Node.js | Installation et build | Saut natif | Ignored Build Step |
| --- | --- | --- | --- | --- | --- | --- |
| `growth` | `app.okado.app` | `apps/web-app` | 24.x | Next.js par défaut, npm détecté via le lockfile racine, `npm run build` dans le workspace | Activé | Automatic |
| `okado-index` | `okado.app`, `www.okado.app` | `apps/landing-page` | 24.x | Next.js par défaut, npm détecté via le lockfile racine, `npm run build` dans le workspace | Activé | Automatic |

L’inclusion des fichiers hors Root Directory est active sur les deux projets. Les journaux du SHA `78bfefd` confirment l’installation npm et `npm run build`, qui appelle `next build` dans chacun des manifests. Le `build` de la racine est un raccourci vers le SaaS. Le CI utilise explicitement `npm ci`, le build SaaS avec `--webpack` et le build vitrine via `build:landing`. Le `vercel.json` du SaaS porte ses six crons. Aucun `vercel.json` vitrine ou racine n’est présent. [Réglages growth](https://vercel.com/pierrehbrunelle-8100s-projects/growth/settings/build-and-deployment) · [Réglages okado-index](https://vercel.com/pierrehbrunelle-8100s-projects/okado-index/settings/build-and-deployment)

- Les applications déclarent et importent `@okado/billing-offers`. Ce package TypeScript commun est lié par le lockfile et ne dépend d’aucun autre workspace. Aucun import de production entre les deux applications n’a été identifié. Les dépendances npm directes, transitives, les versions résolues, les `overrides` et les dépendances optionnelles Linux racine restent dans le graphe. Le manifeste racine et les réglages de build communs restent des entrées globales.
- `scripts/` contient notamment les diagnostics, précontrôles et générateurs SQL opérateur, ainsi que `verify-source` et des contrôles de CI. Aucun de ces scripts racine n’est appelé par une étape d’installation ou de build des deux applications. `tests/` contient un scénario de consentement partagé importé par les suites Playwright des deux applications. Leurs manifests npm privés donnent une frontière au filtre natif, sans déplacer les fichiers ni déclarer de dépendance de production.
- `supabase/` contient les migrations et rollbacks consommés par les outils opérateur et les tests PostgreSQL. Le runtime SaaS dialogue avec la base et dépend de son contrat SQL. Les fichiers de migration eux-mêmes sont exclus du contexte de build Vercel et restent accessibles au checkout GitHub. Les références aux migrations dans le SaaS relèvent des contrôles et des fixtures locales. Une migration qui exige un nouvel artefact SaaS doit être livrée avec le changement SaaS compatible, dans l’ordre prévu par la procédure de livraison.
- Le contenu marketing rendu, les assets publics et les tâches éventuellement intégrées au build appartiennent à l’application concernée. Les rapports du moteur éditorial, les dossiers racine non déclarés et les workflows GitHub restent globaux au sens de Vercel. Le workflow `quality.yml` garde le contrôle complet des deux applications. `da14-lighthouse-diagnostic.yml` reste déclenché manuellement ou sur ses tags dédiés. Aucun workflow existant ne déclenche de création Vercel par CLI ou API.

## Historique et quota

Fenêtre UTC du 31 décembre 2026 à 11 h 32 au 1er janvier 2027 à 11 h 32. Le relevé recoupe les listes Vercel des deux projets, le motif des annulations et le diff Git de chaque SHA par rapport à son premier parent. Pour un push de plusieurs commits, le diff utile peut couvrir un contenu cumulé différent. Les résultats après changement sont donc une estimation à confirmer sur les prochains vrais candidats.

| Projet | Ready | Error | Saut natif confirmé | Créations estimées au quota |
| --- | ---: | ---: | ---: | ---: |
| `growth` | 33 | 1 | 2 | 34 |
| `okado-index` | 27 | 0 | 8 | 27 |
| Total | 60 | 1 | 10 | 61 |

Les dix entrées `CANCELED` portent un lien API vers le saut natif des monorepos et valent zéro au quota. Vercel peut afficher le saut dans GitHub et lui attribuer une entrée d’inspection. Un contrôle GitHub ou le commentaire de la preview vaut zéro. Une création READY, ERROR ou annulée après sa création par Ignored Build Step entre dans le quota. Le rejet `api-deployments-free-per-day` observé sur #1169 n’atteste aucune création. Le compteur exact de toute l’équipe est distinct de cette estimation des deux projets. [Règles du quota Hobby](https://vercel.com/docs/limits) · [Sauts natifs](https://vercel.com/changelog/skipped-monorepo-deployments-no-longer-count-against-limits) · [Ignored Build Step](https://vercel.com/docs/project-configuration/project-settings#ignored-build-step) · [Échec puis saut sur #1169](https://github.com/Znybnl/growth/pull/1169#issuecomment-8264542382)

| SHA | Diff et type | Créations observées, par état | Évitables avec les manifests examinés |
| --- | --- | --- | ---: |
| `78bfefd` | SaaS, docs, migration et rollback | SaaS Ready, vitrine Ready | 1 avec SQL |
| `8b18a38` | SaaS, docs, scripts, migrations et rollbacks | SaaS Ready, vitrine Ready | 1 avec scripts + SQL |
| `c7700a7` | Test PostgreSQL SaaS, docs, scripts, migration et rollback | SaaS Ready, vitrine Ready | 1 avec scripts + SQL |
| `c29692f` | SaaS, docs, scripts, migration et rollback | SaaS Error, vitrine Ready | 1 avec scripts + SQL |
| `12e60d8` | Docs et précontrôle opérateur SQL sous `scripts/` | SaaS Ready, vitrine Ready | 2 avec scripts |
| `f990f65` | Fixture PostgreSQL dans le workspace SaaS | SaaS Ready, vitrine ignorée nativement | 0 par le graphe |
| `20f3d02` | Interface et tests SaaS | SaaS Ready, vitrine ignorée nativement | 0 |
| `087109a`, `433d45b` | Docs seules, preview puis merge main | Deux sauts natifs sur chacun | 0 |
| `5c2ef2e` | Merge main SaaS et docs | SaaS Ready, aucune entrée vitrine au relevé | 0 |
| `6acd13a` | Merge initial #1168, manifests, lockfile et empaquetage | Deux Ready | 0 |

Quatorze créations estimées après la mise en service des deux déploiements de #1168, dont deux potentiellement évitables avec les scripts isolés et quatre supplémentaires avec le SQL. Sur la fenêtre complète, le scénario cumulé représente environ **6 sur 61 (10 %)**. Les branches Contacts peuvent porter un diff cumulé par rapport au dernier déploiement réutilisable. La mesure n’inclut aucun gain hypothétique lié aux pushes non effectués. Un déploiement `growth` de production sans SHA Git visible est inclus dans le total et reste sans attribution. Une relance se déduplique par identifiant de déploiement, jamais par SHA seul. [Vitrine R10](https://vercel.com/pierrehbrunelle-8100s-projects/okado-index/6yZkTSUJKe4dB8DaX8jFkEcb1kBZ) · [Vitrine Contacts](https://vercel.com/pierrehbrunelle-8100s-projects/okado-index/9RsdtXrrXcnXuVLrK7DiXpb9UNzS)

## Matrice avant et après

`G` = growth, `I` = okado-index, `—` = aucune création. Les nombres entre parenthèses sont des créations imputables au quota, observées pour les SHA cités et simulées ailleurs. `Q` désigne le Quality Gate complet à l’ouverture ou à la mise à jour d’une PR vers `main`, puis sur le push de merge sur `main`. Un push sur une branche de travail sans PR peut créer des previews, avec aucun déclenchement de ce workflow. L’ouverture d’une PR et les mises à jour du même SHA peuvent réutiliser un déploiement Git existant.

| Cas | Projets nécessaires | Avant | Avec scripts et tests isolés | Avec isolation SQL en plus | GitHub | Limite ou preuve |
| --- | --- | --- | --- | --- | --- | --- |
| SaaS seul | G | G (1) | G (1) | G (1) | Q | `20f3d02` côté SaaS, saut natif vitrine |
| Vitrine seule | I | I (1) | I (1) | I (1) | Q | Simulation de la direction inverse |
| SaaS + docs | G | G (1) | G (1) | G (1) | Q | Merge `5c2ef2e` |
| SaaS + SQL et rollback | G | G + I (2) | G + I (2) | G (1) | Q | `78bfefd`, `8b18a38`. La migration suit sa propre procédure |
| Docs seules | — | — (0) | — (0) | — (0) | Q | `087109a` et `433d45b` |
| SQL seul | — si aucun nouvel artefact | G + I (2) | G + I (2) | — (0) | Q | Simulation. Compatibilité avec l’artefact en service à confirmer lors d’une livraison SQL |
| Script racine indépendant seul | — | G + I (2) | — (0) | — (0) | Q | `12e60d8` inclut des docs, déjà isolées |
| Tests partagés seuls | — | G + I (2) | — (0) | — (0) | Q | Scénarios de `tests/`. Les E2E restent exécutés |
| Test situé dans une application | — | G ou I (1) | G ou I (1) | G ou I (1) | Q | `f990f65`. Le filtre natif voit le workspace entier |
| Package d’offres partagé | G + I | G + I (2) | G + I (2) | G + I (2) | Q | Le graphe associe les deux consommateurs. Pour un futur package, déclarer ses consommateurs réels |
| Lockfile seul | Projets dont les résolutions changent | G, I ou G + I (0 à 2) | Idem | Idem | Q | Filtre npm transitif. Garder le repli global quand la résolution est ambiguë |
| Configuration commune | G + I si entrée commune de build | G + I (2) | G + I (2) | G + I (2) | Q | Les workflows hors workspace sont aussi globaux pour Vercel |
| Merge main | Projet(s) affecté(s) par le diff livré | 0 à 2 | 0 à 2 | 0 à 2 | Q | Docs seules 0, SaaS + docs 1, configuration globale 2. SaaS + SQL suit les lignes ci-dessus |

Le Quality Gate garde les deux lints, builds et contrôles TypeScript Next.js, tests unitaires et d’intégration, audits de dépendances, tests de sécurité, PostgreSQL et benchmarks Contacts, navigateurs, visuels et contrôles de non-régression. [Preuve sur la preview documentaire](https://github.com/Znybnl/growth/actions/runs/53037381381) · [Preuve sur le merge](https://github.com/Znybnl/growth/actions/runs/53044463659)

## Options retenues et validation

1. **Filtrage natif des workspaces.** Garder les attaches GitHub et les réglages actuels. L’isolation des scripts et des tests partagés utilise le même mécanisme que `docs/`. Pour le SQL, reproduire l’approche du manifeste seul de #1168. Ajouter `"supabase"` à `workspaces`, un manifeste privé `@okado/database-sources` en version `0.0.0` sans scripts ni dépendances, puis régénérer le lockfile via npm. Le candidat approuvé pour préparation en PR ajoute les trois règles suivantes après `supabase`. Le manifeste doit être présent dans le contexte npm, tandis que le SQL, les rollbacks et la configuration restent exclus.

   ```gitignore
   supabase
   !/supabase/
   /supabase/*
   !/supabase/package.json
   ```

2. **Branches et previews.** Pendant l’itération, faire les commits et vérifications localement quand le partage n’est pas utile. Pousser le candidat à contrôler avec son SHA, puis limiter les nouveaux pushes aux corrections nécessaires. Avant recette, vérifier que chaque projet affecté dispose de la preview finale attendue. Un changement de nom de branche seul ne filtre rien. `git.deploymentEnabled` peut empêcher une création automatique pour une branche nommée, mais exige une configuration Vercel versionnée, un chemin fiable pour la preview finale et une vérification des checks requis. Conserver cette option pour un chantier séparé si le volume de pushes reste élevé. [Filtrage par branche](https://vercel.com/docs/project-configuration/git-configuration)
3. **CI et relances.** Garder GitHub Actions pour la validation existante. Une orchestration dédiée devrait désactiver les déclenchements Vercel correspondants puis reproduire l’analyse d’impact, l’authentification, les previews finales et le parcours de production. Une création via CLI, API ou redeploy n’économise aucune unité en soi. Vérifier la cause, le SHA, le projet et la cible avant toute relance. Les options de concurrence payantes et l’Ignored Build Step ne résolvent pas le quota Hobby. [Déploiement depuis une CI externe](https://vercel.com/docs/git/external-pipelines) · [Gestion des builds](https://vercel.com/docs/builds/managing-builds)

## Rejouer la vérification locale

- Installer depuis la racine avec `npm ci`. Vérifier les liens avec `npm ls --workspaces --depth=0 --omit=dev`. Les deux applications doivent résoudre `@okado/billing-offers`. Les workspaces d’outillage et SQL doivent rester des feuilles sans consommateur applicatif.
- Dans une copie temporaire, tester `.vercelignore` avec la syntaxe gitignore. Le manifeste SQL doit rester inclus, alors que `supabase/migrations/`, `supabase/rollback/` et `supabase/config.toml` restent exclus. Rejouer `npm ci` sur les seuls manifests et le lockfile pour vérifier la résolution sans le contenu documentaire et SQL.
- Sur un dépôt de simulation, utiliser `turbo query affected --packages --base <base> --head <candidat>` avec Turborepo 2.11.19. Le dépôt de simulation fixe `packageManager` à npm et traite les chemins hors workspaces comme globaux, suivant la règle Vercel. Rejouer les diffs historiques et un merge non fast-forward. Cette simulation vérifie le graphe npm et les résolutions du lockfile. La classification Vercel et son effet réel se vérifient ensuite par SHA sur les livraisons ordinaires. [Règles des monorepos Vercel](https://vercel.com/docs/monorepos#skipping-unaffected-projects) · [Analyse du lockfile](https://vercel.com/changelog/lockfile-aware-deployment-skipping-for-monorepos)
- Sur le checkout complet, exécuter `npm run verify:source`, `npm run lint`, `npm run build:web`, `npm run build:landing`, `npm run test:analytics-consent -w @okado/web-app` et `npm run test:crm-contacts-sql -w @okado/web-app`. Utiliser le Quality Gate GitHub de la PR pour couvrir aussi les tests PostgreSQL concurrents, les suites navigateur et les contrôles visuels.

## Contrôle après fusion autorisée

- Vérifier les deux Quality Gates, les fichiers de contexte de build et les deux previews du commit de configuration. L’ajout de workspaces modifie le manifeste et le lockfile racine. Il peut créer deux previews puis deux déploiements de production à l’introduction.
- Relever les prochains vrais SHA qui touchent séparément le SaaS, la vitrine, les scripts, les tests partagés et une combinaison SaaS + SQL lorsque l’isolation SQL est approuvée. Comparer les diffs avec les entrées Vercel par projet et par SHA, en distinguant le motif natif des autres annulations. Vérifier les previews finales sur le SHA voulu avant la validation propriétaire.
- Comparer sur deux périodes de sept jours les créations par projet et type de changement. Rapporter le nombre de créations hors périmètre et le nombre de pushes pour interpréter les variations. Critère de réussite après isolation SQL : aucune création vitrine sur les livraisons SaaS + SQL dont le diff complet ne touche ni la vitrine, ni une dépendance de production commune, ni un fichier global. Sur scripts et tests racine seuls, attendre zéro création et le Quality Gate complet.
- Si une entrée réellement nécessaire est ignorée, suspendre toute nouvelle livraison liée au changement et rétablir les manifests et exceptions modifiés via une PR de revert. Conserver les preuves du SHA et des projets affectés pour corriger la frontière avant de reprendre.
