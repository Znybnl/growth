# Mesure d’acquisition cookieless — issue #862

## Résultat

Les deux applications envoient une mesure PostHog limitée sans dépendre du
choix de cookies : pages autorisées, CTA/démos de la vitrine et jalons de début
et de fin d’inscription. Le flux v2 ne crée pas de profil et n’utilise aucun
stockage navigateur. Les routes de jeu public et de retrait sont exclues.

Les UTM `source`, `medium` et `campaign` sont validés avant capture et transmis
sur les CTA autorisés vers l’inscription ou la connexion du SaaS. Les domaines
référents sont normalisés avec une liste fermée. Aucun chemin dynamique, URL
complète, identifiant de compte, coordonnée ou texte libre n’est ajouté aux
propriétés d’événement. Les visiteurs ayant accepté peuvent aussi produire les
événements v1 consentis ; les rapports v1 existants restent filtrés séparément.

La mesure cookieless transmet à PostHog l’IP et l’agent utilisateur au niveau
de la requête. PostHog calcule côté serveur un identifiant à partir de la date
du jour, de l’IP, de l’agent utilisateur et du nom d’hôte. Cet identifiant ne
relie pas les jours ou domaines. Cette limite et l’usage des données techniques
sont ajoutés à l’information publique et au registre des traitements.

## Mise en service PostHog

La documentation PostHog exige aussi **Settings → Project → Web analytics →
Enable cookieless tracking** dans le seul projet Okado **212872 EU**. Le projet
a été vérifié par son identifiant, puis le réglage a été activé depuis
l’interface PostHog le 28 novembre 2026 ; son état actif a été confirmé après
rechargement. Le projet 272039 (Mediatrak) n’a pas été utilisé. La nouvelle
mesure en production commencera avec le déploiement de la version applicative
de cette PR après validation propriétaire.

Référence : [PostHog — cookieless tracking](https://posthog.com/tutorials/cookieless-tracking).

## Retour arrière

Désactiver la mesure client avec `NEXT_PUBLIC_POSTHOG_ENABLED=false`, puis
revenir sur la PR. Le flux v1 consenti reste indépendant. Les événements v2
ignorés par le projet avant son activation ne sont pas rétroactifs.

## Vérifications

- `npm run lint -w @okado/landing-page` : réussi.
- `npm run lint -w @okado/web-app` : réussi, avec quatre avertissements
  `window.location.assign()` déjà présents dans des parcours distincts.
- `npm run test:analytics-consent -w @okado/web-app` : 14/14 réussis.
- `npm run test:analytics-routes -w @okado/web-app` : 2/2 réussis.
- `npm run test:e2e -w @okado/landing-page -- e2e/analytics-consent.spec.ts --project=desktop` : 4/4 réussis.
- `npm run test:e2e -w @okado/web-app -- e2e/analytics-consent.spec.ts --project=chromium` : 3/3 réussis.
- Les scénarios Playwright utilisent la clé publique factice `phc_test` pour afficher la bannière en local ; les appels PostHog sont interceptés.
- `npm run build -w @okado/landing-page` et `npm run build -w @okado/web-app` : réussis.
- `git diff --check` : réussi.

Le réglage PostHog a été activé et vérifié après rechargement dans le projet
212872 EU ; cette activation ne déploie pas le code de la PR.

## Test manuel proposé

1. Sur la vitrine, ouvrir le détail de Gérer les cookies, puis vérifier dans
   PostHog 212872 des événements `trackingVersion=v2` et leurs UTM sûres avant
   tout choix, après refus et après retrait.
2. Accepter, puis vérifier que le flux complémentaire porte
   `trackingVersion=v1` ; retirer ensuite le choix et vérifier l’arrêt du flux
   v1 et la poursuite du flux v2.
3. Arriver avec `utm_source=chatgpt.com` et suivre le CTA Essai gratuit ; seuls
   `utm_source`, `utm_medium` et `utm_campaign` doivent arriver à `/inscription`.
4. Vérifier que les pages de jeu et de retrait ne produisent aucun événement
   v2.
