import { readLoyaltyDashboard, type LoyaltyDashboardFilter } from "@/lib/loyalty-statistics-server";

export const dynamic = "force-dynamic";
const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const date = /^\d{4}-\d{2}-\d{2}$/;
function validDate(value: string) {
  if (!date.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value;
}
export async function GET(request: Request) {
  const query = new URL(request.url).searchParams;
  const period = query.get("period") ?? "30d";
  const from = query.get("from"), until = query.get("until"), program = query.get("program"), site = query.get("site");
  if (!(["today", "7d", "30d", "month", "custom"] as string[]).includes(period) ||
    (program !== null && !uuid.test(program)) || (site !== null && (!site || site.length > 200)) ||
    (period === "custom" && (!from || !until || !validDate(from) || !validDate(until) || from > until || Date.parse(until) - Date.parse(from) > 365 * 86400000))) {
    return Response.json({ error: "Filtres invalides." }, { status: 400, headers: { "Cache-Control": "no-store" } });
  }
  try {
    const result = await readLoyaltyDashboard({ period, from: period === "custom" ? from : null, until: period === "custom" ? until : null, program, site } as LoyaltyDashboardFilter);
    return result ? Response.json(result, { headers: { "Cache-Control": "no-store" } }) : Response.json({ error: "Accès refusé." }, { status: 403, headers: { "Cache-Control": "no-store" } });
  } catch { return Response.json({ error: "Les statistiques sont momentanément indisponibles." }, { status: 500, headers: { "Cache-Control": "no-store" } }); }
}
