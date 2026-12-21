import { notFound } from "next/navigation";
import { TeamAcceptView } from "@/components/merchant/team-accept-view";

export default function TeamAcceptProof() {
  if (process.env.NODE_ENV !== "development") notFound();
  return <TeamAcceptView emailEnabled />;
}
