import { after, NextResponse } from "next/server";

import { getAuthenticatedSession } from "@/lib/auth";
import { notifyAdministratorsOfMerchantSignup } from "@/lib/admin-notifications";
import { emitBrevoOnboardingMilestone, syncMerchantContactToBrevo } from "@/lib/brevo";
import { parseMerchantOnboardingInput } from "@/lib/merchant-input";
import { captureProductEvent, merchantDistinctId } from "@/lib/product-analytics";
import { assertTrustedMutationRequest, getRequestSecurityErrorStatus } from "@/lib/request-security";
import { updateMerchantOnboarding } from "@/lib/store";
import { logSupportEvent } from "@/lib/support-log";

export async function POST(request: Request) {
  try {
    assertTrustedMutationRequest(request);
    const session = await getAuthenticatedSession();

    if (!session) {
      return NextResponse.json({ error: "Authentification requise" }, { status: 401 });
    }

    const body = parseMerchantOnboardingInput(await request.json());
    const shouldNotifyAdministrators = !session.merchant.onboardingCompleted;
    const merchant = await updateMerchantOnboarding(session.user.id, body);
    after(async () => {
      const sideEffects: Promise<unknown>[] = [
        (async () => {
          const brevoSyncResult = await syncMerchantContactToBrevo({
            merchant,
            user: session.user,
            source: "onboarding",
          });
          if (brevoSyncResult === "synced") {
            await emitBrevoOnboardingMilestone({
              merchant,
              user: session.user,
              eventName: "okado_onboarding_completed",
              dedupeKey: `onboarding_completed:${merchant.id}`,
            });
          }
        })(),
      ];

      if (shouldNotifyAdministrators) {
        sideEffects.push(
          notifyAdministratorsOfMerchantSignup({
            merchant,
            user: session.user,
            origin: new URL(request.url).origin,
            provider: session.user.authProvider === "google" ? "google" : "email",
            idempotencyKey: `admin-signup-onboarding/${merchant.id}`,
          })
            .then(() =>
              logSupportEvent("info", "merchant_signup_admin_notified", {
                merchantId: merchant.id,
                merchantUserId: session.user.id,
              }),
            )
            .catch((notificationError) =>
              logSupportEvent("warn", "merchant_signup_admin_notification_failed", {
                merchantId: merchant.id,
                merchantUserId: session.user.id,
                error:
                  notificationError instanceof Error ? notificationError.message : "Unknown error",
              }),
            ),
        );
      }

      await Promise.allSettled(sideEffects);
    });
    await captureProductEvent(
      "onboarding_completed",
      merchantDistinctId(session.user.merchantId, session.user.id),
      {
        merchantId: session.merchant.id,
        merchantUserId: session.user.id,
        industry: merchant.industry,
        restaurantType: merchant.restaurantType,
      },
    );

    return NextResponse.json({ merchant });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Onboarding impossible." },
      { status: getRequestSecurityErrorStatus(error) },
    );
  }
}
