"use client";

import type { ReactNode } from "react";
import { ChevronDown } from "lucide-react";

export function CampaignAppearanceSection({
  id,
  title,
  summary,
  children,
  contentId,
  initialOpen = false,
  open,
  onOpenChange,
}: {
  id: string;
  title: string;
  summary: ReactNode;
  children: ReactNode;
  contentId?: string;
  initialOpen?: boolean;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}) {
  return (
    <details id={id} open={open ?? (initialOpen || undefined)} onToggle={onOpenChange ? (event) => onOpenChange(event.currentTarget.open) : undefined} className="wizard-appearance-anchor group rounded-[16px] border border-[#e2e8f0] bg-white">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 rounded-[16px] px-4 py-3 text-sm font-semibold text-[#182033] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-aubergine [&::-webkit-details-marker]:hidden">
        <span className="min-w-0">
          <span className="block">{title}</span>
          <span className="mt-0.5 block min-w-0 text-xs font-normal text-[#526078] group-open:hidden">{summary}</span>
        </span>
        <ChevronDown className="size-4 shrink-0 text-[#526078] transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
      <div id={contentId} className="border-t border-[#e2e8f0] p-4">
        {children}
      </div>
    </details>
  );
}
