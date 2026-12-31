import { after, NextResponse } from "next/server";

import { getAuthenticatedSession } from "@/lib/auth";
import { assertTrustedMutationRequest, getRequestSecurityErrorStatus } from "@/lib/request-security";
import { deleteCampaign, getCampaignPerformance, getCampaignSetupPerformance, toggleCampaign } from "@/lib/store";
import { getCanadianContestPublicationError, isCanadianEstablishment, resolveCanadianContest } from "@/lib/canadian-contest";
import { refreshBrevoSequenceState } from "@/lib/brevo";

type RouteProps = {
  params: Promise<{
    id: string;
  }>;
};

export async function PATCH(request: Request, { params }: RouteProps) {
  try {
    assertTrustedMutationRequest(request);
    const session = await getAuthenticatedSession();

    if (!session) {
      return NextResponse.json({ error: "Authentification requise" }, { status: 401 });
    }

    const { id } = await params;
    const body = (await request.json()) as { isActive: boolean };
    if (body.isActive && isCanadianEstablishment(session.merchant)) {
      const setup = await getCampaignSetupPerformance(id, session.merchant);
      if (!setup || setup.campaign.merchantId !== session.merchant.id) {
        return NextResponse.json({ error: "Campagne introuvable" }, { status: 404 });
      }
      const contest = resolveCanadianContest(session.merchant, setup.campaign.canadianContest);
      const error = getCanadianContestPublicationError(contest, setup.prizes);
      if (error) return NextResponse.json({ error }, { status: 400 });
    }
    const campaign = await toggleCampaign(id, body.isActive, session.merchant.id);
    after(async () => {
      await refreshBrevoSequenceState({ merchant: session.merchant, user: session.user });
    });
    return NextResponse.json({ campaign });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Update failed" },
      { status: getRequestSecurityErrorStatus(error) },
    );
  }
}

export async function GET(_request: Request, { params }: RouteProps) {
  const session = await getAuthenticatedSession();

  if (!session) {
    return NextResponse.json({ error: "Authentification requise" }, { status: 401 });
  }

  const { id } = await params;

  try {
    const campaign = await getCampaignPerformance(id, session.merchant);

    if (!campaign || campaign.campaign.merchantId !== session.merchant.id) {
      return NextResponse.json({ error: "Campagne introuvable" }, { status: 404 });
    }

    return NextResponse.json({ campaign });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Lecture impossible" },
      { status: 400 },
    );
  }
}

export async function DELETE(_request: Request, { params }: RouteProps) {
  try {
    assertTrustedMutationRequest(_request);
    const session = await getAuthenticatedSession();

    if (!session) {
      return NextResponse.json({ error: "Authentification requise" }, { status: 401 });
    }

    const { id } = await params;
    await deleteCampaign(id, session.merchant.id);
    after(async () => {
      await refreshBrevoSequenceState({ merchant: session.merchant, user: session.user });
    });
    return NextResponse.json({ id });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Delete failed" },
      { status: getRequestSecurityErrorStatus(error) },
    );
  }
}
