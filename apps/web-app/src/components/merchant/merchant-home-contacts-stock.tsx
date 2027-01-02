"use client";

import { useCallback, useEffect, useState } from "react";
import { useMerchantHomeContactsVisibility } from "./merchant-home-contacts-visibility";
import { useMerchantHomeContactsLive, type ContactsHomeStockWatch } from "./merchant-home-contacts-live";
import { Indicator } from "./merchant-home-indicator";
import type { ContactsHomeStock, ContactsHomeStockRefresh } from "@/lib/contacts-home-indicators-server";

const number = new Intl.NumberFormat("fr-FR");
const delays = [1000, 3000];

export function MerchantHomeContactsStock({ initial, refresh, watch }: { initial: ContactsHomeStock; refresh?: ContactsHomeStockRefresh; watch?: ContactsHomeStockWatch }) {
  const [snapshot, setSnapshot] = useState<{ initial: ContactsHomeStock; stock: ContactsHomeStock | null; exhausted: boolean; confirmedVersion?: string }>();
  const setSeriesVisible = useMerchantHomeContactsVisibility()?.setSeriesVisible;
  const current = snapshot?.initial === initial ? snapshot : null;
  const stock = current ? current.stock : initial;

  const update = useCallback((stock: ContactsHomeStock | null, seriesValid: boolean, exhausted: boolean, confirmedVersion?: string) => {
    setSeriesVisible?.(seriesValid);
    setSnapshot({ initial, stock, exhausted, confirmedVersion });
  }, [initial, setSeriesVisible]);
  useMerchantHomeContactsLive(watch, initial, update);

  useEffect(() => {
    if (watch || initial.totalStatus !== "updating" || !refresh) return;
    const readStock = refresh;
    const started = Date.now();
    let disposed = false;
    let inFlight = false;
    let finished = false;
    let attempt = 0;
    let timer: ReturnType<typeof setTimeout>;
    const visible = () => document.visibilityState === "visible";

    function schedule() {
      clearTimeout(timer);
      if (disposed || finished || inFlight || !visible()) return;
      timer = setTimeout(async () => {
        if (disposed || !visible()) return;
        const canRetry = ++attempt < delays.length;
        inFlight = true;
        try {
          const next = await readStock();
          if (disposed) return;
          const updating = next?.stock.totalStatus === "updating";
          update(next?.stock ?? null, next?.seriesValid === true, updating && !canRetry);
          finished = !updating || !canRetry;
        } catch {
          if (disposed) return;
          update({ state: "unavailable", total: null }, false, !canRetry);
          finished = !canRetry;
        } finally {
          inFlight = false;
          schedule();
        }
      }, Math.max(0, started + delays[attempt] - Date.now()));
    }
    document.addEventListener("visibilitychange", schedule);
    schedule();
    return () => {
      disposed = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", schedule);
    };
  }, [initial, refresh, update, watch]);

  if (!stock || stock.state === "absent") return null;
  const value = current?.exhausted ? "Temporairement indisponible"
    : stock.totalStatus === "updating" ? "Mise à jour en cours"
    : stock.total !== null ? number.format(stock.total)
    : stock.state === "partial" ? "Données partielles" : "Données indisponibles";
  const note = stock.total !== null
    ? stock.totalScope === "game" ? "Jeux" : stock.totalScope === "standard" ? "Jeux et ajouts manuels" : "Actuellement"
    : stock.totalStatus !== "updating" && stock.state === "partial" ? "Historique non couvert intégralement" : undefined;
  const indicator = <Indicator label="Contacts" value={value} note={note} href="/contacts" announce />;
  if (process.env.NODE_ENV !== "development" || !watch) return indicator;
  return <div data-r10-stock-version={current ? current.confirmedVersion : watch.revision}>{indicator}</div>;
}
