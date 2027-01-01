import { after, NextRequest, NextResponse } from "next/server";
import { dispatchMerchantGainNotifications, getMerchantGainNotificationFailureContext } from "@/lib/merchant-gain-notifications";

import {
  assertDailyParticipationCookie,
  getDailyParticipationCookieName,
  getDailyParticipationCookieOptions,
  getDailyParticipationCookieValue,
  getPublicErrorStatus,
  getPublicRetryAfter,
  isDailyParticipationError,
  isValidPublicEmail,
  isValidPublicFirstName,
  isValidPublicIdentifier,
  normalizePublicEmail,
  normalizePublicFirstName,
} from "@/lib/public-api";
import {
  assertPersistentDailyParticipationLock,
  assertPersistentPublicRateLimit,
} from "@/lib/public-security-store";
import { captureProductEvent } from "@/lib/product-analytics";
import { sendRewardEmail } from "@/lib/reward-email";
import { logSupportEvent } from "@/lib/support-log";
import { drawForLead, toPublicDrawResult, getPublicCampaign } from "@/lib/store";
import { publicPlayerToken } from "@/lib/participation-token";
import { requiresGoogleClick } from "@/lib/google-click-policy";
import { contactsProjectionWakeEnabled, wakeContactsProjection } from "@/lib/contacts-projection-wake-server";

type DrawBody = {
  campaignId: string;
  firstName: string;
  email: string;
  marketingConsent?: boolean;
};

export async function POST(request: NextRequest) {
  const body = (await request.json()) as DrawBody;
  const campaignId = body.campaignId?.trim() ?? "";
  const firstName = normalizePublicFirstName(body.firstName ?? "");
  const email = normalizePublicEmail(body.email ?? "");

  if (
    !isValidPublicIdentifier(campaignId) ||
    !isValidPublicFirstName(firstName) ||
    !isValidPublicEmail(email)
  ) {
    return NextResponse.json(
      { error: "campaignId, firstName and email are required" },
      { status: 400 },
    );
  }

  try {
    const campaign = await getPublicCampaign(campaignId, publicPlayerToken(request, campaignId));
    if (requiresGoogleClick(campaign?.googleClickRequired, campaign?.actions[0]?.kind)) {
      return NextResponse.json({ error: "Ouvrez la page de jeu et cliquez sur « Écrire un avis » pour jouer." }, { status: 403 });
    }
    const cookieName = getDailyParticipationCookieName(campaignId);
    assertDailyParticipationCookie(request.cookies.get(cookieName)?.value, campaignId);

    await assertPersistentPublicRateLimit(request, {
      key: `draw-legacy:${campaignId}:${email}`,
      limit: 6,
      windowMs: 10 * 60 * 1000,
    });

    await assertPersistentDailyParticipationLock(request, campaignId);
    const result = await drawForLead({
      ...body,
      campaignId,
      firstName,
      email,
    });
    logSupportEvent("info", "draw_finalized", {
      campaignId: result.campaign.id,
      leadId: result.lead.id,
      email: result.lead.email,
      prizeId: result.lead.prizeId,
      status: result.lead.status,
    });
    await captureProductEvent("draw_finalized", `public:${result.campaign.id}`, {
      campaignId: result.campaign.id,
      gameType: result.campaign.gameType,
      hasPrize: Boolean(result.prize),
      leadStatus: result.lead.status,
      legacyFlow: true,
    });

    if (result.prize && result.lead.redemptionCode) {
      try {
        await sendRewardEmail({
          origin: new URL(request.url).origin,
          campaignId: result.campaign.id,
          leadId: result.lead.id,
          merchantName: result.campaign.merchantName,
          campaignTitle: result.campaign.title,
          leadFirstName: result.lead.firstName,
          leadEmail: result.lead.email,
          prizeLabel: result.prize.label,
          usageConditions: result.prize.usageConditions,
          redemptionCode: result.lead.redemptionCode,
          rewardWonAt: result.lead.createdAt,
          rewardAvailableAt: result.lead.rewardAvailableAt,
          rewardExpiresAt: result.lead.rewardExpiresAt,
          purchaseRequired: Boolean(result.prize?.purchaseRequired),
          appointmentUrl: result.rewardEmailAppointmentUrl,
          emailSettings: result.campaign.presentation.email,
          logoUrl: result.campaign.logoUrl,
          merchantId: result.rewardEmailMerchantId,
        });
      } catch (emailError) {
        logSupportEvent("error", "reward_email_failed", {
          campaignId: result.campaign.id,
          leadId: result.lead.id,
          error: emailError instanceof Error ? emailError.message : "Envoi e-mail impossible",
        });
      }
    }

    const response = NextResponse.json(toPublicDrawResult(result), { status: 201 });
    if (contactsProjectionWakeEnabled() && result.rewardEmailMerchantId) {
      const locationId=result.rewardEmailMerchantId;
      try { after(()=>wakeContactsProjection(locationId)); } catch { /* A later wake can retry. */ }
    }
    if (result.prize) after(async () => {
      try { await dispatchMerchantGainNotifications(result.lead.id); }
      catch (error) { logSupportEvent("error", "merchant_gain_notification_dispatch_failed", getMerchantGainNotificationFailureContext(error)); }
    });
    response.cookies.set(
      cookieName,
      getDailyParticipationCookieValue(campaignId),
      getDailyParticipationCookieOptions(),
    );
    return response;
  } catch (error) {
    logSupportEvent("error", "draw_finalize_failed", {
      campaignId,
      email,
      error: error instanceof Error ? error.message : "Draw failed",
    });

    const retryAfter = getPublicRetryAfter(error);
    return NextResponse.json(
      {
        error: error instanceof Error ? error.message : "Draw failed",
        code: isDailyParticipationError(error) ? "already_played_today" : undefined,
      },
      {
        status: getPublicErrorStatus(error),
        headers: retryAfter ? { "Retry-After": retryAfter } : undefined,
      },
    );
  }
}
