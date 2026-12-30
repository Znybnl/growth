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
