# P1-03 — base existante et restauration

Décision du propriétaire : utiliser exclusivement le projet Supabase et la base existants ainsi que les projets Vercel actuels ; aucun second projet ni service payant. Le journal de #1042 est conservé. Son événement et sa révision sont déjà enregistrés dans une transaction PostgreSQL. L'intégration effective de l'effacement et du bridge reste à réaliser et tester dans cette même base ; les prototypes ne sont pas raccordés.

## Invariants de non-régression

La qualification détermine uniquement l'admissibilité au bridge CRM. Un lead non qualifié ou exclu reste inchangé et visible dans les parcours existants : aucune suppression, anonymisation, mise en archive ou occultation ne découle de ce statut. Aucun traitement de masse ne modifie les participations, gains, retraits, consentements historiques ou statistiques. Le journal ne protège que contre la recréation de contacts effectivement effacés dans le cadre d'une procédure distincte et autorisée ; la migration CRM ne déclenche aucun effacement automatique. Une qualification ne vaut jamais consentement marketing.

## Restauration

Avant toute restauration, suspendre toute reprise historique et maintenir les flags CRM désactivés. Après restauration, ne pas reprendre les traitements avant rapprochement documenté des effacements survenus depuis le point restauré, avec les preuves opérationnelles disponibles hors de la sauvegarde restaurée. L'absence de preuve suffisante impose de maintenir la reprise suspendue jusqu'à réconciliation. Aucun acquittement ni réinitialisation automatique ne peut établir la fraîcheur d'un journal restauré avec sa base. Un journal historique exhaustif avant ce dispositif n'a pas été identifié.

## Travaux avant reprise réelle

Raccorder les seuls leads actifs et l'effacement effectif, transactionnellement et sans modifier les faits de jeu ; vérifier les scopes, l'idempotence, les courses et les interruptions avec deux sessions PostgreSQL ; tester la restauration et le refus de reprise lorsque les preuves manquent. L'effacement, l'archivage, le retrait de consentement et l'opposition sont distincts. Aucune présomption de consentement. Autorisation du propriétaire requise avant backfill ou activation CRM.
