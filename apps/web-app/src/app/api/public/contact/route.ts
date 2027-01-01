import { after, NextResponse } from "next/server";

import { contactsProjectionWakeEnabled, wakeContactsProjectionForCampaign } from "@/lib/contacts-projection-wake-server";
import {
  getPublicRetryAfter,
  isValidPublicEmail,
  isValidPublicFirstName,
  isValidPublicIdentifier,
  normalizePublicEmail,
  normalizePublicFirstName,
} from "@/lib/public-api";
import { assertPersistentPublicRateLimit } from "@/lib/public-security-store";
import { publicVisitId } from "@/lib/public-visit";
import { capturePreGameContact, getPublicCampaign } from "@/lib/store";

export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const campaignId = typeof body?.campaignId === "string" ? body.campaignId.trim() : "";
  const firstName = typeof body?.firstName === "string" ? normalizePublicFirstName(body.firstName) : "";
  const email = typeof body?.email === "string" ? normalizePublicEmail(body.email) : "";
  if (!isValidPublicIdentifier(campaignId) || !isValidPublicFirstName(firstName) ||
    !isValidPublicEmail(email)) {
    return NextResponse.json({ error: "Vérifiez votre prénom et votre adresse e-mail." }, { status: 400 });
  }

  const visitId = publicVisitId(request, campaignId);
  if (!visitId) {
    return NextResponse.json({ error: "Votre visite a expiré. Rechargez la page pour réessayer." }, { status: 409 });
  }

  try {
    await assertPersistentPublicRateLimit(request, {
      key: `public-contact:${campaignId}`, limit: 12, windowMs: 60_000,
    });
    const campaign = await getPublicCampaign(campaignId);
    if (!campaign?.emailCaptureEnabled) {
      return NextResponse.json({ error: "La collecte avant jeu est indisponible." }, { status: 403 });
    }
    await capturePreGameContact({
      campaignId, visitId, firstName, email, marketingConsent: body.marketingConsent === true,
      ...(typeof body.marketingNoticeVersion === "string" && { marketingNoticeVersion: body.marketingNoticeVersion }),
    });
    if (contactsProjectionWakeEnabled()) {
      try { after(() => wakeContactsProjectionForCampaign(campaignId)); } catch { /* The durable queue retains the collection. */ }
    }
    return new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    if (error instanceof Error && error.message.startsWith("Vous avez déjà participé")) {
      return NextResponse.json({ error: error.message, code: "participation_cooldown" }, { status: 409, headers: { "Cache-Control": "no-store" } });
    }
    const retryAfter = getPublicRetryAfter(error);
    return NextResponse.json({ error: "Impossible d’enregistrer vos coordonnées. Réessayez." }, {
      status: retryAfter ? 429 : 503,
      headers: retryAfter ? { "Retry-After": retryAfter } : undefined,
    });
  }
}
