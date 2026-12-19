import { randomUUID } from "node:crypto";
import { publicVisitCookieName, publicVisitCookieValue, publicVisitId } from "@/lib/public-visit";
import { NextRequest, NextResponse } from "next/server";

import { getCampaignPreview, getPublicCampaign, recordEvent, getPublicVisitState } from "@/lib/store";
import { assertDailyParticipationCookie, getDailyParticipationCookieName, isDailyParticipationError } from "@/lib/public-api";
import { issueMarketingClickToken } from "@/lib/participation-token";
import { verifyPreviewAccessToken } from "@/lib/preview-token";

type RouteProps = {
  params: Promise<{
    id: string;
  }>;
};

export async function GET(request: NextRequest, { params }: RouteProps) {
  const { id } = await params;
  const isPreview = request.nextUrl.searchParams.get("preview") === "1";
  const previewToken = request.nextUrl.searchParams.get("previewToken") ?? "";
  let campaign = null;

  try {
    const participantCookie = `okado_player_${encodeURIComponent(id).slice(0, 80)}`;
    const hasValidPreviewToken = Boolean(
      isPreview && previewToken && verifyPreviewAccessToken(previewToken, id),
    );
    if (isPreview && previewToken && !hasValidPreviewToken) {
      return NextResponse.json(
        { error: "Le jeton de prévisualisation est invalide ou expiré." },
        { status: 403 },
      );
    }

    try {
      campaign = await getPublicCampaign(id, request.cookies.get(participantCookie)?.value);
    } catch {
      if (hasValidPreviewToken) {
        campaign = await getCampaignPreview(id);
      } else {
        throw new Error("Campagne indisponible");
      }
    }
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Campagne indisponible" },
      { status: 403 },
    );
  }

  if (!campaign) {
    return NextResponse.json({ error: "Campaign not found" }, { status: 404 });
  }

  const existingVisit = isPreview ? undefined : publicVisitId(request, id);
  const newVisit = !isPreview && !existingVisit ? randomUUID() : undefined;
  if (newVisit) {
    await recordEvent(id, "scan", undefined, { visitId: newVisit });
  }

  let blockedMessage: string | undefined;
  if (!isPreview) {
    try { assertDailyParticipationCookie(request.cookies.get(getDailyParticipationCookieName(id))?.value, id); }
    catch (error) { if (isDailyParticipationError(error)) blockedMessage = (error as Error).message; else throw error; }
  }
  let resume: Awaited<ReturnType<typeof getPublicVisitState>> | undefined;
  try { if (existingVisit && !blockedMessage) resume = await getPublicVisitState(id, existingVisit, campaign.actions[0]?.kind === "google" ? campaign.actions[0].id : undefined); }
  catch { return NextResponse.json({ error: "Impossible de reprendre votre visite. Rechargez la page." }, { status: 503, headers: { "Cache-Control": "no-store" } }); }
  const clickToken = resume?.clickId && campaign.actions[0] ? issueMarketingClickToken(id, resume.clickId, campaign.actions[0].id) : undefined;

  // The page already received its full game configuration in the server-rendered
  // payload. This request only refreshes the participant-specific action list.
  const response = NextResponse.json({ campaign: { actions: campaign.actions }, blockedMessage, contact: resume?.contact, clickToken }, {
    headers: { "Cache-Control": "no-store" },
  });
  if (newVisit) {
    response.cookies.set(publicVisitCookieName(id), publicVisitCookieValue(id, newVisit), {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 6 * 60 * 60,
    });
  }
  return response;
}
