import { notFound } from "next/navigation";
import { TeamVerifiedView } from "@/components/merchant/team-verified-view";

export default async function TeamVerifiedProof({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (process.env.NODE_ENV !== "development") notFound();
  return <TeamVerifiedView failed={Boolean((await searchParams).error)} />;
}
