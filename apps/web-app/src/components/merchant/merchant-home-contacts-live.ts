"use client";

import { useEffect } from "react";
import type { ContactsHomeStock } from "@/lib/contacts-home-indicators-server";

export type ContactsHomeStockWatchResult =
  | { kind: "closed"; seriesConfirmed: false }
  | { kind: "unchanged" | "updating"; seriesConfirmed: boolean }
  | { kind: "current"; total: number; stockVersion?: string; seriesConfirmed: boolean };

export type ContactsHomeStockWatch = {
  revision: string;
  read: (revision: string) => Promise<ContactsHomeStockWatchResult>;
};

type Update = (stock: ContactsHomeStock | null, seriesValid: boolean, exhausted: boolean) => void;

export const contactsHomeRefreshMs = 3000;
export const contactsHomeJitterMs = 250;
const focusCooldownMs = 750;

export function useMerchantHomeContactsLive(watch: ContactsHomeStockWatch | undefined, initial: ContactsHomeStock, update: Update) {
  useEffect(() => {
    if (!watch) return;
    const { read } = watch;
    let revision = watch.revision;
    let certifiedStock = initial;
    let timer: ReturnType<typeof setTimeout>;
    let disposed = false;
    let closed = false;
    let inFlight = false;
    let urgent = false;
    let lastStarted = -Infinity;
    let generation = 0;
    let failures = 0;
    let pending = 0;

    const visible = () => document.visibilityState === "visible";
    const elapsed = () => performance.now() - lastStarted;
    const cadence = () => contactsHomeRefreshMs + (Math.random() * 2 - 1) * contactsHomeJitterMs;

    function schedule(delay: number) {
      clearTimeout(timer);
      if (!disposed && !closed && visible()) timer = setTimeout(poll, Math.max(0, delay));
    }

    async function poll() {
      if (disposed || closed || inFlight || !visible()) return;
      const startedIn = generation;
      inFlight = true;
      urgent = false;
      lastStarted = performance.now();
      try {
        const result = await read(revision);
        if (disposed || startedIn !== generation || !visible()) return;
        failures = 0;
        if (result.kind === "closed") {
          closed = true;
          update(null, false, false);
          return;
        }
        if (result.kind === "updating") {
          pending++;
          update({ state: "partial", total: null, totalStatus: "updating" }, result.seriesConfirmed, pending >= 2);
          return;
        }
        if (result.kind === "current") {
          certifiedStock = { state: "complete", total: result.total };
          if (result.stockVersion) revision = result.stockVersion;
          else closed = true;
        }
        pending = 0;
        update(certifiedStock, result.seriesConfirmed, false);
      } catch {
        if (disposed || startedIn !== generation || !visible()) return;
        failures++;
        update({ state: "unavailable", total: null }, false, true);
      } finally {
        inFlight = false;
        if (urgent) schedule(focusCooldownMs - elapsed());
        else if (failures < 2) schedule(cadence() * (failures ? 2 : 1) - elapsed());
      }
    }

    function focus() {
      if (!visible() || closed) return;
      if (failures >= 2) failures = 0;
      if (inFlight) return;
      urgent = true;
      schedule(Math.max(0, focusCooldownMs - elapsed()) + Math.random() * contactsHomeJitterMs);
    }

    function visibility() {
      generation++;
      clearTimeout(timer);
      if (!visible() || closed) return;
      if (elapsed() >= contactsHomeRefreshMs) update({ state: "partial", total: null, totalStatus: "updating" }, false, false);
      urgent = true;
      if (!inFlight) focus();
    }

    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("focus", focus);
    schedule(Math.random() * contactsHomeRefreshMs);
    return () => {
      disposed = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("focus", focus);
    };
  }, [watch, initial, update]);
}
