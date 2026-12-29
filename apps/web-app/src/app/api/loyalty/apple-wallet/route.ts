import { NextResponse, type NextRequest } from "next/server";
import { readLoyaltyJson } from "@/lib/loyalty-request";
import { isLoyaltyScope } from "@/lib/loyalty-identity-service";
import { appleWalletConfigured, issueAppleWalletPass } from "@/lib/apple-wallet-service";

export const runtime="nodejs";
const cookieName=process.env.NODE_ENV==="production"?"__Host-okado-loyalty":"okado-loyalty";
const json=(body: object,status: number)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
export async function POST(request: NextRequest) {
  if (!appleWalletConfigured()) return json({error:"Indisponible"},404);
  if (request.headers.get("origin")!==request.nextUrl.origin) return json({error:"Origine refusée"},403);
  if (Number(request.headers.get("content-length") || 0)>2048) return json({error:"Requête invalide"},400);
  const body: unknown=await readLoyaltyJson(request);
  if (!body || typeof body!=="object" || Array.isArray(body)) return json({error:"Requête invalide"},400);
  const value=body as Record<string,unknown>;
  if (Object.keys(value).some(key=>key!=="scope"&&key!=="programId") || typeof value.scope!=="string" || !isLoyaltyScope(value.scope) ||
      typeof value.programId!=="string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value.programId)) return json({error:"Requête invalide"},400);
  try {
    const pass=await issueAppleWalletPass(value.scope,request.cookies.get(cookieName)?.value || "",value.programId);
    if (!pass) return json({error:"Carte indisponible ou session expirée"},403);
    return new Response(new Uint8Array(pass),{status:200,headers:{"Content-Type":"application/vnd.apple.pkpass","Content-Disposition":"attachment; filename=carte-fidelite.pkpass","Cache-Control":"private, no-store, max-age=0","X-Content-Type-Options":"nosniff"}});
  } catch { return json({error:"Carte momentanément indisponible"},503); }
}
