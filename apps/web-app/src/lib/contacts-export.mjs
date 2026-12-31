import { encodeCsvCell } from "./csv-cell.mjs";

// This serializer does not authorize or fetch contacts. Its caller must enforce
// the server-side capability, scope, establishment and feature flag first.
export const CONTACTS_EXPORT_MAX_ROWS = 1000;

export function serializeContactsCsv(rows) {
  if (!Array.isArray(rows) || rows.length > CONTACTS_EXPORT_MAX_ROWS) throw new RangeError("Export trop volumineux");
  const columns = ["email", "source", "marketing", "createdAt"];
  const header = ["Adresse e-mail", "Source", "État marketing", "Date de création"];
  const lines = rows.map(row => {
    if (!row || typeof row !== "object") throw new TypeError("Contact invalide");
    return columns.map(key => encodeCsvCell(row[key])).join(",");
  });
  return "\uFEFF" + [header.map(encodeCsvCell).join(","), ...lines].join("\r\n") + "\r\n";
}

/** Grouped read-only export; a caller must authorize every source first. */
export function serializeUnifiedContactsCsv(rows) {
  if (!Array.isArray(rows) || rows.length > CONTACTS_EXPORT_MAX_ROWS) throw new RangeError("Export trop volumineux");
  const header = ["Prénom", "Adresse e-mail", "Participations liées", "Gains", "Première participation", "Dernière participation liée", "Sources", "Préférence connue"];
  const lines=rows.map(row=>{
    if (!row || typeof row !== "object") throw new TypeError("Contact invalide");
    return [row.firstName,row.email,row.participations,row.prizeSources,row.firstParticipationAt,row.lastParticipationAt,
      Array.isArray(row.sourceTypes)?row.sourceTypes.join(" / "):"",row.marketing === "opposed" ? "Opposition sur une source" : row.marketing === "not_allowed" ? "Refus ou retrait sur une source" : "Non renseigné"].map(encodeCsvCell).join(",");
  });
  return "\uFEFF" + [header.map(encodeCsvCell).join(","),...lines].join("\r\n") + "\r\n";
}
