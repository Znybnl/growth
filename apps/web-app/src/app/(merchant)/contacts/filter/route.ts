import { assertTrustedMutationRequest } from "@/lib/request-security";
import { measureServerStage } from "@/lib/server-performance";
import { getAuthenticatedMerchantRequest } from "@/lib/auth";
import { contactsSiteEnabled } from "@/lib/contacts-pilot-server";
import { readContactsFilter } from "@/lib/contacts-filter-request";
import { readContactsList } from "@/lib/contacts-list-server";
import { cookies } from "next/headers";
import { CLEAR_CONTACTS_SEARCH_COOKIE, CONTACTS_SEARCH_COOKIE } from "@/lib/contacts-search-cookie";
import { writeContactsSearch } from "@/lib/contacts-private-state-server";

const privateHeaders = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer" };

export function GET() {
  return new Response(null, { status: 303, headers: { ...privateHeaders, Location: "/contacts?search_error=1" } });
}

export function POST(request: Request) {
  return measureServerStage("contacts.filter-response", () => applyFilter(request));
}

async function applyFilter(request: Request) {
  const wantsJson = request.headers.get("accept") === "application/json";
  function redirect(params: URLSearchParams) {
    return new Response(null, { status: 303, headers: { ...privateHeaders, Location: `/contacts?${params}` } });
  }
  function fail(code: "origin" | "invalid" | "unavailable" | "access" | "state", status: number) {
    // Only fixed outcome codes. In particular don't log the rejected header,
    // submitted fields, cookie, database error or the incoming URL.
    if (code !== "access") console.info(JSON.stringify({ event: "okado.contacts.filter", outcome: code }));
    return wantsJson ? Response.json({ code }, { status, headers: privateHeaders })
      : redirect(new URLSearchParams({ search_error: "1" }));
  }

  try { assertTrustedMutationRequest(request); } catch { return fail("origin", 403); }
  let query;
  try { query = await readContactsFilter(request); } catch { return fail("invalid", 400); }
  const viewer = await getAuthenticatedMerchantRequest().catch(() => null);
  async function denied() {
    (await cookies()).set(CONTACTS_SEARCH_COOKIE, "", CLEAR_CONTACTS_SEARCH_COOKIE);
    return fail("access", 404);
  }
  if (!viewer || !contactsSiteEnabled(viewer.session.activeLocationId)) return denied();

  let list;
  try { list = await readContactsList(query, viewer); } catch { return fail("unavailable", 503); }
  if (!list) return denied();
  try { await writeContactsSearch(query.q, viewer.session); } catch { return fail("state", 503); }
  if (wantsJson) return Response.json(list, { headers: privateHeaders });
  return redirect(new URLSearchParams({
    source: query.source, marketing: query.marketing, sort: query.sort,
    page: String(query.page), per_page: String(query.perPage),
  }));
}
