import { notFound } from "next/navigation";
import { LoyaltyFixture } from "../../../../e2e/fixtures/loyalty";
export default function Page() {
  if (process.env.NODE_ENV !== "development") notFound();
  return <LoyaltyFixture />;
}
