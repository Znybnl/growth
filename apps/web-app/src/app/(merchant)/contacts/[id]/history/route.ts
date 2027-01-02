import { getAuthenticatedMerchantRequest } from "@/lib/auth";
import { measureServerStage } from "@/lib/server-performance";
import { readContactCard, readContactDetail } from "@/lib/contacts-detail-server";
import { contactsHistoryPresentation, readHistoryFilter } from "@/lib/contacts-history-filters";
import { contactsSiteEnabled, isContactsHistoryPilot, isContactsPilot } from "@/lib/contacts-pilot-server";
import { makeContactsDetailVersion, readContactsAnchor } from "@/lib/contacts-private-state-server";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" };
const refuse = (status: number) => new Response(null, { status, headers });

export function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  return measureServerStage("contacts.history-response", () => readHistory(request, params));
}

async function readHistory(request: Request, params: Promise<{ id: string }>) {
  const selectors = new URL(request.url).searchParams;
  for (const [key] of selectors) {
    if (!["page", "event"].includes(key) || selectors.getAll(key).length !== 1) return refuse(400);
  }
  const event = readHistoryFilter(selectors.get("event") ?? undefined);
  const rawPage = selectors.get("page") ?? "1";
  if (!event || !/^[1-9]\d{0,4}$/.test(rawPage)) return refuse(400);
  const page = Number(rawPage), perPage = 25;
  try {
    const viewer = await getAuthenticatedMerchantRequest();
    if (!viewer || !contactsSiteEnabled(viewer.session.activeLocationId)) return refuse(404);
    const anchor = await readContactsAnchor((await params).id, viewer.session);
    const independentOnly = isContactsPilot(viewer.session.activeLocationId) && !isContactsHistoryPilot(viewer.session.activeLocationId);
    if (!anchor || !(independentOnly ? ["crm:", "loyalty:"] : ["legacy:", "crm:", "loyalty:"]).some(prefix => anchor.startsWith(prefix))) return refuse(404);
    if (independentOnly && event === "game") return refuse(404);
    const cardOnly = anchor.startsWith("loyalty:");
    const visible = !cardOnly || event === "all" || event === "loyalty";
    const data = cardOnly ? await readContactCard(viewer, anchor, visible ? page : 1, visible ? perPage : 1)
      : await readContactDetail(viewer, { anchor, q: "", page, perPage, event });
    if (!data?.rows.length || (!cardOnly && !data.detailFilters)) return refuse(404);
    // The table needs the authorized event details, not the underlying row
    // identifiers, email addresses, or anchors of the related facts.
    const history = visible ? contactsHistoryPresentation(data.history) : [];
    const version = await makeContactsDetailVersion(data, viewer.session);
    return Response.json({ history, total: visible ? data.historyTotal : 0, partial: Boolean(data.partial), version }, { headers });
  } catch {
    return refuse(503);
  }
}
