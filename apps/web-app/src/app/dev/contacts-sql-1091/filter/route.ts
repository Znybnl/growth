import { assertTrustedMutationRequest } from "@/lib/request-security";
import { parseContactsQuery } from "@/lib/contacts-query.mjs";
import { syntheticDemo1091 } from "@/lib/contacts-pglite-demo-server";

export async function POST(request:Request) {
  if(process.env.NODE_ENV!=="development") return new Response(null,{status:404});
  try {
    assertTrustedMutationRequest(request);
    const length=request.headers.get("content-length");
    if(!length||!/^\d{1,4}$/.test(length)||Number(length)>4096||!request.headers.get("content-type")?.toLowerCase().startsWith("application/x-www-form-urlencoded")) throw new Error("Invalid request");
    const form=await request.formData(),values=new URLSearchParams();
    for(const [key,value] of form){if(typeof value!=="string"||values.has(key))throw new Error("Invalid form");values.append(key,value);}
    const query=parseContactsQuery(values),demo=await syntheticDemo1091();demo.setSearch(query.q);
    const queryString=new URLSearchParams({source:query.source,marketing:query.marketing,sort:query.sort}).toString();
    return new Response(null,{status:303,headers:{Location:`/dev/contacts-sql-1091?${queryString}`,"Cache-Control":"no-store"}});
  } catch {return new Response("Recherche indisponible",{status:400,headers:{"Cache-Control":"no-store"}});}
}
