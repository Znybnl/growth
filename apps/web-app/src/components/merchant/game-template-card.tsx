import type { ReactNode } from "react";
import { Check } from "lucide-react";

export function GameTemplateCard({ label, description, selected, onSelect, children, variant = "standard" }: {
  label: string; description: string; selected: boolean; onSelect: () => void; children: ReactNode;
  variant?: "standard" | "portrait";
}) {
  if (variant === "portrait") {
    return (
      <button
        type="button"
        aria-pressed={selected}
        onClick={onSelect}
        data-testid="game-template-card"
        className={`group flex w-full max-w-[12rem] min-w-0 justify-self-center flex-col overflow-hidden rounded-2xl border bg-white text-left transition hover:border-aubergine/60 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aubergine ${selected ? "border-aubergine ring-2 ring-aubergine/20" : "border-border"}`}
      >
        <div data-testid="game-template-art" aria-hidden="true" className="relative isolate aspect-[9/16] w-full shrink-0 overflow-hidden bg-[#f7f5f2]">
          {children}
          {selected ? (
            <span data-testid="template-card-selection-check" className="absolute right-2 top-2 z-30 grid size-7 place-items-center rounded-full bg-aubergine text-white shadow-md">
              <Check className="size-4" strokeWidth={2.75} />
            </span>
          ) : null}
        </div>
        <span className="block min-h-11 w-full px-3 py-2 text-center text-sm font-semibold leading-5 text-carbon">{label}</span>
        <span className="sr-only">{description}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      data-testid="game-template-card"
      className={`group flex min-w-0 flex-col overflow-hidden rounded-2xl border bg-white text-left transition hover:border-aubergine/60 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-aubergine ${selected ? "border-aubergine ring-2 ring-aubergine/20" : "border-border"}`}
    >
      <div data-testid="game-template-art" aria-hidden="true" className="relative isolate aspect-[9/16] max-h-[22rem] w-full shrink-0 overflow-hidden">
        {children}
        {selected ? (
          <span data-testid="template-card-selection-check" className="absolute right-2 top-2 z-30 grid size-7 place-items-center rounded-full bg-aubergine text-white shadow-md">
            <Check className="size-4" strokeWidth={2.75} />
          </span>
        ) : null}
      </div>
      <span className="block min-h-11 w-full px-3 py-2 text-center text-sm font-semibold leading-5 text-carbon">{label}</span>
      <span className="sr-only">{description}</span>
    </button>
  );
}
