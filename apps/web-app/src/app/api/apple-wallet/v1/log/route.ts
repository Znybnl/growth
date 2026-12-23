import { readLoyaltyJson } from "@/lib/loyalty-request";
export const runtime="nodejs";
// Device-supplied log text can contain credentials. Accept the protocol call,
// but never write or export its untrusted contents.
export async function POST(request:Request) {
  const headers={"Cache-Control":"private, no-store"};
  if (process.env.OKADO_LOYALTY_APPLE_WALLET_UPDATES_ENABLED!=="true") return new Response(null,{status:404,headers});
  const value=await readLoyaltyJson(request,4096);
  if (!value || typeof value!=="object" || Array.isArray(value) || !Array.isArray((value as {logs?:unknown}).logs)) return new Response(null,{status:400,headers});
  return new Response(null,{status:200,headers});
}
