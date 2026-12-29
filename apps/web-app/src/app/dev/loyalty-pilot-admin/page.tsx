import { notFound } from "next/navigation";
import { LoyaltyPilotAdminFixture } from "../../../../e2e/fixtures/loyalty-pilot-admin";
export default function Page() {
 if (process.env.NODE_ENV !== "development") notFound();
 return <LoyaltyPilotAdminFixture />;
}
