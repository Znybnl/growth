# Ressources DA-00 D+

**État :** ressources et maquette complète réunies pour revue propriétaire, 3 décembre 2026. La direction D+, Playfair Display, Inter et les motifs suivent les décisions validées. Consulter le [prototype D+](../mockup-complete/index.html) et le [dossier complet de revue](../README.md).

## Dossiers et manifestes

- `photos/source/` : PNG sources, dont les bases photo et le composite VIS-11 corrigé.
- `photos/optimized/desktop/` et `photos/optimized/mobile/` : dérivés WebP/AVIF des scènes illustratives, contrôlés aux tailles de composition.
- `merchant/` : captures authentiques des interfaces marchandes, vues desktop/mobile, exports d’affiche et états de gains/consentement.
- `demos/` : captures réelles de la démo locale ; e-mail illustré mais non envoyé.
- `photos/contact-sheet-photos.png` et `merchant/contact-sheet-merchant.png` : planches de revue, conservées comme pièces sources, pas utilisées par la page.
- [Manifeste image](asset-manifest.json) : 81 fichiers, dimensions, format, octets, SHA-256 et note de provenance.
- [Provenance et droits](provenance.md) · [méthode de capture et limites](methode-de-capture.md).

## Photos illustratives VIS-10, VIS-11 et VIS-30 à VIS-35

Les personnes, établissements et produits visibles sont illustratifs et générés. Ils ne représentent pas des clients, marchands, offres réelles ou études de cas Okado. Les PNG sources mesurent 1536 × 1024 px. Des variantes WebP et AVIF desktop (1440 × 960) et mobile (960 × 1200) sont documentées dans le manifeste. Le prototype dispose de copies WebP supplémentaires selon les cadrages retenus.

| ID | Alt proposé | Usage / limite |
|---|---|---|
| VIS-10 | « Scène illustrative : une personne travaillant dans un café remet un dessert à une cliente. » | Carte de fidélisation ; personnes et café fictifs. |
| VIS-11 | « Scène illustrative : une cliente tient son téléphone dans une boutique, où s’affiche une vraie capture de la roue Okado. » | Interface produit authentique ; photo/personnes générées. Voir le détail ci-dessous. |
| VIS-30 | « Scène illustrative : un cappuccino et une tartelette servis sur une table de café. » | Lot exemple fictif ; aucun marchand réel. |
| VIS-31 | « Coffret de soin photographié pour la maquette D+, avec un sérum et une crème. » | Image générée et illustrative, sans marque ni attribution à un marchand réel. Source de la composition produit : `mockup-complete/assets/photos/vis-31-final.webp`. Elle remplace l’ancienne scène de serviette remise. |
| VIS-32 | « Scène illustrative : une personne en boutique remet un paquet cadeau à une cliente. » | Boutique et cadeau fictifs. |
| VIS-33 | « Intérieur illustratif d’un café lumineux avec tables, chaises et comptoir. » | Décor généré, sans attribution réelle. |
| VIS-34 | « Intérieur illustratif d’un institut de beauté avec table de soin et serviettes. » | Décor généré, sans attribution réelle. |
| VIS-35 | « Intérieur illustratif d’une boutique indépendante avec étagères et comptoir. » | Décor généré, sans attribution réelle. |

### VIS-11 — composition corrigée

`photos/source/vis-11-boutique-smartphone.png` est la photo générée de base avec téléphone vierge. `demos/boutique-wheel-screen-source-for-vis11.png` fournit les pixels de la vraie capture de roue boutique. Le composite final applique une transformation de perspective et un masque à la capture pour respecter l’écran physique du téléphone ; le contenu et les pixels utiles de l’interface ne sont pas générés. Le coin inférieur droit reste dans le masque du téléphone sur le cadrage mobile. Le QR de la capture est décoratif, pas fonctionnel.

## Captures marchandes VIS-24 à VIS-29

Les images de cette section sont de vraies captures locales de l’application Okado. Elles emploient des fixtures synthétiques : aucune donnée, adresse ou compte de production n’a été utilisé. Les variantes et dimensions précises sont dans le manifeste ; les originaux sont conservés en PNG.

