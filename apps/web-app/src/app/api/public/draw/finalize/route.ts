import { after, NextResponse } from "next/server";
import { dispatchMerchantGainNotifications, getMerchantGainNotificationFailureContext } from "@/lib/merchant-gain-notifications";
import { randomUUID } from "crypto";

import {
  getPublicErrorStatus,
  getPublicRetryAfter,
  isDailyParticipationError,
  isValidPublicEmail,
  isValidPublicFirstName,
  isValidPublicIdentifier,
  normalizePublicEmail,
  normalizePublicFirstName,
} from "@/lib/public-api";
import { assertPersistentPublicRateLimit } from "@/lib/public-security-store";
import {
  getPreviewSessionCampaignId,
  verifyPreviewSessionToken,
} from "@/lib/preview-token";
import { captureProductEvent } from "@/lib/product-analytics";
import { sendRewardEmail } from "@/lib/reward-email";
import {
  finalizeDrawSession,
  finalizePreviewParticipation,
  rememberPublicCampaignParticipant,
  toPublicDrawResult,
} from "@/lib/store";
import { logSupportEvent } from "@/lib/support-log";
import { DrawResultWithEmailContext, FinalizeDrawSessionRequest } from "@/lib/types";
import { contactsProjectionWakeEnabled, wakeContactsProjection } from "@/lib/contacts-projection-wake-server";

export async function POST(request: Request) {
  const body = (await request.json()) as FinalizeDrawSessionRequest;
  const sessionId = body.sessionId?.trim() ?? "";
  const firstName = normalizePublicFirstName(body.firstName ?? "");
  const email = normalizePublicEmail(body.email ?? "");

  if (
    !isValidPublicIdentifier(sessionId) ||
    !isValidPublicFirstName(firstName) ||
    !isValidPublicEmail(email)
  ) {
    return NextResponse.json(
      { error: "sessionId, firstName and email are required" },
      { status: 400 },
    );
  }

  try {
    if (body.previewSessionToken) {
      const previewCampaignId = getPreviewSessionCampaignId(body.previewSessionToken);
      const verifiedPreviewClaims = previewCampaignId
        ? verifyPreviewSessionToken(body.previewSessionToken, previewCampaignId, sessionId)
        : null;
      if (!verifiedPreviewClaims) {
        return NextResponse.json({ error: "Session de pr\u00e9visualisation invalide ou expir\u00e9e." }, { status: 403 });
      }

      await assertPersistentPublicRateLimit(request, {
        key: `preview-draw-finalize:${verifiedPreviewClaims.campaignId}:${email}`,
        limit: 30,
        windowMs: 10 * 60 * 1000,
      });

      const result = await finalizePreviewParticipation({
        campaignId: verifiedPreviewClaims.campaignId,
        sessionId,
        prizeId: verifiedPreviewClaims.prizeId,
        firstName,
        email,
        marketingConsent: body.marketingConsent,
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
            preview: true,
          });
        } catch (emailError) {
          logSupportEvent("error", "preview_reward_email_failed", {
            campaignId: result.campaign.id,
            leadId: result.lead.id,
            error: emailError instanceof Error ? emailError.message : "Envoi e-mail de prévisualisation impossible",
          });
        }
      }

      return NextResponse.json(toPublicDrawResult(result), {
        status: 201,
        headers: { "Cache-Control": "no-store" },
      });
    }

    await assertPersistentPublicRateLimit(request, {
      key: `draw-finalize:${sessionId}:${email}`,
      limit: 6,
      windowMs: 10 * 60 * 1000,
    });

    const result = (await finalizeDrawSession({
      ...body,
      sessionId,
      firstName,
      email,
    })) as DrawResultWithEmailContext;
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
    });

    let participantToken: string | null = null;
    try {
      participantToken = await rememberPublicCampaignParticipant(
        result.campaign.id,
        result.lead.email,
        randomUUID(),
      );
    } catch (identityError) {
      logSupportEvent("error", "player_identity_failed", {
        campaignId: result.campaign.id,
        leadId: result.lead.id,
        error: identityError instanceof Error ? identityError.message : "Player identity failed",
      });
    }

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
    if (participantToken) {
      response.cookies.set(
        `okado_player_${encodeURIComponent(result.campaign.id).slice(0, 80)}`,
        participantToken,
        {
          httpOnly: true,
          sameSite: "lax",
          secure: process.env.NODE_ENV === "production",
          path: "/",
          maxAge: 90 * 24 * 60 * 60,
        },
      );
    }
    return response;
  } catch (error) {
    logSupportEvent("error", "draw_finalize_failed", {
      sessionId,
      email,
      error: error instanceof Error ? error.message : "Draw finalize failed",
    });

    const retryAfter = getPublicRetryAfter(error);
    const message = error instanceof Error ? error.message : "Draw finalize failed";
    const participationBlocked =
      isDailyParticipationError(error) || /déjà participé|deja participe/i.test(message);
    return NextResponse.json(
      {
        error: message,
        code: participationBlocked ? "participation_cooldown" : undefined,
      },
      {
        status: participationBlocked ? 409 : getPublicErrorStatus(error),
        headers: retryAfter ? { "Retry-After": retryAfter } : undefined,
      },
    );
  }
}
