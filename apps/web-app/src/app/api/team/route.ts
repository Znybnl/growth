import { assertTrustedMutationRequest } from "@/lib/request-security";
import { assertPersistentPublicRateLimit } from "@/lib/public-security-store";
import { acceptTeamInvitation, changeTeamAccess, issueTeamInvitation, revokeTeamInvitation } from "@/lib/team-access-server";
import { readTeamRequest } from "@/lib/team-request";

const headers = { "Cache-Control": "private, no-store", "Referrer-Policy": "no-referrer", "X-Content-Type-Options": "nosniff" };
const reply = (body: object, status: number) => Response.json(body, { status, headers });
const record = (value: unknown): value is Record<string, unknown> => Boolean(value) && typeof value === "object" && !Array.isArray(value);
const locations = (value: unknown): value is string[] => Array.isArray(value) && value.length <= 100 && value.every(id => typeof id === "string" && id.length > 0 && id.length <= 200);

/** All identity and authorization are rechecked in the server and SQL layers. */
export async function POST(request: Request) {
  if (process.env.OKADO_TEAMS_ENABLED !== "true") return reply({ error: "Indisponible" }, 404);
  try { assertTrustedMutationRequest(request); } catch { return reply({ error: "Interdit" }, 403); }
  try {
    const input = await readTeamRequest(request);
    if (!record(input) || typeof input.action !== "string") return reply({ error: "Requête invalide" }, 400);
    await assertPersistentPublicRateLimit(request, { key: "team-action", limit: 30, windowMs: 10 * 60 * 1000 });
    if (input.action === "issue" && typeof input.email === "string" && typeof input.role === "string" && locations(input.locations)) {
      const result = await issueTeamInvitation({ email: input.email, role: input.role, locations: input.locations });
      return result ? reply(result, 201) : reply({ error: "Indisponible" }, 404);
    }
    if (input.action === "revoke-invitation" && typeof input.id === "string") {
      return await revokeTeamInvitation(input.id) ? reply({ ok: true }, 200) : reply({ error: "Indisponible" }, 404);
    }
    if (input.action === "accept" && typeof input.id === "string" && typeof input.token === "string") {
      return await acceptTeamInvitation(input.id, input.token) ? reply({ ok: true }, 200) : reply({ error: "Indisponible" }, 404);
    }
    if (["update", "suspend", "reactivate", "revoke"].includes(input.action) && typeof input.userId === "string" &&
        (input.role === null || typeof input.role === "string") && locations(input.locations)) {
      const action = input.action as "update" | "suspend" | "reactivate" | "revoke";
      return await changeTeamAccess({ userId: input.userId, action, role: input.role, locations: input.locations })
        ? reply({ ok: true }, 200) : reply({ error: "Indisponible" }, 404);
    }
    return reply({ error: "Requête invalide" }, 400);
  } catch { return reply({ error: "Indisponible" }, 404); }
}
