import { NextResponse } from "next/server";

import { requireAuthenticatedSession } from "@/lib/auth";
import { getSupabaseLeadRewardEmailHistory } from "@/lib/campaign-repository";
import { readLegacyContactData } from "@/lib/crm-legacy-history-server";

type LeadEmailRouteProps = {
  params: Promise<{
    id: string;
  }>;
};

export async function GET(_: Request, { params }: LeadEmailRouteProps) {
  const session = await requireAuthenticatedSession();
  const { id } = await params;

  try {
    const history = await readLegacyContactData(session.merchant.id, () => getSupabaseLeadRewardEmailHistory(id, session.merchant.id));
    const headers = { "Cache-Control": "private, no-store" };
    if (!history) return NextResponse.json({ error: "Historique indisponible" }, { status: 503, headers });
    return NextResponse.json(history, { headers });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Lecture impossible" },
      { status: 400 },
    );
  }
}
