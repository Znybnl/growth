"use client";

import { RotateCcw } from "lucide-react";

type CampaignAdjustmentControlProps = {
  id: string;
  label: string;
  compactLabel?: string;
  help?: string;
  value: number;
  min: number;
  max: number;
  defaultValue: number;
  unit?: string;
  accent?: "aubergine" | "blue";
  onChange: (value: number) => void;
};

const accentClasses = {
  aubergine: {
    range: "accent-aubergine focus-visible:ring-aubergine/35",
    number: "focus-visible:border-aubergine focus-visible:ring-aubergine/25",
    icon: "text-aubergine",
    resetFocus: "focus-visible:ring-aubergine/35",
  },
  blue: {
    range: "accent-[#2f6df6] focus-visible:ring-[#2f6df6]/35",
    number: "focus-visible:border-[#2f6df6] focus-visible:ring-[#2f6df6]/25",
    icon: "text-[#214ccf]",
    resetFocus: "focus-visible:ring-[#2f6df6]/35",
  },
} as const;

function clampValue(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, Math.round(value)));
}

export function CampaignAdjustmentControl({
  id,
  label,
  compactLabel,
  help,
  value,
  min,
  max,
  defaultValue,
  unit = "%",
  accent = "aubergine",
  onChange,
}: CampaignAdjustmentControlProps) {
  const safeValue = clampValue(value, min, max);
  const styles = accentClasses[accent];
  const helpId = `${id}-help`;
  const numberId = `${id}-number`;

  function updateValue(nextValue: number) {
    if (Number.isFinite(nextValue)) onChange(clampValue(nextValue, min, max));
  }

  return (
    <div className="mt-4 max-w-xl">
      <div className="mb-1 flex items-center justify-between gap-3">
        <label htmlFor={id} title={help} className="min-w-0 text-xs font-semibold leading-5 text-carbon sm:text-sm">
          {compactLabel ? <><span className="sm:hidden">{compactLabel}<span className="sr-only">{label.slice(compactLabel.length)}</span></span><span className="hidden sm:inline">{label}</span></> : label}
        </label>
        <div className="flex shrink-0 items-center gap-1.5">
          <label htmlFor={numberId} className="sr-only">{label} {unit === "%" ? "en pourcentage" : `en ${unit}`}</label>
          <input
            id={numberId}
            type="number"
            inputMode="numeric"
            min={min}
            max={max}
            step={1}
            value={safeValue}
            onChange={(event) => updateValue(event.currentTarget.valueAsNumber)}
            aria-describedby={help ? helpId : undefined}
            title={help}
            className={`h-9 w-[4.25rem] rounded-lg border border-border bg-white px-2 text-right text-sm font-semibold text-carbon outline-none focus-visible:ring-2 ${styles.number}`}
          />
          <span aria-hidden="true" className="text-sm font-semibold text-carbon">{unit}</span>
          <button
            type="button"
            disabled={safeValue === defaultValue}
            onClick={() => onChange(defaultValue)}
            aria-label={`Réinitialiser ${label.toLocaleLowerCase("fr-FR")} à ${defaultValue} ${unit}`}
            title={`Réinitialiser à ${defaultValue} ${unit}`}
            className={`inline-flex size-11 shrink-0 items-center justify-center rounded-lg transition hover:bg-soft-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-40 ${styles.icon} ${styles.resetFocus}`}
          >
            <RotateCcw className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={1}
        value={safeValue}
        onChange={(event) => updateValue(event.currentTarget.valueAsNumber)}
        aria-label={label}
        aria-describedby={help ? helpId : undefined}
        title={help}
        className={`w-full cursor-pointer rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 ${styles.range}`}
      />
      {help ? <p id={helpId} className="mt-1 text-xs leading-5 text-ash">{help}</p> : null}
    </div>
  );
}
