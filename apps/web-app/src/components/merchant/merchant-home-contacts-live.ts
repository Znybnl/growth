"use client";

import { useEffect } from "react";
import { CONTACTS_STOCK_CHANGE_CHANNEL, CONTACTS_STOCK_CHANGE_MESSAGE } from "@/lib/contacts-stock-change";
import type { ContactsHomeStock, ContactsHomeStockCheck } from "@/lib/contacts-home-indicators-server";

export type ContactsHomeStockWatch = {
  revision: string;
  observedAt?: number;
  read: (revision: string) => Promise<ContactsHomeStockCheck>;
};

type Update = (stock: ContactsHomeStock | null, seriesValid: boolean, exhausted: boolean, confirmedVersion?: string) => void;

export const contactsHomeRefreshMs = 60_000;
export const contactsHomeInactivityMs = 5 * 60_000;
const periodicJitterMs = 5_000;
const attentionCooldownMs = 750;
const mutationSettleMs = 500;
const pendingRetryMs = 1_500;
const initialFreshnessMs = 5_000;
const activityEvents = ["pointerdown", "keydown", "wheel"] as const;

export function useMerchantHomeContactsLive(watch: ContactsHomeStockWatch | undefined, initial: ContactsHomeStock, update: Update) {
  useEffect(() => {
    if (!watch) return;
    const { read, observedAt } = watch;
    const active = () => document.visibilityState === "visible" && document.hasFocus();
    const now = () => performance.now();
    const initialAge = observedAt === undefined ? 0 : Math.max(0, Date.now() - observedAt);
    let revision = watch.revision;
    let certifiedStock = initial;
    let timer: ReturnType<typeof setTimeout>;
    let disposed = false;
    let closed = false;
    let foreground = active();
    let readingGeneration: number | null = null;
    let generation = 0;
    let failures = 0;
    let pending = 0;
    let lastActivity = now();
    let lastRead = lastActivity - initialAge;
    let nextPeriodic = lastRead + contactsHomeRefreshMs * (1 + Math.random());
    let queuedRead: { at: number; retryPending: boolean } | null = null;

    const isIdle = () => now() - lastActivity >= contactsHomeInactivityMs;
    const eligible = () => !disposed && !closed && foreground && active() && !isIdle();

    function schedule() {
      clearTimeout(timer);
      if (!eligible() || readingGeneration !== null || failures >= 2) return;
      const next = Math.min(queuedRead?.at ?? Infinity, nextPeriodic);
      timer = setTimeout(poll, Math.max(0, next - now()));
    }

    function enqueue(delay: number, retryPending = true) {
      if (!eligible()) return;
      if (failures >= 2) failures = 0;
      const at = Math.max(now() + delay, lastRead + attentionCooldownMs);
      queuedRead = {
        at: Math.min(queuedRead?.at ?? Infinity, at),
        retryPending: retryPending || queuedRead?.retryPending === true,
      };
      schedule();
    }

    async function poll() {
      if (!eligible() || readingGeneration !== null) return;
      const started = now();
      const requested = queuedRead && queuedRead.at <= started + 1 ? queuedRead : null;
      if (!requested && started < nextPeriodic) return schedule();
      if (requested) queuedRead = null;
      const startedIn = generation;
      readingGeneration = startedIn;
      lastRead = started;
      nextPeriodic = started + contactsHomeRefreshMs + Math.random() * periodicJitterMs;
      try {
        const result = await read(revision);
        if (disposed || startedIn !== generation || !active()) return;
        failures = 0;
        if (result.kind === "closed") {
          closed = true;
          update(null, false, false);
          return;
        }
        if (result.kind === "updating") {
          pending++;
          update({ state: "partial", total: null, totalStatus: "updating" }, result.seriesConfirmed, pending >= 2);
          if (requested?.retryPending) enqueue(pendingRetryMs, false);
          return;
        }
        if (result.kind === "current") {
          certifiedStock = { state: "complete", total: result.total, totalScope: result.totalScope };
          if (result.stockVersion) revision = result.stockVersion;
          else closed = true;
        }
        pending = 0;
        update(certifiedStock, result.seriesConfirmed, false, closed ? undefined : revision);
      } catch {
        if (disposed || startedIn !== generation || !active()) return;
        failures++;
        update({ state: "unavailable", total: null }, false, true);
      } finally {
        readingGeneration = null;
        schedule();
      }
    }

    function suspend() {
      if (foreground) generation++;
      foreground = false;
      clearTimeout(timer);
      queuedRead = null;
    }

    function resume() {
      if (!active()) return suspend();
      if (foreground) return;
      foreground = true;
      lastActivity = now();
      enqueue(0);
    }

    function activity() {
      const idle = isIdle();
      lastActivity = now();
      if (idle) schedule();
    }

    let channel: BroadcastChannel | undefined;
    try {
      if (typeof BroadcastChannel !== "undefined") {
        channel = new BroadcastChannel(CONTACTS_STOCK_CHANGE_CHANNEL);
        channel.onmessage = event => { if (event.data === CONTACTS_STOCK_CHANGE_MESSAGE) enqueue(mutationSettleMs); };
      }
    } catch {
      // Opening the Contacts page still reads the latest proof if the browser blocks broadcast.
    }
    document.addEventListener("visibilitychange", resume);
    window.addEventListener("focus", resume);
    window.addEventListener("blur", suspend);
    window.addEventListener("pagehide", suspend);
    window.addEventListener("pageshow", resume);
    for (const event of activityEvents) window.addEventListener(event, activity, { passive: true });
    if (initialAge >= initialFreshnessMs) enqueue(0);
    else schedule();
    return () => {
      disposed = true;
      suspend();
      channel?.close();
      document.removeEventListener("visibilitychange", resume);
      window.removeEventListener("focus", resume);
      window.removeEventListener("blur", suspend);
      window.removeEventListener("pagehide", suspend);
      window.removeEventListener("pageshow", resume);
      for (const event of activityEvents) window.removeEventListener(event, activity);
    };
  }, [watch, initial, update]);
}
