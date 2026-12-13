import { NextResponse } from "next/server";

import { isSaasAdminEmail } from "@/lib/admin";
import { getAdminCampaignContext } from "@/lib/admin-campaign-repository";
import { getAuthenticatedSession } from "@/lib/auth";
import { assertTrustedMutationRequest, getRequestSecurityErrorStatus } from "@/lib/request-security";
import { updateCampaignVisualSupportSettings } from "@/lib/store";
import { normalizeVisualSupportSettings, VISUAL_SUPPORT_FORMATS } from "@/lib/visual-supports";
import type { VisualSupportFormat } from "@/lib/types";
import {
  deleteMerchantImagesIfUnreferenced,
  getCampaignMerchantImageUrls,
  isOwnedMerchantImageUrl,
} from "@/lib/merchant-image-storage";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: RouteContext) {
  try {
    assertTrustedMutationRequest(request);
    const session = await getAuthenticatedSession();
    if (!session) return NextResponse.json({ error: "Authentification requise." }, { status: 401 });
    if (!isSaasAdminEmail(session.user.email)) {
      return NextResponse.json({ error: "Accès réservé à l’administration." }, { status: 403 });
    }

    const { id } = await params;
    const context = await getAdminCampaignContext(id, session.user.email);
    if (!context) return NextResponse.json({ error: "Jeu introuvable." }, { status: 404 });
    const payload: unknown = await request.json().catch(() => null);
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
      return NextResponse.json({ error: "Paramètres du support invalides." }, { status: 400 });
    }
    const body = payload as { format?: unknown; settings?: unknown };

    if (typeof body.format !== "string" || !Object.hasOwn(VISUAL_SUPPORT_FORMATS, body.format)) {
      return NextResponse.json({ error: "Format de support inconnu." }, { status: 400 });
    }
    const format = body.format as VisualSupportFormat;
    const settings = normalizeVisualSupportSettings(body.settings, format);
    if (!settings) {
      return NextResponse.json({ error: "Les paramètres du support sont invalides." }, { status: 400 });
    }
    if (settings.backgroundImageUrl && !isOwnedMerchantImageUrl(settings.backgroundImageUrl, context.targetLocationId)) {
      return NextResponse.json({ error: "Image de campagne non autorisée." }, { status: 400 });
    }
    const previousImageUrls = await getCampaignMerchantImageUrls(context.targetLocationId, id).catch(() => []);

    await updateCampaignVisualSupportSettings(
      id,
      format,
      settings,
      context.targetLocationId,
    );
    try { await deleteMerchantImagesIfUnreferenced(previousImageUrls); }
    catch { /* Keep a successful settings save independent from best-effort cleanup. */ }
    return NextResponse.json({ campaignId: id });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Enregistrement du support impossible." },
      { status: getRequestSecurityErrorStatus(error) },
    );
  }
}
