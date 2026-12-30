"use client";

import { useId,useState,type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ContactsSecondaryFilters({children,active}:{children:ReactNode;active:boolean}) {
  const [expanded,setExpanded]=useState(false);
  const id=useId();
  return <>
    <Button type="button" className="justify-between xl:hidden" aria-expanded={expanded} aria-controls={id}
      onClick={()=>setExpanded(value=>!value)}>
      Filtres et tri{active ? " · actifs" : ""}<ChevronDown size={16} aria-hidden="true" />
    </Button>
    <fieldset id={id} className={`${expanded?"grid":"hidden"} gap-3 sm:grid-cols-3 xl:contents`}>
      <legend className="sr-only">Filtres et tri</legend>
      {children}
    </fieldset>
  </>;
}
