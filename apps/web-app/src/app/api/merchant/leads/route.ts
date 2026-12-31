import { NextRequest, NextResponse } from "next/server";

import { requireAuthenticatedSession } from "@/lib/auth";
import { assertMerchantBillingAccess } from "@/lib/billing";
import { encodeCsvCell } from "@/lib/csv-cell.mjs";
import { readLegacyContactData } from "@/lib/crm-legacy-history-server";
import { getMerchantLeads } from "@/lib/store";

export async function GET(request: NextRequest) {
  const session = await requireAuthenticatedSession();
  const format = request.nextUrl.searchParams.get("format");

  if (format === "csv") {
    try {
      assertMerchantBillingAccess(session.merchant, "csv_export");
    } catch (error) {
      return NextResponse.json(
        { error: error instanceof Error ? error.message : "Export indisponible" },
        { status: 403 },
      );
    }
  }
  const campaignId = request.nextUrl.searchParams.get("campaign") ?? undefined;
  const leads = await readLegacyContactData(session.merchant.id, () => getMerchantLeads(session.merchant.id, campaignId));
  const cacheHeaders = { "Cache-Control": "private, no-store" };
  if (!leads) {
    return NextResponse.json({ error: "Historique indisponible" }, { status: 503, headers: cacheHeaders });
  }
  const sorted = [...leads].sort((a, b) =>
    (b.consentTimestamp ?? b.createdAt).localeCompare(a.consentTimestamp ?? a.createdAt),
  );
  if (format === "csv") {
    const header = [
      "lead_id",
      "prenom",
      "email",
      "campaign_title",
      "goal_type",
      "prize_label",
      "status",
      "email_status",
      "email_sent_at",
      "email_delivered_at",
      "email_error",
      "marketing_consent",
      "consent_timestamp",
    ];
    const rows = sorted.map((lead) =>
      [
        lead.id,
        lead.firstName,
        lead.email,
        lead.campaignTitle,
        lead.goalType,
        lead.prizeLabel,
        lead.status ?? "",
        lead.emailDeliveryStatus ?? "",
        lead.emailSentAt ?? "",
        lead.emailDeliveredAt ?? "",
        lead.emailErrorMessage ?? "",
        lead.marketingConsent ? "true" : "false",
        lead.consentTimestamp ?? "",
      ]
        .map(encodeCsvCell)
        .join(","),
    );
    const csv = [header.join(","), ...rows].join("\n");

    return new Response(csv, {
      headers: {
        ...cacheHeaders,
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="merchant-leads.csv"',
      },
    });
  }

  return NextResponse.json(sorted, { headers: cacheHeaders });
}

