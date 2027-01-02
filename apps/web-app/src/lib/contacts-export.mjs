import { encodeCsvCell } from "./csv-cell.mjs";
import { contactMarketingLabels, contactMarketingOrigin, contactMarketingStatus } from "./contacts-marketing.mjs";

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

const sourceLabels = { game: "Jeu", loyalty: "Fidélité", manual: "Ajout manuel", import: "Import" };
const unifiedHeader = [
  "Nom", "Adresse e-mail", "Téléphone", "Sources", "Première collecte", "Dernière activité",
  "Première participation", "Dernière participation", "Participations", "Gains", "E-mails marketing",
  "Date du choix", "Origine du choix",
];
const frenchCsvLine = cells => cells.map(encodeCsvCell).join(";") + "\r\n";

function unifiedContactLine(row) {
  if (!row || typeof row !== "object") throw new TypeError("Contact invalide");
  const latest = row.lastParticipationAt && row.lastParticipationAt > row.lastSourceAt ? row.lastParticipationAt : row.lastSourceAt;
  return frenchCsvLine([
    row.firstName, row.email, row.phone,
    (row.sourceTypes ?? []).map(source => sourceLabels[source] ?? "").filter(Boolean).join(" / "),
    row.firstSourceAt, latest, row.firstParticipationAt, row.lastParticipationAt, row.participations, row.prizeSources,
    contactMarketingLabels[contactMarketingStatus(row.marketing)], row.marketingAt, contactMarketingOrigin(row.marketingSource),
  ]);
}

/** All rows must already belong to one authorized and complete read. */
export function streamUnifiedContactsCsv(rows) {
  if (!Array.isArray(rows)) throw new TypeError("Contacts invalides");
  const encoder = new TextEncoder();
  let next = -1;
  return new ReadableStream({
    pull(controller) {
      if (next === rows.length) return controller.close();
      controller.enqueue(encoder.encode(next < 0 ? "\uFEFF" + frenchCsvLine(unifiedHeader) : unifiedContactLine(rows[next])));
      next += 1;
    },
  });
}

export function serializeUnifiedContactsCsv(rows) {
  if (!Array.isArray(rows)) throw new TypeError("Contacts invalides");
  return "\uFEFF" + frenchCsvLine(unifiedHeader) + rows.map(unifiedContactLine).join("");
}
