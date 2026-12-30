"use client";

import { useEffect } from "react";

// The only saved values are the scroll offset and ordinal in the visible list.
export function ContactsScrollMemory() {
  useEffect(() => {
    const key="okado-contacts-scroll-1091";
    const main=document.querySelector("main");
    const container=main && ["auto","scroll"].includes(getComputedStyle(main).overflowY) ? main : null;
    const links=()=>Array.from(document.querySelectorAll<HTMLAnchorElement>("a[data-contact-link]"))
      .filter(link=>link.getClientRects().length>0);
    try {
      const position=sessionStorage.getItem(key);
      sessionStorage.removeItem(key);
      if (position && /^\d+:[0-9]+$/.test(position)) {
        const [offset,index]=position.split(":").map(Number);
        requestAnimationFrame(()=>{
          links()[index]?.focus({preventScroll:true});
          if(container) container.scrollTop=offset;
          else window.scrollTo(0,offset);
        });
      }
    } catch { /* Optional UX when storage is unavailable. */ }
    const remember=(event:MouseEvent) => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || !(event.target instanceof Element)) return;
      const link=event.target.closest<HTMLAnchorElement>("a[data-contact-link]");
      if (!link) return;
      const index=links().indexOf(link);
      if (index<0) return;
      try { sessionStorage.setItem(key,`${Math.max(0,Math.round(container?.scrollTop ?? window.scrollY))}:${index}`); } catch { /* Optional UX only. */ }
    };
    document.addEventListener("click",remember);
    return ()=>document.removeEventListener("click",remember);
  },[]);
  return null;
}
