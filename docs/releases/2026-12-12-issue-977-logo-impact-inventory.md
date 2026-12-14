# Issue #977 — vérification de l’impact des logos de gain

Vérification en lecture seule effectuée le 12 décembre 2026 sur la base de production associée à la configuration de l’application. Les variables de répétition (`OKADO_REHEARSAL_SUPABASE_*`) ont été exclues. Aucune donnée n’a été modifiée ; seuls des agrégats sont conservés ici.

## Inventaire

- 140 campagnes inventoriées ; 45 ont un `campaigns.logo_url` renseigné.
- 28 campagnes, réparties sur 20 établissements, utilisent un logo WebP du bucket marchand `merchant-images`.
- Les 28 références correspondent à l’origine Supabase configurée, au chemin WebP attendu et à l’établissement propriétaire de chaque campagne.
- Les 28 fichiers ont été lus en mémoire depuis Storage et passés dans la fonction de conversion utilisée par l’e-mail de gain : 28 conversions PNG réussies, 0 échec.
- 21 fichiers source contiennent un canal alpha ; les 21 PNG générés le conservent.
- Les 17 autres campagnes avec un logo n’utilisent pas ce bucket ; elles restent sur le chemin existant et ne sont pas converties par le correctif. 95 campagnes n’ont pas de logo de campagne renseigné.

## Portée et limites

Le traitement ne concerne que les URL dont le chemin pointe vers `merchant-images`. Il vérifie l’origine configurée, la forme du chemin et l’identifiant d’établissement propriétaire avant de lire l’objet. Les logos WebP gérés compatibles sont intégrés comme PNG CID dans l’e-mail ; les données et URL des autres sources gardent leur chemin actuel.

L’inventaire et la conversion couvrent toutes les références actuelles du champ de campagne. Ils ne remplacent pas un envoi de test dans les clients e-mail réellement utilisés ; cette vérification reste manuelle.
