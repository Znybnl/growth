import { contactsHistoryPresentation, readHistoryFilter } from "@/lib/contacts-history-filters";
import { parseLoyaltyDetail, readCardAnchor } from "@/lib/contacts-loyalty-card-b2";
import { syntheticDemo1091 } from "@/lib/contacts-pglite-demo-server";

export async function GET(request: Request, { params }: { params: Promise<{id:string}> }) {
  const headers = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" };
  if (process.env.NODE_ENV !== "development") return new Response(null, {status:404,headers});
  const selectors = new URL(request.url).searchParams;
  const event = readHistoryFilter(selectors.get("event") ?? undefined);
  const rawPage = selectors.get("page") ?? "1";
  if (!event || !/^[1-9]\d{0,4}$/.test(rawPage)) return new Response(null, {status:400,headers});
  try {
    const demo = await syntheticDemo1091();
    const anchor = demo.anchor((await params).id);
    if (!anchor) return new Response(null, {status:404,headers});
    const page = Number(rawPage), perPage = 25;
    const card = readCardAnchor(anchor);
    const data = card ? parseLoyaltyDetail(await demo.readCard(card,page,perPage),anchor)?.data
      : await demo.read({ anchor, q: "", page, perPage, event });
    if (!data?.rows.length) return new Response(null, {status:404,headers});
    const visible = !card || event === "all" || event === "loyalty";
    return Response.json({
      history: visible ? contactsHistoryPresentation(data.history) : [],
      total: visible ? data.historyTotal : 0, partial: Boolean(data.partial),
    }, {headers:{...headers,ETag:'"synthetic-fixture"'}});
  } catch {
    return new Response(null, {status:503,headers});
  }
}
