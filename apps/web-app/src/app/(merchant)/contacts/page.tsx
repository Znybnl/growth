import { randomUUID } from "node:crypto";
import { notFound } from "next/navigation";
import { after } from "next/server";
import { ContactsLiveList } from "@/components/merchant/contacts-live-list";
import { getAuthenticatedMerchantRequest } from "@/lib/auth";
import { readContactsList } from "@/lib/contacts-list-server";
import { contactsSiteEnabled, isContactsPilot, isContactsRollout } from "@/lib/contacts-pilot-server";
import { readContactsSearch } from "@/lib/contacts-private-state-server";
import { wakeContactsProjection } from "@/lib/contacts-projection-wake-server";
import { parseContactsQuery } from "@/lib/contacts-query.mjs";
import { measureServerStage } from "@/lib/server-performance";

export const dynamic = "force-dynamic";

export default async function ContactsPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  return measureServerStage("page.contacts", async () => {
    const [viewer, raw] = await Promise.all([getAuthenticatedMerchantRequest(), searchParams]);
    const locationId = viewer?.session.activeLocationId;
    const rollout = isContactsRollout();
    if (!viewer || !contactsSiteEnabled(locationId) || raw.q !== undefined ||
        (rollout && !["owner", "admin", "manager"].includes(viewer.session.user.role ?? ""))) notFound();
    if (rollout && locationId && process.env.OKADO_CONTACTS_ROLLOUT_WORKER_ENABLED === "true") {
      try { after(() => wakeContactsProjection(locationId)); } catch { /* Maintenance can resume the job. */ }
    }
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(raw)) {
      if (key === "search_error" && value === "1") continue;
      for (const item of Array.isArray(value) ? value : value === undefined ? [] : [value]) params.append(key, item);
    }
    let query;
    try { query = parseContactsQuery(params); } catch { notFound(); }
    const search = raw.search_error === "1" ? null : await readContactsSearch(viewer.session).catch(() => null);
    query.q = search ?? "";
    // A fresh server read replaces client state even when Next reconciles the
    // same route after an access or establishment change.
    const readKey = randomUUID();
    let list;
    try { list = await readContactsList(query, viewer); }
    catch {
      return <ContactsLiveList key={readKey} initial={null} query={query} />;
    }
    if (!list && rollout) return <ContactsLiveList key={readKey} initial={null} query={query} />;
    if (!list) notFound();
    if (!rollout && !isContactsPilot() && process.env.OKADO_CONTACTS_PROJECTION_WAKE_ENABLED === "true" && locationId) {
      try { after(() => wakeContactsProjection(locationId)); } catch { /* A later request can retry. */ }
    }
    const editorAction = process.env.OKADO_CONTACTS_PROJECTED_READ_ENABLED === "true" ? "/contacts/create" : undefined;
    const notice = search === null ? "La recherche précédente n’est plus disponible. La liste s’affiche sans texte de recherche." : undefined;
    return <ContactsLiveList key={readKey} initial={list} query={query} notice={notice} editorAction={editorAction} />;
  });
}
