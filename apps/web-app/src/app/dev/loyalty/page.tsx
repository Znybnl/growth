import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { LoyaltyFixture } from "../../../../e2e/fixtures/loyalty";
export default async function Page({ searchParams }: { searchParams: Promise<{ multisite?: string }> }) {
  if (process.env.NODE_ENV !== "development") notFound();
  const multisite = (await searchParams).multisite === "1";
  const activeLocationId = multisite ? (await cookies()).get("okado-loyalty-test-site")?.value ?? "site-a" : undefined;
  return <LoyaltyFixture activeLocationId={activeLocationId} />;
}
