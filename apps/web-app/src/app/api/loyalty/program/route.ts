import { assertTrustedMutationRequest } from "@/lib/request-security";
import { parseLoyaltyProgram } from "@/lib/loyalty-program";
import { saveLoyaltyProgram } from "@/lib/loyalty-repository";

export async function POST(request: Request) {
  try { assertTrustedMutationRequest(request); } catch { return Response.json({ error: "Origine refusée." }, { status: 403 }); }
  let value: unknown;
  try { value = await request.json(); } catch { return Response.json({ error: "Données invalides." }, { status: 400 }); }
  const input = parseLoyaltyProgram(value);
  const id = (value && typeof value === "object" && !Array.isArray(value)) ? (value as Record<string, unknown>).programId : undefined;
  const requestId = (value && typeof value === "object" && !Array.isArray(value)) ? (value as Record<string, unknown>).requestId : undefined;
  if (!input || !(id === null || (typeof id === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)))) return Response.json({ error: "Données invalides." }, { status: 400 });
  if (requestId !== undefined && (id !== null || typeof requestId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(requestId))) return Response.json({ error: "Données invalides." }, { status: 400 });
  try {
    const saved = await saveLoyaltyProgram(input, id, requestId as string | undefined);
    return saved ? Response.json({ id: saved }) : Response.json({ error: "Accès refusé." }, { status: 403 });
  } catch { return Response.json({ error: "Enregistrement indisponible." }, { status: 500 }); }
}
