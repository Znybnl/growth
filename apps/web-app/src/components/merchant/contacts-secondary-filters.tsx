"use client";

import { useId,useState,type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ContactsSecondaryFilters({children,active}:{children:ReactNode;active:boolean}) {
  const [expanded,setExpanded]=useState(false);
  const id=useId();
  return <>
    <Button type="button" variant="outline" className="col-span-full justify-between @min-[680px]:hidden" aria-expanded={expanded} aria-controls={id}
      onClick={()=>setExpanded(value=>!value)}>
      Filtres et tri{active ? " · actifs" : ""}<ChevronDown size={16} aria-hidden="true" />
    </Button>
    <fieldset id={id} className={`${expanded?"grid":"hidden"} col-span-full min-w-0 grid-cols-2 gap-2 @min-[680px]:grid @min-[680px]:grid-cols-3 @min-[840px]:col-span-1`}>
      <legend className="sr-only">Filtres et tri</legend>
      {children}
    </fieldset>
  </>;
}
