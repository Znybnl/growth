import { NextResponse } from "next/server";

import { requireAuthenticatedSession } from "@/lib/auth";
import { assertTrustedMutationRequest, getRequestSecurityErrorStatus } from "@/lib/request-security";
import { getCampaignPerformance, updateCampaignVisualSupportSettings } from "@/lib/store";
import { normalizeVisualSupportSettings, VISUAL_SUPPORT_FORMATS } from "@/lib/visual-supports";
import type { VisualSupportFormat } from "@/lib/types";

type RouteContext = { params: Promise<{ id: string }> };

export async function POST(request: Request, { params }: RouteContext) {
  try {
    assertTrustedMutationRequest(request);
    const session = await requireAuthenticatedSession();
    const { id } = await params;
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

    const performance = await getCampaignPerformance(id, session.merchant);
    if (!performance || performance.campaign.merchantId !== session.merchant.id) {
      return NextResponse.json({ error: "Jeu introuvable." }, { status: 404 });
    }

    await updateCampaignVisualSupportSettings(
      id,
      format,
      settings,
      session.merchant.id,
    );
    return NextResponse.json({ campaignId: id });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Enregistrement du support impossible." },
      { status: getRequestSecurityErrorStatus(error) },
    );
  }
}
