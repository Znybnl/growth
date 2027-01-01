import { NextResponse, type NextRequest } from "next/server";
import { readLoyaltyJson } from "@/lib/loyalty-request";
import { isLoyaltyScope } from "@/lib/loyalty-identity-service";
import { googleWalletConfigured, issueGoogleWalletLink, googleWalletViewStatus } from "@/lib/google-wallet-customer-service";
export const runtime="nodejs";
const cookieName=process.env.NODE_ENV==="production"?"__Host-okado-loyalty":"okado-loyalty";
const json=(body:object,status:number)=>NextResponse.json(body,{status,headers:{"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
export async function POST(request:NextRequest) {
 if(!googleWalletConfigured()) return json({error:"Indisponible"},404);
 if(request.headers.get("origin")!==request.nextUrl.origin) return json({error:"Origine refusée"},403);
 if(Number(request.headers.get("content-length")||0)>2048) return json({error:"Requête invalide"},400);
 const body:unknown=await readLoyaltyJson(request);
 if(!body || typeof body!=="object" || Array.isArray(body)) return json({error:"Requête invalide"},400);
 const value=body as Record<string,unknown>;
 if(Object.keys(value).some(key=>key!=="scope"&&key!=="programId"&&key!=="action") || (value.action!==undefined && value.action!=="status") || typeof value.scope!=="string" || !isLoyaltyScope(value.scope) || typeof value.programId!=="string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value.programId)) return json({error:"Requête invalide"},400);
 if(value.action==="status") {const status=await googleWalletViewStatus(value.scope,request.cookies.get(cookieName)?.value||"",value.programId);return json(status ?? {status:"unknown"},200);}
 try { const url=await issueGoogleWalletLink(value.scope,request.cookies.get(cookieName)?.value||"",value.programId,request.nextUrl.origin); return url?json({url},200):json({error:"Carte indisponible ou session expirée"},403); }
 catch {return json({error:"Carte momentanément indisponible"},503);}
}
