import { notFound } from "next/navigation";
import { TeamVerifiedView } from "@/components/merchant/team-verified-view";
import { createAppRouterSupabaseServerClient } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";
export default async function TeamVerifiedPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  if (process.env.OKADO_TEAMS_ENABLED !== "true" || process.env.OKADO_TEAM_EMAIL_ENABLED !== "true") notFound();
  let failed = Boolean((await searchParams).error);
  if (!failed) {
    try {
      const { data, error } = await (await createAppRouterSupabaseServerClient()).auth.getUser();
      failed = Boolean(error || !data.user?.email_confirmed_at || !data.user.email);
    } catch { failed = true; }
  }
  return <TeamVerifiedView failed={failed} />;
}
