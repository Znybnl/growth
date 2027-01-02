import { parseContactsQuery } from "@/lib/contacts-query.mjs";
import { streamUnifiedContactsCsv } from "@/lib/contacts-export.mjs";
import { readHistoricalContacts } from "@/lib/contacts-history-server";
import { readContactsExportSelection } from "@/lib/contacts-private-state-server";

const privateHeaders = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" };

export function GET() {
  return new Response("Indisponible", { status: 404, headers: privateHeaders });
}

export async function POST(request: Request) {
  if (process.env.OKADO_CONTACTS_CSV_EXPORT_ENABLED !== "true") return GET();
  if (request.headers.get("origin") !== new URL(request.url).origin) {
    return new Response("Indisponible", { status: 403, headers: privateHeaders });
  }
  let query;
  try {
    const length = Number(request.headers.get("content-length"));
    if (!Number.isInteger(length) || length < 1 || length > 2500 ||
        !request.headers.get("content-type")?.toLowerCase().startsWith("application/x-www-form-urlencoded")) {
      throw new Error("Invalid selection");
    }
    const form = await request.formData();
    const selection = form.get("selection");
    if (typeof selection !== "string" || form.getAll("selection").length !== 1 || [...form.keys()].length !== 1) {
      throw new Error("Invalid selection");
    }
    const params = await readContactsExportSelection(selection);
    if (!params) throw new Error("Expired selection");
    query = parseContactsQuery(params);
  } catch {
    return new Response("La sélection a expiré. Actualisez Contacts puis relancez l’export.",
      { status: 400, headers: privateHeaders });
  }

  let data;
  try {
    data = await readHistoricalContacts({ ...query, page: 1, perPage: 0 }, { forExport: true });
  } catch {
    return new Response("Export indisponible", { status: 503, headers: privateHeaders });
  }
  if (!data) return GET();
  if (data.partial || !Array.isArray(data.rows) || data.total !== data.rows.length ||
      (data.standardOnly && data.rows.some(row => row.sourceTypes.some(source => source !== "game" && source !== "manual")))) {
    return new Response("Export indisponible. Réessayez dans quelques instants.", { status: 503, headers: privateHeaders });
  }
  return new Response(streamUnifiedContactsCsv(data.rows), { headers: {
    ...privateHeaders,
    "Content-Type": "text/csv; charset=utf-8",
    "Content-Disposition": 'attachment; filename="contacts.csv"',
    "X-Content-Type-Options": "nosniff",
  } });
}
