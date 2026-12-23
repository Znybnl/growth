import { appleUpdatedPass } from "@/lib/apple-wallet-update-server";
export const runtime="nodejs";
type Context={params:Promise<{passType:string;serial:string}>};
export async function GET(request:Request,{params}:Context) {
  const headers=new Headers({"Cache-Control":"private, no-store", "X-Content-Type-Options":"nosniff"});
  if (process.env.OKADO_LOYALTY_APPLE_WALLET_UPDATES_ENABLED!=="true") return new Response(null,{status:404,headers});
  try {
    const {passType,serial}=await params;
    const result=await appleUpdatedPass(passType,serial,request.headers.get("authorization"),request.headers.get("if-modified-since"));
    if (result.status===401) return new Response(null,{status:401,headers});
    headers.set("Last-Modified",result.modified.toUTCString());
    if (result.status===304) return new Response(null,{status:304,headers});
    headers.set("Content-Type","application/vnd.apple.pkpass");
    return new Response(new Uint8Array(result.pass),{status:200,headers});
  } catch { return new Response(null,{status:503,headers}); }
}
