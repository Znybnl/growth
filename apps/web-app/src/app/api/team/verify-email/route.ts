import { NextResponse } from "next/server";
import { assertTrustedMutationRequest } from "@/lib/request-security";
import { assertPersistentPublicRateLimit } from "@/lib/public-security-store";
import { createRouteSupabaseClient } from "@/lib/supabase-server-auth";
import { readTeamRequest } from "@/lib/team-request";
import { resolveTeamInvitationEmail } from "@/lib/team-access-server";

const headers = { "Cache-Control":"private, no-store", "Referrer-Policy":"no-referrer", "X-Content-Type-Options":"nosniff" };
const failure = () => NextResponse.json({ error:"Impossible de préparer la vérification." }, { status:404, headers });

export async function POST(request: Request) {
  if (process.env.OKADO_TEAMS_ENABLED !== "true" || process.env.OKADO_TEAM_EMAIL_ENABLED !== "true") return failure();
  try {
    assertTrustedMutationRequest(request);
    const body = await readTeamRequest(request, 4096);
    if (!body || typeof body !== "object" || Array.isArray(body)) return failure();
    const input = body as Record<string, unknown>;
    if (typeof input.id !== "string" || typeof input.token !== "string") return failure();
    await assertPersistentPublicRateLimit(request, { key:"team-verification-email", limit:5, windowMs:10 * 60 * 1000 });
    const email = await resolveTeamInvitationEmail(input.id, input.token);
    if (!email) return failure();
    const origin = process.env.NODE_ENV === "production"
      ? new URL(process.env.NEXT_PUBLIC_APP_URL || "https://app.okado.app").origin : new URL(request.url).origin;
    if (process.env.NODE_ENV === "production" && origin !== "https://app.okado.app") return failure();
    const provisional = NextResponse.json({});
    const client = createRouteSupabaseClient({ request, response:provisional });
    const { error } = await client.auth.signInWithOtp({ email, options:{ shouldCreateUser:true, emailRedirectTo:new URL("/api/team/confirm", origin).toString() } });
    if (error) return failure();
    const response = NextResponse.json({ ok:true }, { status:200, headers });
    for (const cookie of provisional.cookies.getAll()) response.cookies.set(cookie);
    return response;
  } catch { return failure(); }
}
