export const siteNavigation = [
  {
    type: "group",
    label: "Fonctionnalités",
    links: [
      { label: "Toutes les fonctionnalités", href: "/fonctionnalites" },
      { label: "Roue de la fortune", href: "/roue-de-la-fortune" },
      { label: "Ticket à gratter", href: "/ticket-a-gratter" },
      { label: "Modèles", href: "/#modeles" },
      { label: "Affiches et QR codes", href: "/affiches-qr-code" },
      { label: "Suivi des performances", href: "/#suivi" },
    ],
  },
  {
    type: "link",
    label: "Comment ça marche",
    href: "/#fonctionnement",
  },
  {
    type: "group",
    label: "Votre métier",
    links: [
      { label: "Restaurants et cafés", href: "/restaurants" },
      { label: "Beauté et bien-être", href: "/instituts-beaute" },
      { label: "Boutiques et commerces", href: "/boutiques-commerces" },
      { label: "Fleuristes", href: "/fleuristes" },
      { label: "Agences de voyage", href: "/agences-voyages" },
    ],
  },
  {
    type: "link",
    label: "Tarifs",
    href: "/#tarifs",
  },
] as const;
