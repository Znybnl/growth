"use client";

import Link, { useLinkStatus } from "next/link";
import { useEffect,type ReactNode } from "react";

const storageKey="okado-contacts-scroll-1091";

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
