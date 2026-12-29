import { parseContactsQuery } from "@/lib/contacts-query.mjs";
import { CONTACTS_EXPORT_MAX_ROWS, serializeContactsCsv } from "@/lib/contacts-export.mjs";
import { listContacts } from "@/lib/contacts-repository";

export async function GET(request: Request) {
  let query;
  try { query = parseContactsQuery(new URL(request.url).searchParams); }
  catch { return new Response("Paramètres invalides", { status: 400 }); }
  const data = await listContacts({ ...query, page: 1, perPage: CONTACTS_EXPORT_MAX_ROWS + 1 }, { manage: true });
  if (!data) return new Response("Indisponible", { status: 404, headers: { "Cache-Control": "no-store" } });
  if (data.total > CONTACTS_EXPORT_MAX_ROWS) return new Response("Affinez les filtres pour exporter au maximum 1 000 contacts.", { status: 413, headers: { "Cache-Control": "no-store" } });
  return new Response(serializeContactsCsv(data.rows), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="contacts.csv"', "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
}
