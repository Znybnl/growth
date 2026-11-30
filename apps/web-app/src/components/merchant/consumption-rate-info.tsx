import { Info } from "lucide-react";

type ConsumptionRateInfoProps = {
  id: string;
  label?: string;
  description?: string;
  align?: "center" | "right";
};

export function ConsumptionRateInfo({
  id,
  label = "À propos du taux de consommation",
  description = "Taux de consommation = lots retirés ÷ lots gagnés × 100. Les lots à stock illimité sont inclus.",
  align = "center",
}: ConsumptionRateInfoProps) {
  return (
    <details className="group relative inline-flex shrink-0 align-middle">
      <summary
        aria-label={label}
        aria-describedby={id}
        className="inline-flex size-6 cursor-pointer list-none items-center justify-center rounded-full text-ash transition hover:text-aubergine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-aubergine/40 [&::-webkit-details-marker]:hidden"
      >
        <Info className="size-4" aria-hidden="true" />
      </summary>
      <span
        id={id}
        role="tooltip"
        className={`pointer-events-none invisible absolute top-full z-30 mt-1 w-64 max-w-[calc(100vw-2rem)] rounded-xl border border-border bg-white p-3 text-left text-xs font-normal normal-case leading-5 text-graphite opacity-0 shadow-lg transition group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100 group-open:visible group-open:opacity-100 ${align === "right" ? "right-0" : "left-1/2 -translate-x-1/2"}`}
      >
        {description}
      </span>
    </details>
  );
}
