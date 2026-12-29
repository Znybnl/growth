"use client";

import { useSyncExternalStore } from "react";
import { billingOffers, isBillingMarket, type BillingMarket } from "@okado/billing-offers";

const subscribe = () => () => {};
const multicurrency = process.env.NEXT_PUBLIC_STRIPE_MULTICURRENCY_ENABLED === "true";

export function getMarketCountry(): BillingMarket {
  const params = new URLSearchParams(window.location.search);
  const override = params.get("country")?.toUpperCase();
  if (isBillingMarket(override) && (override !== "CH" || multicurrency)) return override;
  const locale = navigator.language.toLowerCase();
  if (multicurrency && (locale.endsWith("-ch") || Intl.DateTimeFormat().resolvedOptions().timeZone === "Europe/Zurich")) return "CH";
  const timezone = Intl.DateTimeFormat()
    .resolvedOptions()
    .timeZone.toLowerCase();
  return locale.includes("-ca") ||
    timezone.includes("canada") ||
    timezone.includes("toronto")
    ? "CA"
    : "FR";
}

export function useMarketCountry(): BillingMarket {
  return useSyncExternalStore(
    subscribe,
    getMarketCountry,
    () => "FR" as const,
  );
}

export function LocalizedPrice({ inverse = false, selectable = false }: { inverse?: boolean; selectable?: boolean }) {
  const country = useMarketCountry();
  const amount = billingOffers[country].amount / 100;
  const unit = { FR: "€", CA: "$", CH: "CHF" }[country];
  return (
    <>
      {selectable && multicurrency && (
        <label className="mt-3 block text-sm font-medium">
          Pays de facturation
          <select
            value={country}
            className="ml-2 rounded-lg border border-[#ded4f3] bg-white px-2 py-1 text-[#211326]"
            onChange={(event) => {
              const url = new URL(window.location.href);
              url.searchParams.set("country", event.target.value);
              window.location.assign(url.href);
            }}
          >
            {Object.entries(billingOffers).map(([code, offer]) => <option value={code} key={code}>{offer.label}</option>)}
          </select>
        </label>
      )}
      <div className="mt-4 flex items-end gap-2">
        <span className={`min-w-[8rem] whitespace-nowrap text-6xl font-bold tracking-[-0.06em] ${inverse ? "text-white" : "text-[#0f172b]"}`}>
          {amount} {unit}
        </span>
        <span className={`whitespace-nowrap pb-2 text-sm font-medium ${inverse ? "text-[#eddbff]" : "text-[#475569]"}`}>
          {country === "CA" ? "CAD / mois" : "HT / mois"}
        </span>
      </div>
      <p className={`mt-4 text-sm leading-6 ${inverse ? "text-[#eddbff]" : "text-[#475569]"}`}>
        {country === "FR"
          ? "Soit 24,00 € TTC en France avec TVA à 20 %. Sans engagement."
          : country === "CA" ? "Prix affiché pour le Canada. Taxes calculées au moment de la facturation."
            : "Prix affiché pour la Suisse. Taxes en sus si applicables."}
      </p>
    </>
  );
}
