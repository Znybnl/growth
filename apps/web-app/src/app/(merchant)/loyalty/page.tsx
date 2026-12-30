import Link from "next/link";
import { notFound } from "next/navigation";
import { LoyaltyProgramForm } from "@/components/merchant/loyalty-program-form";
import { loyaltyOverview } from "@/lib/loyalty-repository";
import { PageHeader } from "@/components/ui/workspace";

export const dynamic = "force-dynamic";

export default async function LoyaltyPage({ searchParams }: { searchParams: Promise<{ program?: string; created?: string; new?: string }> }) {
  const [result, params] = await Promise.all([loyaltyOverview(), searchParams]);
  if (!result) notFound();
  const { overview, context } = result;
  const program = params.program ? overview.programs.find(item => item.id === params.program)
    : params.new === "1" ? undefined : overview.programs.find(item => item.active) ?? overview.programs[0];
  if (params.program && !program) notFound();
  return <div className="space-y-4 font-inter">
    <PageHeader title="Fidélité" description="Configurez votre programme et choisissez les établissements participants." />
    {overview.programs.length > 0 && <nav aria-label="Programmes de fidélité" className="rounded border border-fog bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-3"><h2 className="text-sm font-semibold">Vos programmes</h2><Link href="/loyalty?new=1" className="okado-secondary-action px-3 py-2 text-sm">Créer un programme</Link></div>
      <div className="mt-3 flex flex-wrap gap-2">{overview.programs.map(item => <Link key={item.id} aria-current={program?.id === item.id ? "page" : undefined} className="max-w-full break-words rounded border border-fog px-3 py-2 text-sm text-primary aria-[current=page]:border-aubergine aria-[current=page]:font-semibold" href={`/loyalty?program=${encodeURIComponent(item.id)}`}>{item.reward} · {item.active ? "Actif" : "Inactif"}</Link>)}</div>
    </nav>}
    <LoyaltyProgramForm key={program?.id ?? "new"} showHeader={false} locations={overview.locations} currentLocationId={context.locationId} scopeId={context.scopeId} programId={program?.id} active={program?.active} created={params.created} initial={program ?? { threshold: 10, reward: "", conditions: "", locationIds: [context.locationId] }} />
  </div>;
}
