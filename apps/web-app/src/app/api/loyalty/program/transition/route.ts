import { assertTrustedMutationRequest } from "@/lib/request-security";
import { readLoyaltyJson } from "@/lib/loyalty-request";
import { loyaltyEnabled } from "@/lib/loyalty-identity-server";
import { transitionLoyaltyProgram } from "@/lib/loyalty-repository";
const json=(body:object,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
export async function POST(request:Request) {
  if (!loyaltyEnabled()) return json({error:"Fidélité indisponible."},404);
  try { assertTrustedMutationRequest(request); } catch { return json({error:"Origine refusée."},403); }
  const value=await readLoyaltyJson(request);
  if (!value || typeof value!=="object" || Array.isArray(value)) return json({error:"Données invalides."},400);
  const body=value as Record<string,unknown>;
  if (Object.keys(body).some(k=>!["programId","activate"].includes(k)) || typeof body.programId!=="string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(body.programId) || typeof body.activate!=="boolean") return json({error:"Données invalides."},400);
  if (body.activate && process.env.OKADO_LOYALTY_CHECKOUT_ENABLED!=="true") return json({error:"La caisse fidélité est indisponible."},403);
  try {
    const result=await transitionLoyaltyProgram(body.programId,body.activate);
    if (result==="ok") return json({ok:true});
    if (result==="conflict") return json({error:"Un établissement possède déjà un programme actif."},409);
    if (result==="pilot") return json({error:"Tous les établissements sélectionnés doivent être habilités et rattachés au périmètre."},403);
    if (result==="billing") return json({error:"Vérifiez que l’abonnement ou l’essai est valide pour les établissements sélectionnés."},403);
    if (result==="invalid") return json({error:"Vérifiez la récompense, le seuil et les établissements enregistrés."},400);
    return json({error:"Modification impossible. Vérifiez vos droits, votre abonnement et les établissements autorisés."},403);
  } catch { return json({error:"Modification indisponible. Réessayez."},503); }
}
