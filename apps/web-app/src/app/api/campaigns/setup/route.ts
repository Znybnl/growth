import { AssignedPrizeRemoval, PrizeStockConflict } from "@/lib/campaign-setup-errors";
import { after, NextResponse } from "next/server";

import { getAuthenticatedSession } from "@/lib/auth";
import { emitBrevoOnboardingMilestone, refreshBrevoSequenceState } from "@/lib/brevo";
import { CampaignComplianceError } from "@/lib/campaign-compliance";
import { MerchantInputValidationError, parseCampaignSetupInput } from "@/lib/merchant-input";
import {
  CAMPAIGN_SETUP_ERROR_CODES,
  getCampaignSetupFailureMessage,
  isAssignedPrizeRemovalError,
  isDuplicateCampaignSetupError,
} from "@/lib/campaign-setup-errors";
import { captureProductEvent, merchantDistinctId } from "@/lib/product-analytics";
import { assertTrustedMutationRequest, getRequestSecurityErrorStatus } from "@/lib/request-security";
import { saveCampaignSetup } from "@/lib/store";
import { optimizeMerchantImage, MerchantImageValidationError } from "@/lib/merchant-image-processing";
import {
  emitServerError,
  flushServerTelemetry,
  hashTelemetryIdentifier,
  isServerTelemetryEnabled,
} from "@/lib/observability";
import { logSupportEvent } from "@/lib/support-log";
import { deleteMerchantImagesIfUnreferenced, getCampaignMerchantImageUrls } from "@/lib/merchant-image-storage";
import { uploadMerchantImage } from "@/lib/merchant-image-storage";

async function migrateInlineImage(value: string | undefined, kind: "logo" | "background", merchantId: string) {
  if (!value?.startsWith("data:image/")) return value;
  const match = /^data:image\/(png|jpe?g|webp);base64,([a-z0-9+/=\s]+)$/i.exec(value);
  if (!match) return value; // Keep previously accepted animated GIFs readable.
  const source = Buffer.from(match[2].replace(/\s/g, ""), "base64");
  const optimized = await optimizeMerchantImage(source, kind);
  const stored = await uploadMerchantImage({
    buffer: optimized.buffer,
    kind,
    merchantId,
    width: optimized.width,
    height: optimized.height,
  });
  return stored.url;
}