| ID | Fichiers et origine | Contenu / alt proposé |
|---|---|---|
| VIS-24 | `vis-24-dashboard-desktop.png`, `vis-24-dashboard-mobile.png` | Tableau de bord et trois jeux fictifs ; alt : « Tableau de bord Okado de démonstration avec jeux et indicateurs fictifs. » |
| VIS-25 | `vis-25-appearance-step-desktop.png`, `vis-25-appearance-step-mobile.png`, `vis-25-appearance-settings-desktop.png`, `vis-25-appearance-settings-mobile.png`, `vis-25-appearance-step.png` | Étape Apparence, réglages réels et aperçu associé ; alt : « Éditeur Okado réel à l’étape Apparence, avec modèles et aperçu d’un jeu fictif. » |
| VIS-26 | `vis-26-rewards-config-complete-desktop.png`, `vis-26-rewards-config-complete-mobile.png`, `vis-26-rewards-config-list-mobile.png`, `vis-26-rewards-config-validity-mobile.png` | Configuration d’essai complète : cinq lots, probabilités, stocks, coûts et conditions ; alt : « Configuration fictive des lots Okado avec probabilités, stock, coûts et conditions. » |
| VIS-27 | `vis-27-poster-generator-desktop.png`, `vis-27-poster-generator-mobile.png`, `vis-27-poster-export-a4.png`, `vis-27-poster-export-a5.png` | Générateur réel et exports produits par les helpers de l’application ; alt : « Générateur Okado de démonstration et aperçu d’affiche pour un commerce fictif. » |
| VIS-28 | `vis-28-gains-results.png`, `vis-28-gains-results-mobile.png`, `vis-28-gains-results-mobile-pending.png`, `vis-28-gains-results-mobile-redeemed.png` | Gains, statuts, messages de retrait et commandes ; alt : « Gains Okado fictifs avec statuts et commandes de validation. » |
| VIS-29 | `vis-29-contacts-desktop.png`, `vis-29-contacts-mobile.png` | Contacts et consentements synthétiques ; extraits représentatifs, pas une page complète miniaturisée. Alt : « Contacts fictifs avec consentement marketing présent ou absent. » |

Les adresses visibles sont sous `.test`. Les lots et quantités sont fictifs, sans preuve commerciale. La capture complète de contacts mobile de 2405 px est conservée comme source ; la maquette utilise des recadrages plus courts. VIS-29 montre des enregistrements et leur préférence, sans suggérer un CRM indépendant.

### VIS-27 — QR et exports

Les exports A4 (2480 × 3508 px) et A5 (1748 × 2480 px) proviennent des fonctions d’export de production avec une configuration synthétique. Ils portent une URL réservée en `.test` et ne doivent pas être imprimés pour une campagne réelle. Le QR dans l’aperçu de l’interface est un visuel de fixture.

## États de démonstration VIS-15 et VIS-16

Ces captures proviennent de la démo interactive locale. Elles ne représentent ni des participations de clients ni une démonstration de la nouvelle page produit. L’e-mail de gain est un écran simulé, aucun message n’a été envoyé.

| État | Sources | Limite |
|---|---|---|
| Roue restaurant avant participation | `restaurant-wheel-before.png`, `restaurant-wheel-phone-screen.png` | Scénario fictif Le Bistro ; aucune participation réelle. |
| Roue boutique avant participation | `boutique-wheel-before.png`, `boutique-game-phone-screen.png` | Jeu boutique fictif ; écran source utilisé dans VIS-11. |
| Ticket boutique avant participation | `boutique-scratch-before.png`, `boutique-scratch-phone-screen.png` | État visuel initial, pas une transaction. |
| Confirmation avec CTA contextuel | `gain-confirmation-with-contextual-cta.png`, `gain-confirmation-phone.png` | Gain illustratif ; CTA non activé lors de la capture. |
| E-mail de gain simulé | `simulated-gain-email-phone.png`, `simulated-gain-email-screen.png` | Aucune adresse réelle ni envoi ; adresses de test `.test`. |

Le scénario du Hero regroupe Le Bistro, le segment dessert et la confirmation « 1 dessert ». Aucun QR individuel réel n’est fourni.
