import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";

export function GET() {
  if(process.env.NODE_ENV!=="development") return new Response(null,{status:404});
  const response=new NextResponse(null,{status:303,headers:{Location:"/dev/contacts-sql-1091"}});
  response.cookies.set("okado_demo_contacts_1091",randomUUID(),{httpOnly:true,sameSite:"strict",path:"/dev/contacts-sql-1091",maxAge:8*60*60});
  response.headers.set("Cache-Control","private, no-store");
  return response;
}
