import { randomUUID } from "node:crypto";
import { NextResponse, type NextRequest } from "next/server";

export function GET(request:NextRequest) {
  if(process.env.NODE_ENV!=="development") return new Response(null,{status:404});
  const path = request.nextUrl.searchParams.get("live") === "1" ? "/dev/contacts-sql-1091?live=1" : "/dev/contacts-sql-1091";
  const response=new NextResponse(null,{status:303,headers:{Location:path}});
  const existing=request.cookies.get("okado_demo_contacts_1091")?.value ?? "";
  if(!/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(existing))
    response.cookies.set("okado_demo_contacts_1091",randomUUID(),{httpOnly:true,sameSite:"strict",path:"/dev/contacts-sql-1091",maxAge:8*60*60});
  response.headers.set("Cache-Control","private, no-store");
  return response;
}
