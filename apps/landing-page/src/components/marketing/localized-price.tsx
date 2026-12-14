"use client";

import { canadaMonthlyPrice, franceMonthlyPrice } from "@/lib/marketing-prices";
import { useSyncExternalStore } from "react";

const subscribe = () => () => {};
export type MarketCountry = "FR" | "CA";

export function getMarketCountry(): MarketCountry {
  const params = new URLSearchParams(window.location.search);
  const override = params.get("country")?.toUpperCase();
  if (override === "CA" || override === "FR") return override;
  const locale = navigator.language.toLowerCase();
  const timezone = Intl.DateTimeFormat()
    .resolvedOptions()
    .timeZone.toLowerCase();
  return locale.includes("-ca") ||
    timezone.includes("canada") ||
    timezone.includes("toronto")
    ? "CA"
    : "FR";
}

export function useMarketCountry(): MarketCountry {
  return useSyncExternalStore(
    subscribe,
    getMarketCountry,
    () => "FR" as const,
  );
}

export function LocalizedPrice({ inverse = false }: { inverse?: boolean }) {
  const country = useMarketCountry();
  return (
    <>
      <div className="mt-4 flex items-end gap-2">
        <span className={`min-w-[8rem] whitespace-nowrap text-6xl font-bold tracking-[-0.06em] ${inverse ? "text-white" : "text-[#0f172b]"}`}>
          {country === "CA" ? `${canadaMonthlyPrice} $` : `${franceMonthlyPrice} €`}
        </span>
        <span className={`whitespace-nowrap pb-2 text-sm font-medium ${inverse ? "text-[#eddbff]" : "text-[#475569]"}`}>
          {country === "CA" ? "CAD / mois" : "HT / mois"}
        </span>
      </div>
      <p className={`mt-4 text-sm leading-6 ${inverse ? "text-[#eddbff]" : "text-[#475569]"}`}>
        {country === "CA"
          ? "Prix affiché pour le Canada. Taxes calculées au moment de la facturation."
          : "Soit 24,00 € TTC en France avec TVA à 20 %. Sans engagement."}
      </p>
    </>
  );
}
