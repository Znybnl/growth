"use client";

import { useEffect, useState } from "react";
import { Indicator } from "./merchant-home-indicator";
import type { ContactsHomeStock, ContactsHomeStockRefresh } from "@/lib/contacts-home-indicators-server";

const number = new Intl.NumberFormat("fr-FR");
const delays = [1000, 3000];

export function MerchantHomeContactsStock({ initial, refresh }: { initial: ContactsHomeStock; refresh?: ContactsHomeStockRefresh }) {
  const [snapshot, setSnapshot] = useState<{ initial: ContactsHomeStock; stock: ContactsHomeStock | null; exhausted: boolean }>();
  const current = snapshot?.initial === initial ? snapshot : null;
  const stock = current ? current.stock : initial;

  useEffect(() => {
    if (initial.totalStatus !== "updating" || !refresh) return;
    const readStock = refresh;
    const started = Date.now();
    let disposed = false;
    let timer: ReturnType<typeof setTimeout>;
    function schedule(attempt: number) {
      const canRetry = attempt + 1 < delays.length;
      timer = setTimeout(async () => {
        try {
          const next = await readStock();
          if (disposed) return;
          const updating = next?.totalStatus === "updating";
          setSnapshot({ initial, stock: next, exhausted: updating && !canRetry });
          if (updating && canRetry) schedule(attempt + 1);
        } catch {
          if (disposed) return;
          if (canRetry) schedule(attempt + 1);
          else setSnapshot({ initial, stock: { state: "unavailable", total: null }, exhausted: true });
        }
      }, Math.max(0, started + delays[attempt] - Date.now()));
    }
    schedule(0);
    return () => {
      disposed = true;
      clearTimeout(timer);
    };
  }, [initial, refresh]);

  if (!stock || stock.state === "absent") return null;
  const value = current?.exhausted ? "Temporairement indisponible"
    : stock.totalStatus === "updating" ? "Mise à jour en cours"
    : stock.total !== null ? number.format(stock.total)
    : stock.state === "partial" ? "Données partielles" : "Données indisponibles";
  const note = stock.total !== null ? "Actuellement"
    : stock.totalStatus !== "updating" && stock.state === "partial" ? "Historique non couvert intégralement" : undefined;
  return <Indicator label="Contacts" value={value} note={note} href="/contacts" announce />;
}
