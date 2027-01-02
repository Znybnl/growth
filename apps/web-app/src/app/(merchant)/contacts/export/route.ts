import { parseContactsQuery } from "@/lib/contacts-query.mjs";
import { CONTACTS_EXPORT_MAX_ROWS, serializeContactsCsv } from "@/lib/contacts-export.mjs";
import { listContacts } from "@/lib/contacts-repository";
import { isContactsPilot } from "@/lib/contacts-pilot-server";

export async function GET(request: Request) {
  if (isContactsPilot() || process.env.OKADO_CRM_UI_ENABLED === "rollout") return new Response("Indisponible", { status: 404, headers: { "Cache-Control": "no-store" } });
  let query;
  try { const params=new URL(request.url).searchParams;if(params.has("q")) throw new Error("Invalid query");query = parseContactsQuery(params); }
  catch { return new Response("Paramètres invalides", { status: 400 }); }
  if (query.source === "loyalty") return new Response("Indisponible", { status: 404, headers: { "Cache-Control": "no-store" } });
  const data = await listContacts({ ...query, page: 1, perPage: CONTACTS_EXPORT_MAX_ROWS + 1 }, { manage: true });
  if (!data) return new Response("Indisponible", { status: 404, headers: { "Cache-Control": "no-store" } });
  if (data.total > CONTACTS_EXPORT_MAX_ROWS) return new Response("Affinez les filtres pour exporter au maximum 1 000 contacts.", { status: 413, headers: { "Cache-Control": "no-store" } });
  if (data.rows.length !== data.total || data.rows.some(row=>row.source === "loyalty")) return new Response("Export indisponible", { status: 503, headers: { "Cache-Control": "no-store" } });
  return new Response(serializeContactsCsv(data.rows), { headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": 'attachment; filename="contacts.csv"', "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" } });
}
