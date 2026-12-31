import { assertTrustedMutationRequest } from "@/lib/request-security";
import { readContactsFilter } from "@/lib/contacts-filter-request";
import { syntheticDemo1091 } from "@/lib/contacts-pglite-demo-server";

export async function POST(request:Request) {
  if(process.env.NODE_ENV!=="development") return new Response(null,{status:404});
  try {
    assertTrustedMutationRequest(request);
    const query=await readContactsFilter(request),demo=await syntheticDemo1091();
    if(request.headers.get("accept")==="application/json") {
      const data=await demo.read(query);
      data.rows=data.rows.map(row=>({...row,id:demo.opaque(row.id)}));
      demo.setSearch(query.q);
      return Response.json({data,canManage:true,canExport:true,canLegacyExport:false},{headers:{"Cache-Control":"private, no-store"}});
    }
    demo.setSearch(query.q);
    const queryString=new URLSearchParams({source:query.source,marketing:query.marketing,sort:query.sort}).toString();
    return new Response(null,{status:303,headers:{Location:`/dev/contacts-sql-1091?${queryString}`,"Cache-Control":"no-store"}});
  } catch {return new Response("Recherche indisponible",{status:400,headers:{"Cache-Control":"no-store"}});}
}
