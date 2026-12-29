import { notFound } from "next/navigation";
import { LoyaltyStatisticsFixture } from "../../../../e2e/fixtures/loyalty-statistics";
export default function Page() {
  if (process.env.NODE_ENV !== "development") notFound();
  return <LoyaltyStatisticsFixture />;
}
