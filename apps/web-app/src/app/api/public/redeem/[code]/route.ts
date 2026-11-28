import { NextResponse } from "next/server";

import { assertTrustedMutationRequest, getRequestSecurityErrorStatus } from "@/lib/request-security";
import { assertPersistentPublicRateLimit } from "@/lib/public-security-store";
import { captureProductEvent, merchantDistinctId } from "@/lib/product-analytics";
import { toPublicRedemptionView } from "@/lib/public-redemption-context";
import { logSupportEvent } from "@/lib/support-log";
import {
  getPublicRedemptionContext,
  redeemMerchantLeadPrizeFromCashier,
  verifyPublicRedemptionPin,
} from "@/lib/store";

type RedemptionRouteContext = {
  params: Promise<{ code: string }>;
};

const PRIVATE_RESPONSE_HEADERS = {
  "Cache-Control": "private, no-store",
  "Referrer-Policy": "no-referrer",
};

function json(body: unknown, init?: ResponseInit) {
  const headers = new Headers(PRIVATE_RESPONSE_HEADERS);
  new Headers(init?.headers).forEach((value, key) => headers.set(key, value));
  return NextResponse.json(body, {
    ...init,
    headers,
  });
}

function decodeCode(value: string) {
  try {
    return decodeURIComponent(value).trim().toUpperCase();
  } catch {
    return value.trim().toUpperCase();
  }
}

function errorStatus(error: unknown) {
  const message = error instanceof Error ? error.message.toLowerCase() : "";
  if (message.includes("rate limit indisponible")) return 503;
  if (message.includes("trop de tentatives")) return 429;
  if (message.includes("pin")) return 401;
  if (message.includes("introuvable")) return 404;
  if (message.includes("achat") || message.includes("disponible") || message.includes("retir")) return 409;
  return getRequestSecurityErrorStatus(error);
}

export async function GET(request: Request, { params }: RedemptionRouteContext) {
  try {
    await assertPersistentPublicRateLimit(request, {
      key: "public-redemption-lookup",
      limit: 60,
      windowMs: 5 * 60 * 1000,
      requirePersistentStore: true,
    });

    const { code } = await params;
    const context = await getPublicRedemptionContext(decodeCode(code));

    if (!context) {
      return json({ error: "Ce code de retrait est introuvable." }, { status: 404 });
    }

    return json({ context: toPublicRedemptionView(context) }, { status: 200 });
  } catch (error) {
    const isRateLimited = errorStatus(error) === 429;
    const retryAfterSeconds = typeof error === "object" && error !== null && "retryAfterSeconds" in error
      ? Number((error as { retryAfterSeconds?: unknown }).retryAfterSeconds)
      : 30;

    return json(
      {
        error: isRateLimited
          ? "Trop de consultations. Réessayez dans un instant."
          : "La consultation du retrait est temporairement indisponible.",
      },
      {
        status: isRateLimited ? 429 : 503,
        headers: { "Retry-After": String(Number.isFinite(retryAfterSeconds) ? Math.max(1, Math.ceil(retryAfterSeconds)) : 30) },
      },
    );
  }
}

export async function POST(request: Request, { params }: RedemptionRouteContext) {
  try {
    assertTrustedMutationRequest(request);
    const { code: rawCode } = await params;
    const code = decodeCode(rawCode);
    const body = (await request.json().catch(() => null)) as {
      mode?: "authorize" | "redeem";
      pin?: string;
      purchaseConfirmed?: boolean;
      idempotencyKey?: string;
      forceRedemption?: boolean;
      forceReason?: string;
    } | null;
    const mode = body?.mode === "redeem" ? "redeem" : "authorize";
    const pin = body?.pin?.trim() ?? "";
    const context = await getPublicRedemptionContext(code);

    if (!context?.leadId || !context.merchantId) {
      return json({ error: "Ce code de retrait est introuvable." }, { status: 404 });
    }

    await assertPersistentPublicRateLimit(request, {
      key: `redemption-pin:${context.merchantId}`,
      limit: 8,
      windowMs: 5 * 60 * 1000,
    });

    const pinIsValid = await verifyPublicRedemptionPin(context.merchantId, pin);
    if (!pinIsValid) {
      return json(
        { error: "PIN commerçant incorrect. Demandez le PIN à un responsable du commerce." },
        { status: 401 },
      );
    }

    if (mode === "authorize") {
      if (context.status === "redeemed" || context.status === "invalid") {
        return json({ error: "Ce lot ne peut pas être validé dans son état actuel.", context: toPublicRedemptionView(context) }, { status: 409 });
      }

      return json({ authorized: true, context: toPublicRedemptionView(context) }, { status: 200 });
    }

    const forceRedemption = Boolean(body?.forceRedemption);
    const forceReason = body?.forceReason?.trim() ?? "";
    if (forceRedemption && context.status === "available") {
      return json({ error: "Le retrait exceptionnel est réservé aux lots hors période de validité.", context: toPublicRedemptionView(context) }, { status: 400 });
    }
    if (forceRedemption && forceReason.length < 8) {
      return json({ error: "Un motif d'au moins 8 caractères est requis pour un retrait exceptionnel hors période.", context: toPublicRedemptionView(context) }, { status: 400 });
    }
    if (context.status !== "available" && !forceRedemption) {
      return json({ error: "Ce lot ne peut pas être retiré en dehors de sa période de validité.", context: toPublicRedemptionView(context) }, { status: 409 });
    }

    const redeemed = await redeemMerchantLeadPrizeFromCashier({
      leadId: context.leadId,
      merchantId: context.merchantId,
      operatorUserId: "express-pin",
      purchaseConfirmed: Boolean(body?.purchaseConfirmed),
      idempotencyKey: body?.idempotencyKey?.trim() || crypto.randomUUID(),
      forceRedemption,
      forceReason: forceRedemption ? forceReason : undefined,
    });

    logSupportEvent("info", "express_redemption_completed", {
      merchantId: context.merchantId,
      campaignId: context.campaignId,
      leadId: context.leadId,
    });
    void captureProductEvent(
      "express_redemption_completed",
      merchantDistinctId(context.merchantId, "express-pin"),
      {
        merchantId: context.merchantId,
        campaignId: context.campaignId,
        source: "express_pin",
      },
    );

    return json({
      redeemed: true,
      context: toPublicRedemptionView({ ...context, ...redeemed, status: "redeemed" }),
    }, { status: 200 });
  } catch (error) {
    logSupportEvent("error", "express_redemption_failed", {
      error: error instanceof Error ? error.message : "Express redemption failed",
    });
    const status = errorStatus(error);
    const retryAfterSeconds = typeof error === "object" && error !== null && "retryAfterSeconds" in error
      ? Number((error as { retryAfterSeconds?: unknown }).retryAfterSeconds)
      : status === 503 ? 30 : undefined;
    return json(
      {
        error: status === 503
          ? "La validation du retrait est temporairement indisponible. Réessayez dans un instant."
          : error instanceof Error ? error.message : "La validation du retrait a échoué.",
      },
      {
        status,
        ...(retryAfterSeconds && Number.isFinite(retryAfterSeconds)
          ? { headers: { "Retry-After": String(Math.max(1, Math.ceil(retryAfterSeconds))) } }
          : {}),
      },
    );
  }
}
