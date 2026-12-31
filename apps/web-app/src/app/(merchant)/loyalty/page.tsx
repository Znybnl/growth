import { notFound } from "next/navigation";
import { LoyaltyProgramForm } from "@/components/merchant/loyalty-program-form";
import { getAuthenticatedMerchantRequest } from "@/lib/auth";
import { loyaltyOverview } from "@/lib/loyalty-repository";
import { resolveLoyaltyContext } from "@/lib/loyalty-scope-server";

export const dynamic = "force-dynamic";

export default async function LoyaltyPage({ searchParams }: { searchParams: Promise<{ program?: string; created?: string; new?: string }> }) {
  const request = await getAuthenticatedMerchantRequest();
  if (!request) notFound();
  const [result, params, statistics] = await Promise.all([
    loyaltyOverview(request),
    searchParams,
    resolveLoyaltyContext("statistics_aggregate_read", request),
  ]);
  if (!result) notFound();
  const { overview, context } = result;
  const program = params.program ? overview.programs.find(item => item.id === params.program)
    : params.new === "1" ? undefined : overview.programs.find(item => item.active) ?? overview.programs[0];
  if (params.program && !program) notFound();
  return <LoyaltyProgramForm key={program?.id ?? "new"} locations={overview.locations} currentLocationId={context.locationId}
    scopeId={context.scopeId} programId={program?.id} active={program?.active} created={params.created}
    programs={overview.programs.map(({ id, reward, active }) => ({ id, reward, active }))}
    statisticsVisible={statistics?.workspaceId === context.workspaceId && statistics?.scopeId === context.scopeId}
    initial={program ?? { threshold: 10, reward: "", conditions: "", locationIds: [context.locationId] }} />;
}
