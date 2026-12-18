"use client";

import { useId, useState } from "react";
import { RotateCcw } from "lucide-react";

type CampaignColorControlProps = {
  id?: string;
  label?: string;
  pickerLabel?: string;
  value: string;
  onChange?: (event: { target: { value: string } }) => void;
  onValueChange?: (value: string) => void;
  disabled?: boolean;
  accent?: "aubergine" | "blue";
  resetValue?: string;
  onReset?: () => void;
  className?: string;
  "aria-label"?: string;
};

function normalizeHex(value: string) {
  const candidate = value.trim().replace(/^#/, "");
  if (/^[\da-f]{3}$/i.test(candidate)) {
    return `#${candidate.split("").map((part) => part + part).join("")}`.toLowerCase();
  }
  return /^[\da-f]{6}$/i.test(candidate) ? `#${candidate}`.toLowerCase() : null;
}

export function CampaignColorControl({
  id, label, pickerLabel, value, onChange, onValueChange, disabled = false, accent = "aubergine", resetValue, onReset,
  "aria-label": ariaLabel,
}: CampaignColorControlProps) {
  const generatedId = useId();
  const controlId = id ?? generatedId;
  const displayLabel = label ?? ariaLabel ?? "Couleur";
  const [hexDraft, setHexDraft] = useState(value.toUpperCase());
  const [invalid, setInvalid] = useState(false);
  const [lastValue, setLastValue] = useState(value);
  const color = normalizeHex(value) ?? "#000000";
  const emit = (next: string) => {
    onValueChange?.(next);
    onChange?.({ target: { value: next } });
  };
  if (value !== lastValue) {
    setLastValue(value);
    setHexDraft(value.toUpperCase());
    setInvalid(false);
  }

  function commitHex() {
    const next = normalizeHex(hexDraft);
    if (!next) {
      setInvalid(true);
      return;
    }
    setInvalid(false);
    setHexDraft(next.toUpperCase());
    if (next !== color) emit(next);
  }

  const focusColor = accent === "blue" ? "focus-visible:ring-[#2f6df6]/35" : "focus-visible:ring-aubergine/35";

  return (
    <div className="min-w-0">
      {label ? <label htmlFor={`${controlId}-hex`} className="mb-2 block text-sm font-semibold text-[#182033]">{label}</label> : null}
      <div className={`flex h-11 w-full max-w-[190px] min-w-0 items-center gap-2 rounded-[var(--okado-radius-control)] border bg-white px-2 transition focus-within:ring-2 ${invalid ? "border-red-500 focus-within:ring-red-500/25" : `border-[#dbe3ed] ${accent === "blue" ? "focus-within:ring-[#2f6df6]/25" : "focus-within:ring-aubergine/25"}`}`}>
        <input
          id={`${controlId}-picker`}
          type="color"
          value={color}
          disabled={disabled}
          onChange={(event) => { setHexDraft(event.target.value.toUpperCase()); setInvalid(false); emit(event.target.value); }}
          aria-label={pickerLabel ?? (label ? `Choisir ${label.toLocaleLowerCase("fr-FR")}` : ariaLabel ?? "Choisir la couleur")}
          className={`size-8 shrink-0 cursor-pointer rounded-[8px] border border-[#dbe3ed] bg-white p-1 disabled:cursor-not-allowed disabled:opacity-55 ${focusColor}`}
        />
        <input
          id={`${controlId}-hex`}
          type="text"
          value={hexDraft}
          disabled={disabled}
          onChange={(event) => { setHexDraft(event.target.value); setInvalid(false); }}
          onBlur={commitHex}
          onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); commitHex(); event.currentTarget.blur(); } }}
          aria-label={`${displayLabel}, code HEX`}
          aria-invalid={invalid}
          aria-describedby={invalid ? `${controlId}-error` : undefined}
          maxLength={7}
          className={`okado-color-hex h-9 min-w-0 flex-1 border-0 bg-transparent px-1 font-mono text-sm text-[#182033] outline-none focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-55`}
        />
        {onReset && resetValue ? (
          <button type="button" onClick={onReset} disabled={disabled || color === resetValue.toLowerCase()} aria-label={`Réinitialiser ${displayLabel.toLocaleLowerCase("fr-FR")}`} title="Réinitialiser" className={`inline-flex size-9 shrink-0 items-center justify-center rounded-[8px] text-[#526078] hover:bg-[#f7f9fc] focus-visible:outline-none focus-visible:ring-2 ${focusColor} disabled:cursor-not-allowed disabled:opacity-40`}>
            <RotateCcw className="size-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>
      {invalid ? <p id={`${controlId}-error`} role="alert" className="mt-1 text-xs text-red-700">Saisissez un code couleur HEX valide (ex. #A1B2C3).</p> : null}
    </div>
  );
}
