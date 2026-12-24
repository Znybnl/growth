import { appleChanged } from "@/lib/apple-wallet-update-server";
export const runtime="nodejs";
type Context={params:Promise<{device:string;passType:string}>};
export async function GET(request:Request,{params}:Context) {
  const headers={"Cache-Control":"private, no-store"};
  if (process.env.OKADO_LOYALTY_APPLE_WALLET_UPDATES_ENABLED!=="true") return new Response(null,{status:404,headers});
  try {
    const {device,passType}=await params, since=new URL(request.url).searchParams.get("passesUpdatedSince");
    const data=await appleChanged(passType,device,since);
    return data ? Response.json(data,{headers}) : new Response(null,{status:204,headers});
  } catch { return new Response(null,{status:503,headers}); }
}
