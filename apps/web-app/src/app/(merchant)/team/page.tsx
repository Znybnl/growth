import { notFound } from "next/navigation";
import { TeamView } from "@/components/merchant/team-view";
import { listTeam } from "@/lib/team-access-server";

export const dynamic = "force-dynamic";
export default async function TeamPage({ searchParams }: { searchParams: Promise<{ offset?: string }> }) {
  const raw = (await searchParams).offset ?? "0";
  if (!/^\d{1,6}$/.test(raw)) notFound();
  const offset = Number(raw);
  if (offset > 100000 || offset % 100 !== 0) notFound();
  const data = await listTeam(offset);
  if (!data) notFound();
  return <TeamView data={data} offset={offset} />;
}
