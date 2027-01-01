import Link from "next/link";
import { ArrowRight } from "lucide-react";

export function Indicator({ label, value, note, href, announce = false }: { label: string; value: string; note?: string; href: string; announce?: boolean }) {
  return <Link href={href} prefetch={false}
    className="group block min-w-0 rounded px-1 py-1 text-carbon focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aubergine">
    <strong aria-live={announce ? "polite" : undefined} className={(value.length > 10 ? "text-base" : "text-[28px]") + " block break-words leading-tight tracking-tight tabular-nums"}>{value}</strong>
    <span className="mt-0.5 block text-sm font-semibold leading-tight group-hover:underline">
      {label}{"\u00a0"}<ArrowRight className="inline size-3 text-aubergine" aria-hidden="true" />
    </span>
    {note && <span className="mt-1 block text-xs text-ash">{note}</span>}
  </Link>;
}
