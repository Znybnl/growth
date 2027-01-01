import "server-only";

export function isContactsPilot(locationId?: string | null) {
  return process.env.OKADO_CRM_UI_ENABLED === "pilot" ||
    (process.env.OKADO_CRM_UI_ENABLED === "rollout" && Boolean(locationId) &&
      locationId === process.env.OKADO_CONTACTS_PILOT_LOCATION_ID &&
      process.env.OKADO_CONTACTS_PROJECTED_READ_ENABLED === "true" &&
      process.env.OKADO_CONTACTS_PILOT_HISTORY_ENABLED === "true");
}

export function isContactsHistoryPilot(locationId?: string | null) {
  return isContactsPilot(locationId) && process.env.OKADO_CONTACTS_PILOT_HISTORY_ENABLED === "true";
}

export function isContactsRollout(locationId?: string | null) {
  return process.env.OKADO_CRM_UI_ENABLED === "rollout" && !isContactsPilot(locationId);
}

export function contactsSiteEnabled(locationId: string | null | undefined) {
  return Boolean(locationId && (
    process.env.OKADO_CRM_UI_ENABLED === "true" || isContactsRollout(locationId) ||
    (isContactsPilot(locationId) && process.env.OKADO_CONTACTS_PROJECTED_READ_ENABLED === "true" &&
      process.env.OKADO_CONTACTS_PILOT_LOCATION_ID === locationId)
  ));
}
