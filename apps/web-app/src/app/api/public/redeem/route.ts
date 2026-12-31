import { after, NextResponse } from "next/server";

import { requireAuthenticatedSession } from "@/lib/auth";
import { emitBrevoCampaignMilestone } from "@/lib/brevo";
import { captureProductEvent, merchantDistinctId } from "@/lib/product-analytics";
import { assertTrustedMutationRequest, getRequestSecurityErrorStatus } from "@/lib/request-security";
import { logSupportEvent } from "@/lib/support-log";
import { invalidateMerchantCampaignOverview, redeemLeadPrize } from "@/lib/store";

type RedeemBody = {
  leadId?: unknown;
  purchaseConfirmed?: unknown;
};

export async function POST(request: Request) {
  try {
    assertTrustedMutationRequest(request);
    const session = await requireAuthenticatedSession();
    const body = (await request.json()) as RedeemBody | null;

    if (typeof body?.leadId !== "string" || !body.leadId) {
      return NextResponse.json({ error: "leadId is required" }, { status: 400 });
    }

    const updatedLead = await redeemLeadPrize({
      leadId: body.leadId,
      merchantId: session.merchant.id,
      operatorUserId: session.user.id,
      purchaseConfirmed: body.purchaseConfirmed === true,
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
      leadId: body.leadId,
      status: updatedLead.status,
    });
    await captureProductEvent(
      "prize_redeemed",
      merchantDistinctId(session.user.merchantId, session.user.id),
      {
        merchantId: session.merchant.id,
        merchantUserId: session.user.id,
        campaignId: updatedLead.campaignId,
        source: "public_redeem_button",
      },
    );

    return NextResponse.json({ lead: updatedLead });
  } catch (error) {
    logSupportEvent("error", "prize_redeem_failed", {
      error: error instanceof Error ? error.message : "Redeem failed",
    });

    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Redeem failed" },
      { status: getRequestSecurityErrorStatus(error) },
    );
  }
}
