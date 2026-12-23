import { redirect } from "next/navigation";
import { requireAuthenticatedSession } from "@/lib/auth";
import { isSaasAdminEmail } from "@/lib/admin";
import { LoyaltyPilotAdmin } from "@/components/merchant/loyalty-pilot-admin";

export const dynamic = "force-dynamic";
export default async function LoyaltyPilotAdminPage() {
  const session = await requireAuthenticatedSession();
  if (!isSaasAdminEmail(session.user.email)) redirect("/");
  return <LoyaltyPilotAdmin />;
}
