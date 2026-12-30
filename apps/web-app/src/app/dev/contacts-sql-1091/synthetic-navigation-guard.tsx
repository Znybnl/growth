"use client";
import { useEffect } from "react";

export function SyntheticNavigationGuard() {
  useEffect(()=>{
    const guard=(event:MouseEvent)=>{
      const target=event.target instanceof Element?event.target:null;
      if(target?.closest("#merchant-navigation")) {
        if(target.closest('button[aria-label="Fermer le menu"]')) return;
        event.preventDefault();event.stopPropagation();return;
      }
      const link=target?.closest("a[href]");
      if(!(link instanceof HTMLAnchorElement)) return;
      const url=new URL(link.href,window.location.href);
      if(url.origin!==window.location.origin || !url.pathname.startsWith("/dev/contacts-sql-1091")) event.preventDefault();
    };
    document.addEventListener("click",guard,true);
    return ()=>document.removeEventListener("click",guard,true);
  },[]);
  return null;
}
