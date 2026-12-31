import { after, NextResponse } from "next/server";

import { requireAuthenticatedSession } from "@/lib/auth";
import { emitBrevoCampaignMilestone } from "@/lib/brevo";
import { captureProductEvent, merchantDistinctId } from "@/lib/product-analytics";
import { assertTrustedMutationRequest, getRequestSecurityErrorStatus } from "@/lib/request-security";
import { logSupportEvent } from "@/lib/support-log";
import {
  invalidateMerchantCampaignOverview,
  redeemLeadPrize,
} from "@/lib/store";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    assertTrustedMutationRequest(request);
    const session = await requireAuthenticatedSession();
    const { id } = await params;
    const body = request.body ? await request.json() as { purchaseConfirmed?: unknown } | null : null;
    const updatedLead = await redeemLeadPrize({
      leadId: id,
      merchantId: session.merchant.id,
      operatorUserId: session.user.id,
      purchaseConfirmed: body?.purchaseConfirmed === true,
    });

    if (!updatedLead) {
      return NextResponse.json({ error: "Gain introuvable" }, { status: 404 });
    }

    if (updatedLead.status === "redeemed") {
      after(async () => {
        await emitBrevoCampaignMilestone({
          campaignId: updatedLead.campaignId,
          eventName: "okado_first_redemption",
          dedupeKey: "first_redemption:{merchantId}",
        });
        await emitBrevoCampaignMilestone({
          campaignId: updatedLead.campaignId,
          eventName: "okado_game_metrics_updated",
          dedupeKey: `game_metrics:redemption:${updatedLead.id}`,
        });
      });
    }
    invalidateMerchantCampaignOverview(session.merchant.id);
    logSupportEvent("info", "prize_redeemed", {
      merchantId: session.merchant.id,
      leadId: id,
      status: updatedLead.status,
    });
    void captureProductEvent(
      "prize_redeemed",
      merchantDistinctId(session.user.merchantId, session.user.id),
      {
        merchantId: session.merchant.id,
        merchantUserId: session.user.id,
        campaignId: updatedLead.campaignId,
        source: "merchant",
      },
    );

    return NextResponse.json({ lead: updatedLead });
  } catch (error) {
    logSupportEvent("error", "prize_redeem_failed", {
      error: error instanceof Error ? error.message : "Retrait impossible",
    });

    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Retrait impossible" },
      { status: getRequestSecurityErrorStatus(error) },
    );
  }
}
