import Link from "next/link";
import { notFound } from "next/navigation";
import { LoyaltyProgramForm } from "@/components/merchant/loyalty-program-form";
import { loyaltyOverview } from "@/lib/loyalty-repository";
import { resolveLoyaltyContext } from "@/lib/loyalty-scope-server";

export const dynamic = "force-dynamic";

export default async function LoyaltyPage({ searchParams }: { searchParams: Promise<{ program?: string }> }) {
  const [overview, context, params] = await Promise.all([loyaltyOverview(), resolveLoyaltyContext(), searchParams]);
  if (!overview || !context) notFound();
  const program = params.program ? overview.programs.find(item => item.id === params.program) : undefined;
  if (params.program && !program) notFound();
  return <div className="space-y-4">
    {overview.programs.length > 0 && <nav aria-label="Programmes de fidélité" className="flex flex-wrap gap-3 text-sm">
      <Link href="/loyalty" className="text-primary underline">Nouveau programme</Link>
      {overview.programs.map((item, index) => <Link key={item.id} className="text-primary underline" href={`/loyalty?program=${encodeURIComponent(item.id)}`}>Programme {index + 1} {item.active ? "(actif)" : "(inactif)"}</Link>)}
    </nav>}
    <LoyaltyProgramForm key={program?.id ?? "new"} locations={overview.locations} currentLocationId={context.locationId} programId={program?.id} active={program?.active} initial={program ?? { threshold: 10, reward: "", conditions: "", locationIds: [] }} />
  </div>;
}
