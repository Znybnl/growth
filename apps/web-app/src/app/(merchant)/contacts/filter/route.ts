import { assertTrustedMutationRequest } from "@/lib/request-security";
import { getAuthenticatedSession } from "@/lib/auth";
import { contactsSiteEnabled, isContactsPilot } from "@/lib/contacts-pilot-server";
import { resolveContactsContext } from "@/lib/customer-scope-server";
import { parseContactsQuery } from "@/lib/contacts-query.mjs";
import { writeContactsSearch } from "@/lib/contacts-private-state-server";

export async function POST(request:Request) {
  try {
    assertTrustedMutationRequest(request);
    const session = await getAuthenticatedSession();
    if (!contactsSiteEnabled(session?.activeLocationId) || (isContactsPilot() && !await resolveContactsContext("contacts_read"))) {
      return new Response("Indisponible", { status: 404, headers: { "Cache-Control": "no-store" } });
    }
    const length=request.headers.get('content-length');
    if (!length || !/^\d{1,4}$/.test(length) || Number(length)>4096 ||
        !request.headers.get('content-type')?.toLowerCase().startsWith('application/x-www-form-urlencoded')) {
      return new Response('Requête invalide',{status:400,headers:{'Cache-Control':'private, no-store'}});
    }
    const form=await request.formData();
    const values=new URLSearchParams();
    for (const [key,value] of form) {
      if (typeof value !== 'string' || values.has(key)) return new Response('Paramètres invalides',{status:400});
      values.append(key,value);
    }
    const parsed=parseContactsQuery(values);
    await writeContactsSearch(parsed.q);
    const target=new URL('/contacts',request.url);
    target.search=new URLSearchParams({source:parsed.source,marketing:parsed.marketing,sort:parsed.sort}).toString();
    return Response.redirect(target,303);
  } catch { return new Response('Recherche indisponible',{status:400,headers:{'Cache-Control':'private, no-store'}}); }
}
