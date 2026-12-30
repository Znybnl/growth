import { notFound } from "next/navigation";
import { ParticipationFixture } from "../../../../e2e/fixtures/participation";

// A synthetic game used only by browser tests; never available in production.
export default async function CookieFreeGameFixture({ searchParams }: { searchParams: Promise<{ canada?: string; afterGain?: string; capture?: string }> }) {
  if (process.env.NODE_ENV !== "development") notFound();
  const query = await searchParams;
  const canada = query.canada === "1";
  return <ParticipationFixture mechanic="wheel" canada={canada} capture={query.capture === "1" || (canada && query.afterGain !== "1")} />;
}