export async function POST(request: Request) {
  const requestStartedAt = performance.now();
  const requestId = request.headers.get("x-vercel-id") || request.headers.get("x-request-id") || undefined;
  let authMs = 0;
  let parseMs = 0;
  let saveMs = 0;
  let saveContext: Record<string, string | number | boolean | undefined> = {};
  let telemetryContext: Record<
    string,
    string | number | boolean | undefined
  > = {
    route: "/api/campaigns/setup",
    http_method: request.method,
    request_id: requestId,
  };

  try {
    assertTrustedMutationRequest(request);
    const authStartedAt = performance.now();
    const session = await getAuthenticatedSession();
    authMs = Math.round((performance.now() - authStartedAt) * 10) / 10;

    if (!session) {
      return NextResponse.json(
        {
          errorCode: CAMPAIGN_SETUP_ERROR_CODES.sessionExpired,
          error: getCampaignSetupFailureMessage({
            status: 401,
            errorCode: CAMPAIGN_SETUP_ERROR_CODES.sessionExpired,
          }),
        },
        { status: 401 },
      );
    }

    const parseStartedAt = performance.now();
    const body = parseCampaignSetupInput(await request.json(), session.merchant.id);
    body.logoUrl = await migrateInlineImage(body.logoUrl, "logo", session.merchant.id);
    body.presentation.background.imageUrl = await migrateInlineImage(
      body.presentation.background.imageUrl,
      "background",
      session.merchant.id,
    ) ?? "";
    for (const style of Object.values(body.presentation.layout.wheelTemplateStyles ?? {})) {
      if (style) {
        style.backgroundImageUrl = await migrateInlineImage(
          style.backgroundImageUrl,
          "background",
          session.merchant.id,
        );
      }
    }
    if (body.presentation.poster) {
      body.presentation.poster.logoUrl = await migrateInlineImage(
        body.presentation.poster.logoUrl,
        "logo",
        session.merchant.id,
      );
      body.presentation.poster.backgroundImageUrl = await migrateInlineImage(
        body.presentation.poster.backgroundImageUrl,
        "background",
        session.merchant.id,
      );
    }
    parseMs = Math.round((performance.now() - parseStartedAt) * 10) / 10;
    saveContext = {
      mode: body.id ? "update" : "create",
      game_type: body.gameType,
      is_active: body.isActive,
      actions_count: body.actions.length,
      prizes_count: body.prizes.length,
    };
    let previousImageUrls: string[] = [];
    if (body.id) {
      try {
        previousImageUrls = await getCampaignMerchantImageUrls(session.merchant.id, body.id);
      } catch (imageCleanupReadError) {
        logSupportEvent("error", "campaign_image_cleanup_reference_read_failed", {
          campaignId: body.id,
          error: imageCleanupReadError instanceof Error ? imageCleanupReadError.message : "Reference lookup failed",
        });
      }
    }
    telemetryContext = {
      ...telemetryContext,
      campaign_id: body.id,
      merchant_hash: hashTelemetryIdentifier(session.merchant.id),
      user_hash: hashTelemetryIdentifier(session.user.id),
      creation_mode: body.creationMode ?? "editor",
      game_type: body.gameType,
    };

    const saveStartedAt = performance.now();
    const savedCampaignId = await saveCampaignSetup(body, session.user.email);
    saveMs = Math.round((performance.now() - saveStartedAt) * 10) / 10;
    if (!savedCampaignId) {
      throw new Error("La campagne n'a pas pu être enregistrée.");
    }

    if (previousImageUrls.length > 0) {
      try {
        await deleteMerchantImagesIfUnreferenced(previousImageUrls);
      } catch (imageCleanupError) {
        logSupportEvent("error", "campaign_image_cleanup_failed", {
          campaignId: savedCampaignId,
          error: imageCleanupError instanceof Error ? imageCleanupError.message : "Image cleanup failed",
        });
      }
    }

    logSupportEvent("info", body.id ? "campaign_saved" : "campaign_created", {
      merchantId: session.merchant.id,
      merchantUserId: session.user.id,
      campaignId: savedCampaignId,
      gameType: body.gameType,
      isActive: body.isActive,
      creationMode: body.creationMode ?? "editor",
    });
    void captureProductEvent(
      body.id ? "campaign_saved" : "campaign_created",
      merchantDistinctId(session.user.merchantId, session.user.id),
      {
        merchantId: session.merchant.id,
        merchantUserId: session.user.id,
        campaignId: savedCampaignId,
        gameType: body.gameType,
        actionsCount: body.actions.length,
        prizesCount: body.prizes.length,
        isActive: body.isActive,
        creationMode: body.creationMode ?? "editor",
      },
    );
    if (body.isActive) {
      after(async () => {
        await emitBrevoOnboardingMilestone({
          merchant: session.merchant,
          user: session.user,
          eventName: "okado_game_published",
          dedupeKey: `first_game_published:${session.merchant.id}`,
          properties: { campaign_id: savedCampaignId },
        });
      });
      void captureProductEvent(
        "campaign_published",
        merchantDistinctId(session.user.merchantId, session.user.id),
        {
          merchantId: session.merchant.id,
          merchantUserId: session.user.id,
          campaignId: savedCampaignId,
          gameType: body.gameType,
          creationMode: body.creationMode ?? "editor",
        },
      );
    } else {
      after(async () => {
        await refreshBrevoSequenceState({ merchant: session.merchant, user: session.user });
      });
    }

    const totalMs = Math.round((performance.now() - requestStartedAt) * 10) / 10;
    const contentLength = Number(request.headers.get("content-length"));
    const clientSerializationMs = Number(
      request.headers.get("x-okado-setup-serialize-ms") ?? Number.NaN,
    );
    const clientPayloadChars = Number(request.headers.get("x-okado-setup-payload-chars"));
    const timing = {
      event: "campaign_setup_timing",
      route: "/api/campaigns/setup",
      request_id: requestId,
      status: 201,
      ...saveContext,
      payload_bytes: Number.isFinite(contentLength) && contentLength > 0 ? contentLength : undefined,
      payload_chars:
        Number.isFinite(clientPayloadChars) && clientPayloadChars > 0 && clientPayloadChars <= 20_000_000
          ? clientPayloadChars
          : undefined,
      client_serialize_ms:
        Number.isFinite(clientSerializationMs) && clientSerializationMs >= 0 && clientSerializationMs <= 60_000
          ? clientSerializationMs
          : undefined,
      auth_ms: authMs,
      parse_ms: parseMs,
      save_ms: saveMs,
      total_ms: totalMs,
    };
    console.info(JSON.stringify(timing));

    return NextResponse.json(
      { campaign: { id: savedCampaignId } },
      {
        status: 201,
        headers: {
          "Server-Timing": `auth;dur=${authMs}, parse;dur=${parseMs}, save;dur=${saveMs}`,
        },
      },
    );
  } catch (error) {
    if (error instanceof AssignedPrizeRemoval) {
      return NextResponse.json({ errorCode: "assigned_prize", prizeIds: error.prizeIds, error: error.message }, { status: 409 });
    }
    if (error instanceof PrizeStockConflict) {
      return NextResponse.json({ errorCode: "stock_conflict", prizeId: error.prizeId, current: error.current }, { status: 409 });
    }
    const isSecurityFailure = getRequestSecurityErrorStatus(error) === 403;
    const isValidationFailure = error instanceof CampaignComplianceError ||
      error instanceof MerchantImageValidationError ||
      error instanceof MerchantInputValidationError;
    const isAssignedPrizeFailure = isAssignedPrizeRemovalError(error);
    const isDuplicateFailure = isDuplicateCampaignSetupError(error);
    const errorCode = isSecurityFailure
      ? CAMPAIGN_SETUP_ERROR_CODES.security
      : isValidationFailure
        ? CAMPAIGN_SETUP_ERROR_CODES.validation
        : isAssignedPrizeFailure
          ? CAMPAIGN_SETUP_ERROR_CODES.assignedPrize
          : isDuplicateFailure
            ? CAMPAIGN_SETUP_ERROR_CODES.duplicateAction
            : CAMPAIGN_SETUP_ERROR_CODES.server;
    const status = isSecurityFailure
      ? 403
      : error instanceof CampaignComplianceError
        ? error.status
        : error instanceof MerchantImageValidationError || error instanceof MerchantInputValidationError
          ? 400
          : isAssignedPrizeFailure || isDuplicateFailure
            ? 409
            : 500;
    const message = getCampaignSetupFailureMessage({
      status,
      errorCode,
      detail: isValidationFailure && error instanceof Error ? error.message : undefined,
    });

    emitServerError("campaign_setup_failed", error, {
      ...telemetryContext,
      http_status: status,
    });
    console.info(JSON.stringify({
      event: "campaign_setup_timing",
      route: "/api/campaigns/setup",
      request_id: requestId,
      status,
      ...saveContext,
      auth_ms: authMs,
      parse_ms: parseMs,
      save_ms: saveMs,
      total_ms: Math.round((performance.now() - requestStartedAt) * 10) / 10,
    }));
    if (isServerTelemetryEnabled()) {
      after(() => flushServerTelemetry());
    }
    console.error(JSON.stringify({
      event: "campaign_setup_failed",
      route: "/api/campaigns/setup",
      request_id: requestId,
      status,
      total_ms: Math.round((performance.now() - requestStartedAt) * 10) / 10,
    }));

    return NextResponse.json(
      { errorCode, error: message },
      { status },
    );
  }
}
