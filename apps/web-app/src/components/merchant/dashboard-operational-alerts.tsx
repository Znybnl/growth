"use client";

import Link from "next/link";
import { AlertTriangle, ArrowRight } from "lucide-react";
import { useMerchantAlerts } from "@/components/merchant/merchant-alerts-provider";

export function DashboardOperationalAlerts() {
  const alerts = useMerchantAlerts();

  if (!alerts || (!alerts.lowStockCount && !alerts.exhaustedStockCount)) {
    return null;
  }

  const stockLabel = alerts.exhaustedStockCount
    ? `${alerts.exhaustedStockCount} lot${alerts.exhaustedStockCount > 1 ? "s" : ""} épuisé${alerts.exhaustedStockCount > 1 ? "s" : ""}`
    : `Stock faible sur ${alerts.lowStockCount} lot${alerts.lowStockCount > 1 ? "s" : ""}`;

  return (
    <section aria-label="Alerte stock">
      <Link
        href={
          alerts.stockCampaignId
            ? `/data?campaign=${encodeURIComponent(alerts.stockCampaignId)}`
            : "/data"
        }
        prefetch={false}
        className="okado-status-notice okado-notice-warning group block"
      >
        <div className="flex w-full flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <span className="flex items-center gap-2 font-semibold"><AlertTriangle className="size-5 shrink-0" aria-hidden="true" />{stockLabel}</span>
          <span className="flex items-center gap-2 text-sm font-semibold group-hover:underline">Voir les lots <ArrowRight className="size-4" aria-hidden="true" /></span>
        </div>
      </Link>
    </section>
  );
}
