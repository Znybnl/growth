import { assertTrustedMutationRequest } from "@/lib/request-security";
import { parseLoyaltyProgram } from "@/lib/loyalty-program";
import { saveLoyaltyProgram } from "@/lib/loyalty-repository";

export async function POST(request: Request) {
  try { assertTrustedMutationRequest(request); } catch { return Response.json({ error: "Origine refusée." }, { status: 403 }); }
  let value: unknown;
  try { value = await request.json(); } catch { return Response.json({ error: "Données invalides." }, { status: 400 }); }
  const input = parseLoyaltyProgram(value);
  const id = (value && typeof value === "object" && !Array.isArray(value)) ? (value as Record<string, unknown>).programId : undefined;
  if (!input || !(id === null || (typeof id === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)))) return Response.json({ error: "Données invalides." }, { status: 400 });
  try {
    const saved = await saveLoyaltyProgram(input, id);
    return saved ? Response.json({ id: saved }) : Response.json({ error: "Accès refusé." }, { status: 403 });
  } catch { return Response.json({ error: "Enregistrement indisponible." }, { status: 500 }); }
}
