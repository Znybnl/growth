export const contactMarketingLabels = {
  allowed: "Acceptés",
  not_allowed: "Refusés",
  unknown: "Sans accord",
};

export const contactMarketingOrigins = {
  game: "Jeu",
  loyalty: "Fidélité",
  crm: "Contact",
};

export function contactMarketingStatus(value) {
  if (value === "allowed") return "allowed";
  if (value === "opposed" || value === "not_allowed") return "not_allowed";
  return "unknown";
}

export function contactMarketingOrigin(value) {
  return typeof value === "string" && Object.hasOwn(contactMarketingOrigins, value)
    ? contactMarketingOrigins[value] : "";
}
