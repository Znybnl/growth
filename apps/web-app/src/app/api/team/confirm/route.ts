import { NextResponse } from "next/server";
import { createRouteSupabaseClient } from "@/lib/supabase-server-auth";
import { setSessionSecurityCookies } from "@/lib/session-security-server";

export async function GET(request: Request) {
  if (process.env.OKADO_TEAMS_ENABLED !== "true" || process.env.OKADO_TEAM_EMAIL_ENABLED !== "true") return new Response("Indisponible", { status:404 });
  const origin = process.env.NODE_ENV === "production" ? "https://app.okado.app" : new URL(request.url).origin;
  const failed = () => NextResponse.redirect(new URL("/team/verified?error=1", origin), { headers:{ "Cache-Control":"private, no-store", "Referrer-Policy":"no-referrer" } });
  try {
    const codes = new URL(request.url).searchParams.getAll("code");
    if (codes.length !== 1 || !codes[0] || codes[0].length > 4096) return failed();
    const response = NextResponse.redirect(new URL("/team/verified", origin), { headers:{ "Cache-Control":"private, no-store", "Referrer-Policy":"no-referrer" } });
    const client = createRouteSupabaseClient({ request, response });
    const { data, error } = await client.auth.exchangeCodeForSession(codes[0]);
    if (error || !data.user?.email_confirmed_at || !data.user.email) return failed();
    setSessionSecurityCookies(response);
    return response;
  } catch { return failed(); }
}
