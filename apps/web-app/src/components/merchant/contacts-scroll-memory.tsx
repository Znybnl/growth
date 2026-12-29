"use client";

import { useEffect } from "react";

// Store only the scroll position in this browser tab; no contact data.
export function ContactsScrollMemory() {
  useEffect(() => {
    const key="okado-contacts-scroll-1091";
    const container=document.querySelector("main");
    try {
      const position=sessionStorage.getItem(key);
      sessionStorage.removeItem(key);
      if (position && /^\d+$/.test(position)) requestAnimationFrame(()=>{if(container) container.scrollTop=Number(position); else window.scrollTo(0,Number(position));});
    } catch { /* Optional UX when storage is unavailable. */ }
    const remember=(event:MouseEvent) => {
      if (!(event.target instanceof Element) || !event.target.closest("a[data-contact-link]")) return;
      try { sessionStorage.setItem(key,String(Math.max(0,Math.round(container?.scrollTop ?? window.scrollY)))); } catch { /* Optional UX only. */ }
    };
    document.addEventListener("click",remember);
    return ()=>document.removeEventListener("click",remember);
  },[]);
  return null;
}
