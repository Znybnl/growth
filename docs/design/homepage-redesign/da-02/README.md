# DA-02 / DA-03 — Header, réassurance et Hero D+

**État :** recette locale terminée ; validation propriétaire attendue sur les issues [#917](https://github.com/Znybnl/growth/issues/917) et [#918](https://github.com/Znybnl/growth/issues/918).
**Intégration :** PR [#909](https://github.com/Znybnl/growth/pull/909), maintenue ouverte et non fusionnée.
**Périmètre :** lot B DA-02 et DA-03 après validation des fondations DA-01. Aucun chantier DA-04 ou ultérieur n’est engagé.

## Arbitrages visuels et fonctionnels

| Chapitre | Décision | Motif et preuve produit |
| --- | --- | --- |
| Header | Réutilisation du Header existant, avec destinations et menu mobile conservés. Le CTA continue d’utiliser `PrimaryButton`, son attribution et son événement. | Aucun parcours de connexion ou d’inscription n’est remplacé. La barre d’essai répétitive est masquée uniquement sur l’accueil, où le CTA et sa réassurance sont déjà présents. À 320 px, le CTA passe sur une ligne en retirant seulement la flèche décorative. |
| H1 | Reprise de la proposition H1 validée dans DA-00 : « Faites jouer vos clients. Donnez-leur envie de revenir. » | Le H1 reste dans le DOM comme un seul titre, avec la seconde phrase mise en couleur. Playfair Display et sa licence OFL sont incluses sous `apps/landing-page/src/assets/fonts/`, dans la racine du projet Vercel. |
| Affiche | Utilisation de l’affiche Maison Botanique déjà approuvée dans la maquette. Son QR reste une illustration statique. | Elle reprend l’exemple marchand existant sans prétendre lancer une participation. Le texte alternatif indique clairement que le QR est une prévisualisation non opérationnelle. |
| Téléphone | Remplacement du visuel portrait trop court par le rendu réel Beauty Pop de 780 × 1688 px dans un cadre 9:19,5. | Le ratio du source et celui rendu par le navigateur sont testés ; `object-fit: contain` préserve les proportions du jeu. |
| Gain | Carte HTML compacte « Gain confirmé — −10 % à la prochaine visite ». | Le gain est visible sur la roue Beauty Pop utilisée dans le Hero. La carte ne couvre pas la roue et n’imite pas un écran de l’application marchande. |
| Réassurance | Copie conservée : « 30 jours gratuits · Sans carte bancaire · Sans engagement », complétée par l’absence d’application côté joueur et le contrôle des lots par le marchand. | Ces repères reprennent les bénéfices et règles déjà approuvés ; aucun avis client ni résultat commercial n’est ajouté. |
| DA-01 | Tokens, grille, états, motifs VIS-01 à VIS-04 et Playfair Display restent limités à l’accueil par `main.okado-dplus`. | Les autres routes gardent leur présentation. Les composants partagés conservent leurs usages existants. |

## Captures

Les captures `reference/` documentent l’accueil avant le lot, pris au commit `0ec3137924fd66684e7515ee911d23c57746dec2`. Le badge Next.js visible en bas à gauche de ces captures est un indicateur de l’environnement de développement.

Les captures `final/` ont été générées par le test Playwright `homepage-da02-da03.spec.ts` après le dernier changement de code et après installation des dépendances verrouillées. Elles montrent les vues d’accueil à 1440, 768, 390 et 320 px, les sections Hero complètes, ainsi que le menu mobile ouvert à 390 px.

| État | Captures |
| --- | --- |
| Avant, 1440 px | [Référence](captures/reference/before-1440.png) |
| Après, vue d’accueil | [1440](captures/final/viewport-1440.png) · [768](captures/final/viewport-768.png) · [390](captures/final/viewport-390.png) · [320](captures/final/viewport-320.png) |
| Après, section Hero complète | [1440](captures/final/hero-1440.png) · [768](captures/final/hero-768.png) · [390](captures/final/hero-390.png) · [320](captures/final/hero-320.png) |
| Après, navigation mobile | [Menu ouvert à 390 px](captures/final/menu-mobile-ouvert-390.png) |

## Recette réalisée

Les vérifications suivantes portent sur le code de ce lot et utilisent Next.js 16.4.6.

| Contrôle | Résultat |
| --- | --- |
| `npm run lint -w @okado/landing-page` | Réussi après les derniers changements. |
| `npm run build -w @okado/landing-page -- --webpack` | Réussi ; 73 routes statiques produites. |
| `e2e/homepage-da02-da03.spec.ts --project=desktop` | 3 réussis : vues responsive à 1920, 1440, 1280, 1024, 768, 390 et 320 px ; absence de débordement ; police, destinations du CTA et ratio du téléphone ; menu clavier et focus ; axe-core à 1440, 390, 320 px et menu ouvert. |
| `e2e/site-refresh.spec.ts --project=desktop` | 4 réussis : galerie et aperçus, parcours de l’accueil, texte et Hero aux dimensions cibles. Les assertions ont été alignées sur les deux visuels et le texte du Hero validé. |
| `e2e/analytics-consent.spec.ts --project=desktop` | 4 réussis : refus, acceptation puis retrait, choix périmé, consentement et UTM autorisées. Le build de cette suite a utilisé une fausse clé locale, sans fichier `.env` ni secret enregistré. |
| `e2e/seo-public-pages.spec.ts --project=desktop` | 7 réussis : canonicals, robots, sitemap, métadonnées, liens internes, articles et rendu. Les domaines analytics externes sont simulés par Playwright afin que la recette ne génère pas d’événements réseau. |
| `e2e/multisector-demo.spec.ts --project=desktop` | 5 réussis, 1 ignoré (parcours tactile réservé au projet mobile). La suite couvre les trois secteurs, les six combinaisons jusqu’à l’e-mail, le changement de secteur, l’historique et le Hero à cinq largeurs. Le test Hero avait gardé une attente de trois images après validation du Hero à deux images ; l’assertion a été corrigée et la suite relancée avec succès. |
| `npm run lint -w @okado/landing-page` après cette correction | Réussi. |

La première tentative SEO a atteint `ERR_INSUFFICIENT_RESOURCES` après un long parcours des routes alors que le build de test envoyait des appels analytics externes. Le test isole maintenant ces domaines ; la relance complète a réussi, 7/7. La suite e2e globale du dépôt n’a pas été présentée comme réussie dans le cadre de ce lot.

Le premier build Preview Vercel a échoué car la police Playfair Display était référencée en dehors de la racine `apps/landing-page`. L’asset licencié a été copié sous `src/assets/fonts` avec sa licence OFL pour rendre la ressource autonome. Le build Preview du commit `90e34db` est prêt à [cette URL](https://okado-index-aimfprjnm-pierrehbrunelle-8100s-projects.vercel.app/). Sa réponse 200 porte `X-Robots-Tag: noindex` et sert le H1 validé. La production publique répond en 200 sans cet en-tête.

L’ajout de `axe-core` est déclaré directement comme dépendance de développement, car le test DA-02/DA-03 l’importe explicitement. L’installation npm a signalé un avis de sévérité élevée ; l’audit n’a pas été désactivé et le suivi de la vulnérabilité existante reste dans l’issue #916.

## Dernière comparaison LCP / CLS

Une comparaison exploratoire a été faite le 5 décembre entre la production publique et la préversion du code applicatif livré dans `873f52e`, avec Chromium/Playwright, sans limitation réseau ou CPU, à 1440 × 900 et 390 × 844. Trois passages par cible ont donné des LCP de 424 à 3 988 ms sur desktop et de 436 à 7 464 ms sur mobile en production ; sur la préversion, de 1 052 à 4 396 ms sur desktop et de 676 à 5 540 ms sur mobile. Les CLS mesurés sont inférieurs à 0,001. Le déploiement `90e34db` contient le même code applicatif ; ce commit ne change que l’assertion E2E du nombre d’images du Hero.

La latence TTFB a varié jusqu’à 4,7 s au fil de la session ; ces mesures ne sont donc pas assez stables pour conclure à une différence de LCP. Ce n’est pas un rapport Lighthouse et aucune absence de régression de performance n’en est déduite. Les valeurs brutes et les paramètres sont consignés dans [l’artefact LCP/CLS](captures/lcp-cls-2026-12-05.json). Les scores Lighthouse 13.6.0 déjà inscrits dans la description de la PR concernent un commit antérieur et ne sont pas attribués à `873f52e`.

## État avant validation propriétaire

- La correction de l’assertion Hero est livrée dans le commit `90e34db`. La suite E2E démonstration et le lint passent localement après cette correction.
- Le [Quality gate #1369](https://github.com/Znybnl/growth/actions/runs/47445407396) du commit `90e34db` a réussi pour les jobs Landing, visuel et PostHog. Il échoue uniquement dans `Verify source and web build`, à l’audit des dépendances de production : l’audit identifie un finding élevé sur `dompurify`, suivi séparément dans [#916](https://github.com/Znybnl/growth/issues/916). L’audit reste actif ; le Quality gate n’est donc pas entièrement vert.
- Le run précédent `873f52e` avait également révélé l’assertion E2E Hero obsolète (trois images attendues, deux réellement présentes). Cette régression de test est corrigée dans `90e34db` et le nouveau job Landing réussit.
- La PR [#909](https://github.com/Znybnl/growth/pull/909) reste ouverte et non fusionnée. Les issues [#917](https://github.com/Znybnl/growth/issues/917) et [#918](https://github.com/Znybnl/growth/issues/918) restent ouvertes pour validation propriétaire. Les issues #910 à #913 restent des évolutions non bloquantes.
- DA-04 et DA-05 sont maintenant intégrés dans la même PR selon les issues #924 et #925 ; leurs choix et preuves sont consignés dans [le compte rendu DA-04/05](../da-04-05/README.md).
- Le test axe-core audite explicitement trois racines séparées — Header, Hero et réassurance — puis relance l’audit lorsque le menu mobile est ouvert. L’assertion vérifie aussi le nombre et l’identité des racines pour éviter qu’un conteneur vide masque un défaut.
- À 320 px, la confirmation du gain du Hero reste entièrement sous le jeu. La fenêtre de consentement conserve ses tailles de texte et tient sous le seuil de hauteur responsive grâce à l’ajustement de rythme vertical.
