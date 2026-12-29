import { appleRegistration } from "@/lib/apple-wallet-update-server";
import { readLoyaltyJson } from "@/lib/loyalty-request";
export const runtime="nodejs";
type Context={params:Promise<{device:string;passType:string;serial:string}>};
const response=(status:number)=>new Response(null,{status,headers:{"Cache-Control":"private, no-store"}});

export async function POST(request:Request,{params}:Context) {
  if (process.env.OKADO_LOYALTY_APPLE_WALLET_UPDATES_ENABLED!=="true") return response(404);
  const body=await readLoyaltyJson(request,2048);
  if (!body || typeof body!=="object" || Array.isArray(body) || Object.keys(body).some(k=>k!=="pushToken") || typeof (body as {pushToken?:unknown}).pushToken!=="string") return response(400);
  try { const {device,passType,serial}=await params; return response(await appleRegistration(passType,serial,device,request.headers.get("authorization"),(body as {pushToken:string}).pushToken)); }
  catch { return response(503); }
}
export async function DELETE(request:Request,{params}:Context) {
  if (process.env.OKADO_LOYALTY_APPLE_WALLET_UPDATES_ENABLED!=="true") return response(404);
  try { const {device,passType,serial}=await params; return response(await appleRegistration(passType,serial,device,request.headers.get("authorization"),null)); }
  catch { return response(503); }
}
