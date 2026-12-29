import { NextResponse } from "next/server";
import { assertTrustedMutationRequest } from "@/lib/request-security";
import { assertPersistentPublicRateLimit } from "@/lib/public-security-store";
import { setSessionSecurityCookies } from "@/lib/session-security-server";
import { createRouteSupabaseClient } from "@/lib/supabase-server-auth";
import { readTeamRequest } from "@/lib/team-request";

const headers = { "Cache-Control":"private, no-store", "X-Content-Type-Options":"nosniff" };
const failure = () => NextResponse.json({ error:"Connexion impossible." }, { status:401, headers });

/** Authenticate without requiring an existing merchant membership. */
export async function POST(request: Request) {
  if (process.env.OKADO_TEAMS_ENABLED !== "true") return NextResponse.json({ error:"Indisponible" }, { status:404, headers });
  try {
    assertTrustedMutationRequest(request);
    const body = await readTeamRequest(request, 4096);
    if (!body || typeof body !== "object" || Array.isArray(body)) return failure();
    const input = body as Record<string, unknown>;
    if (typeof input.email !== "string" || typeof input.password !== "string" || input.email.length > 320 ||
        input.password.length < 1 || input.password.length > 1024) return failure();
    await assertPersistentPublicRateLimit(request, { key:"team-signin", limit:8, windowMs:10 * 60 * 1000 });
    const provisional = NextResponse.json({});
    const client = createRouteSupabaseClient({ request, response:provisional });
    const email = input.email.trim().toLowerCase();
    const result = await client.auth.signInWithPassword({ email, password:input.password });
    const user = result.data.user;
    if (result.error || !user?.email_confirmed_at || user.email?.trim().toLowerCase() !== email) return failure();
    const response = NextResponse.json({ ok:true }, { status:200, headers });
    for (const cookie of provisional.cookies.getAll()) response.cookies.set(cookie);
    setSessionSecurityCookies(response);
    return response;
  } catch { return failure(); }
}
