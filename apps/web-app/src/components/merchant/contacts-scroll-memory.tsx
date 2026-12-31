"use client";

import Link, { useLinkStatus } from "next/link";
import { createContext, useContext, useEffect, useLayoutEffect, type ReactNode } from "react";
import type { HistoryQuery } from "@/lib/contacts-history-server";

const storageKey="okado-contacts-scroll-1091";

export type ContactsVisit = { selectors: string; top: number; time: number };
export const ContactsNavigationContext = createContext<{
  read(): ContactsVisit | undefined;
  remember(visit: ContactsVisit): void;
  forget(): void;
} | null>(null);

export function contactsViewSelectors(query: HistoryQuery) {
  return new URLSearchParams({ source: query.source ?? "all", marketing: query.marketing ?? "all",
    sort: query.sort ?? "recent", page: String(query.page), per_page: String(query.perPage) });
}

export function ContactsAccessLost() {
  const navigation = useContext(ContactsNavigationContext);
  useEffect(() => { navigation?.forget(); }, [navigation]);
  return null;
}

function scrollContainer() {
  const main=document.querySelector("main");
  return main && ["auto","scroll"].includes(getComputedStyle(main).overflowY) ? main : null;
}

export function ContactsRowLink({href,position,className,children}:{href:string;position:number;className:string;children:ReactNode}) {
  function remember() {
    try {
      const offset=Math.max(0,Math.round(scrollContainer()?.scrollTop ?? window.scrollY));
      sessionStorage.setItem(storageKey,`${offset}:${position}`);
    } catch { /* The return fragment is still available. */ }
  }
  return <Link href={href} prefetch={false} data-contact-link={position} className={className} onNavigate={remember}>{children}<PendingContactLink /></Link>;
}

export function ContactsReturnLink({ href }: { href: string }) {
  return <Link href={href} prefetch={false} scroll={false} className="text-sm text-primary hover:underline">
    ← Retour aux contacts<PendingContactLink />
  </Link>;
}

function PendingContactLink() {
  const { pending } = useLinkStatus();
  return pending ? <span role="status" className="ml-1.5 text-xs font-normal text-ash">Chargement…</span> : null;
}

// The only saved values are the scroll offset and ordinal in the visible list.
export function ContactsScrollMemory() {
  useEffect(() => {
    const container=scrollContainer();
    const fragment=location.hash.match(/^#contact-([1-9]\d{0,2})$/)?.[1];
    let saved:string|null=null;
    try {
      saved=sessionStorage.getItem(storageKey);
      sessionStorage.removeItem(storageKey);
    } catch { /* Optional UX when storage is unavailable. */ }
    const [offset,index]=saved && /^\d+:[1-9]\d{0,2}$/.test(saved) ? saved.split(":") : [];
    const target=fragment ?? index;
    if (!target) return;
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      const link=Array.from(document.querySelectorAll<HTMLAnchorElement>(`a[data-contact-link="${target}"]`))
        .find(item=>item.getClientRects().length>0);
      if (!link) return;
      link.focus({preventScroll:offset!==undefined});
      if (offset!==undefined) {
        if(container) container.scrollTop=Number(offset);
        else window.scrollTo({top:Number(offset),behavior:"instant"});
      }
    }));
  },[]);
  return null;
}

export function ContactsVisitMemory({ query }: { query: HistoryQuery }) {
  const navigation = useContext(ContactsNavigationContext);
  const selectors = contactsViewSelectors(query).toString();
  useLayoutEffect(() => {
    if (!navigation) return;
    const container = scrollContainer();
    const scroller = container ?? window;
    const previous = navigation.read();
    const top = () => Math.max(0, Math.round(container?.scrollTop ?? window.scrollY));
    const remember = () => navigation.remember({ selectors, top: top(), time: Date.now() });
    // Only the fresh authorized list mounts this component. The remembered
    // values carry pagination and scroll, never rows or search text.
    const restoreTop = previous?.selectors === selectors ? previous.top : null;
    if (restoreTop === null) remember();
    const frame = requestAnimationFrame(() => {
      if (restoreTop !== null) scroller.scrollTo({ top: restoreTop, behavior: "instant" });
      remember();
    });
    scroller.addEventListener("scroll", remember, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      scroller.removeEventListener("scroll", remember);
    };
  }, [navigation, selectors]);
  return null;
}
