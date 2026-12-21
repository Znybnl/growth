import { notFound } from "next/navigation";
import { TeamAcceptView } from "@/components/merchant/team-accept-view";

export const dynamic = "force-dynamic";
export default function TeamAcceptPage() {
  if (process.env.OKADO_TEAMS_ENABLED !== "true") notFound();
  return <TeamAcceptView emailEnabled={process.env.OKADO_TEAM_EMAIL_ENABLED === "true"} />;
}
