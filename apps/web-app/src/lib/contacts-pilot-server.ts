import "server-only";

export function isContactsPilot() {
  return process.env.OKADO_CRM_UI_ENABLED === "pilot";
}

export function isContactsHistoryPilot() {
  return isContactsPilot() && process.env.OKADO_CONTACTS_PILOT_HISTORY_ENABLED === "true";
}

export function isContactsRollout() {
  return process.env.OKADO_CRM_UI_ENABLED === "rollout";
}

export function contactsSiteEnabled(locationId: string | null | undefined) {
  return Boolean(locationId && (
    process.env.OKADO_CRM_UI_ENABLED === "true" || isContactsRollout() ||
    (isContactsPilot() && process.env.OKADO_CONTACTS_PROJECTED_READ_ENABLED === "true" &&
      process.env.OKADO_CONTACTS_PILOT_LOCATION_ID === locationId)
  ));
}
