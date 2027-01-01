# R18 — Identité d’expédition

Gains et codes Fidélité utilisent le même constructeur d’en-têtes. Lorsque `OKADO_TRANSACTIONAL_SENDER_ENABLED=true`, l’adresse est `contact@okado.app`, le nom est celui du commerce avec repli `Okado`, et les réponses utilisent `contact@okado.app` par défaut. Les personnalisations existantes Gains conservent leur priorité. La configuration historique reste utilisée lorsque le flag est absent ou désactivé.

## Configuration vérifiée

Le propriétaire a confirmé que le domaine okado.app est vérifié dans Resend, que la clé a les droits d’envoi sur tous les domaines et que l’adresse contact@okado.app est disponible. La configuration Production du projet growth utilise déjà le mode Resend pour Fidélité. La clé d’envoi et l’adresse d’expédition historique sont présentes. Le flag R18 reste absent de Production et désactivé par défaut.

## Recette réelle après autorisation

Sur un jeu puis sur une carte Fidélité de recette, vérifier l’expéditeur affiché et le champ Reply-To dans le message reçu. Demander ensuite un nouveau code et vérifier que ses en-têtes sont identiques à ceux du premier. Pour un jeu muni d’une personnalisation, vérifier que le nom personnalisé est présent et qu’une réponse arrive à l’adresse marchande attendue. Pour les autres messages, vérifier que la réponse arrive à contact@okado.app. Les tests automatisés interceptent tous les envois.
