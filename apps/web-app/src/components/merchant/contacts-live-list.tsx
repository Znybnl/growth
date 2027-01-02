"use client";

import { useContext, useEffect, useRef, useState } from "react";
import type { HistoryQuery } from "@/lib/contacts-history-server";
import type { readContactsList } from "@/lib/contacts-list-server";
import { ContactsNavigationContext, ContactsVisitMemory, contactsViewSelectors } from "./contacts-scroll-memory";
import { ContactsUnifiedView } from "./contacts-unified-view";

type Result = NonNullable<Awaited<ReturnType<typeof readContactsList>>>;

const emptyResult: Result = {
  data: { authorized: false, crmIncomplete: true, historicalIncomplete: true,
    total: 0, uniqueAddresses: 0, sources: 0, participations: 0, rows: [], history: [], historyTotal: 0 },
  canManage: false, canExport: false, canLegacyExport: false,
};

export function ContactsLiveList({ initial, query, notice, basePath = "/contacts", editorAction, synthetic = false }: {
  initial: Result | null; query: HistoryQuery; notice?: string;
  basePath?: string; editorAction?: string; synthetic?: boolean;
}) {
  const navigation = useContext(ContactsNavigationContext);
  const [results, setResults] = useState(initial ?? emptyResult);
  const [applied, setApplied] = useState(query);
  const [draft, setDraft] = useState(query);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(initial ? "" : "La lecture des contacts est momentanément indisponible.");
  const [showNotice, setShowNotice] = useState(Boolean(notice));
  const generation = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const queue = useRef(Promise.resolve());
  const request = useRef<AbortController | null>(null);
  const endpoint = `${basePath}/filter`;

  useEffect(() => () => {
    generation.current += 1;
    if (timer.current !== null) clearTimeout(timer.current);
    request.current?.abort();
  }, []);

  function apply(next: HistoryQuery, delay = 0) {
    const selectors = contactsViewSelectors(next);
    if (!error && next.q === draft.q && selectors.toString() === contactsViewSelectors(draft).toString()) return;
    const sequence = ++generation.current;
    setDraft(next);
    setShowNotice(false);
    setPending(true);
    setError("");
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      // A completed POST can set the private cookie even if its response is
      // no longer wanted. Serialize requests so that the last query wins.
      queue.current = queue.current.then(async () => {
        if (sequence !== generation.current) return;
        const controller = new AbortController();
        request.current = controller;
        const body = new URLSearchParams(selectors);
        body.set("q", next.q);
        try {
          const response = await fetch(endpoint, {
            method: "POST", body, headers: { Accept: "application/json" },
            cache: "no-store", credentials: "same-origin", redirect: "error", referrerPolicy: "no-referrer",
            signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15_000)]),
          });
          if (sequence !== generation.current) return;
          if ([401, 403, 404].includes(response.status)) {
            navigation?.forget();
            setResults({ ...emptyResult, data: { ...emptyResult.data, independentOnly: results.data.independentOnly, standardOnly: results.data.standardOnly } });
            setError("L’accès à cette liste n’est plus disponible. Rechargez la page pour vérifier votre accès.");
            return;
          }
          if (!response.ok) throw new Error("Unavailable");
          const result = await response.json() as Result;
          if (sequence !== generation.current) return;
          setApplied(next);
          setResults(result);
          if (synthetic) selectors.set("live", "1");
          window.history.replaceState(null, "", `${basePath}?${selectors}`);
        } catch {
          if (sequence !== generation.current) return;
          setError("La recherche est momentanément indisponible.");
        } finally {
          if (request.current === controller) request.current = null;
          if (sequence === generation.current) setPending(false);
        }
      });
    }, delay);
  }

  return <>
    {!pending && !error && results.data.authorized && <ContactsVisitMemory query={applied} />}
    <ContactsUnifiedView {...results} query={applied} basePath={basePath}
    filterAction={endpoint} privateSearch editorAction={editorAction} synthetic={synthetic}
    exportPath={synthetic ? `${basePath}/export` : undefined} canCrmExport={!synthetic}
    controls={{
      draft, pending, error, notice: showNotice ? notice : undefined,
      change: (key, value) => apply({ ...draft, [key]: value, page: 1 }, key === "q" && value ? 120 : 0),
      submit: () => apply(error ? draft : { ...draft, page: 1 }),
      reset: () => apply({ q: "", source: "all", marketing: "all", sort: "recent", page: 1, perPage: draft.perPage }),
      page: (page) => apply({ ...draft, page }),
    }} />
  </>;
}
