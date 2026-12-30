import { NextResponse } from "next/server";
import { assertTrustedMutationRequest } from "@/lib/request-security";
import { releaseSyntheticDemo1091 } from "@/lib/contacts-pglite-demo-server";

export async function POST(request:Request) {
  if(process.env.NODE_ENV!=="development") return new Response(null,{status:404});
  try {
    assertTrustedMutationRequest(request);await releaseSyntheticDemo1091();
    const response=new NextResponse(null,{status:204});
    response.cookies.set("okado_demo_contacts_1091","",{httpOnly:true,sameSite:"strict",path:"/dev/contacts-sql-1091",maxAge:0});
    response.headers.set("Cache-Control","no-store");return response;
  } catch {return new Response(null,{status:400});}
}
