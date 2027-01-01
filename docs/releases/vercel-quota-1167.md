# Économiser le quota Vercel sur la documentation interne

Issue #1167. Cette proposition modifie le graphe npm du dépôt. Sa mise en service passe par la revue de la PR et une validation Vercel sur les types de changements décrits ci-dessous.

## Réglages vérifiés en lecture seule

| Projet | Racine Vercel | Fichiers extérieurs inclus | Filtrage natif des projets non affectés | Ignored Build Step |
| --- | --- | --- | --- | --- |
| `growth` | `apps/web-app` | Activé | Activé | Automatique |
| `okado-index` | `apps/landing-page` | Activé | Activé | Automatique |

Le filtre natif écarte les déploiements des projets non affectés avant leur comptabilisation. Les fichiers hors des workspaces sont traités comme globaux. Le relevé du 31 décembre a montré 15 commits mêlant SaaS et documentation hors applications avec un déploiement READY de la vitrine pour chacun, ainsi qu’un commit uniquement documentaire avec deux déploiements READY. Pour le SHA SaaS `99f47f6`, Vercel indique un saut natif de la vitrine. [Règles des monorepos Vercel](https://vercel.com/docs/monorepos#skipping-unaffected-projects) · [Effet sur le quota](https://vercel.com/changelog/skipped-monorepo-deployments-no-longer-count-against-limits)

## Frontière des dépendances

| Changement | Traitement |
| --- | --- |
| `apps/web-app/` seul | `growth`. Les scripts, fixtures et tests de cette application appartiennent à son workspace. |
| `apps/landing-page/` seul | `okado-index`. Le blog, le contenu rendu et ses ressources sont des entrées applicatives. |
| `packages/billing-offers/` | Les deux projets. Les deux manifests nomment explicitement `@okado/billing-offers`. |
| `docs/` seul après intégration du workspace | Aucun build Vercel attendu. Les applications n’importent pas ce workspace. La recherche dans leurs sources et leur configuration de build n’a pas identifié de lecture de cette documentation en production. |
| `scripts/`, `supabase/`, `tests/` et `.github/` | Périmètre global conservateur. Les scripts et migrations alimentent les contrôles de contrat et de sécurité, notamment PostgreSQL. GitHub garde le Quality Gate intégral. |
| Fichiers racine et lockfile | Les entrées globales restent globales. Le filtre natif analyse les dépendances du lockfile. Les règles racine d’empaquetage et les scripts de build restent communs. |

Le manifeste privé `docs/package.json` ajoute un workspace sans dépendance ni script. Les applications et leurs dépendances restent inchangées. Le filtre d’empaquetage Vercel inclut ce manifeste et écarte les fichiers de documentation internes. Les documents restent accessibles au checkout GitHub.

Les scripts de maintenance racine et le moteur éditorial restent hors du filtrage spécifique aux documents. Le Markdown publié dans l’application vitrine reste une entrée applicative. Le filtrage ne repose pas sur une extension ni sur un simple diff du dernier commit.

## Validation

- Vérifier l’installation avec le manifeste et sans le contenu de `docs/` dans le checkout de build. Vérifier les dépendances communes et la conservation du manifeste par `.vercelignore`.
- Exécuter lint, build et Quality Gate intégral.
- Après accord, contrôler un changement SaaS seul, un changement vitrine seul, un changement uniquement dans `docs/` et une modification partagée. Vérifier les projets calculés, les statuts GitHub et la présence ou l’absence de déploiements créés pour ces changements.
- Le premier déploiement de cette configuration modifie des fichiers racine. Il peut construire les deux projets. Les économies attendues concernent les changements suivants.

Aucun réglage Vercel supplémentaire n’est requis d’après la lecture du tableau de bord. Conserver les deux bascules natives, les chemins racine, l’inclusion des dépendances externes et le comportement automatique existants. Si un projet affecté est ignoré lors de la validation, annuler cette modification du graphe npm et revérifier les aperçus avant livraison.
