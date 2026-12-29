import { notFound } from "next/navigation";
import { LoyaltyStatisticsFixture } from "../../../../e2e/fixtures/loyalty-statistics";
export default async function Page({ searchParams }: { searchParams: Promise<{ empty?: string }> }) {
  if (process.env.NODE_ENV !== "development") notFound();
  return <LoyaltyStatisticsFixture empty={(await searchParams).empty === "1"} />;
}
