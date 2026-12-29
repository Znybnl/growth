import { parseContactsQuery } from "@/lib/contacts-query.mjs";
import { CONTACTS_EXPORT_MAX_ROWS,serializeUnifiedContactsCsv } from "@/lib/contacts-export.mjs";
import { syntheticDemo1091 } from "@/lib/contacts-pglite-demo-server";

export async function GET(request:Request) {
  if(process.env.NODE_ENV!=="development") return new Response(null,{status:404});
  try {
    const params=new URL(request.url).searchParams;if(params.has("q")) throw new Error("Invalid query");
    const query=parseContactsQuery(params),demo=await syntheticDemo1091();query.q=demo.getSearch();
    const data=await demo.read({...query,page:1,perPage:CONTACTS_EXPORT_MAX_ROWS+1});
    if(data.partial||data.total>CONTACTS_EXPORT_MAX_ROWS||data.rows.length!==data.total) throw new Error("Incomplete export");
    return new Response(serializeUnifiedContactsCsv(data.rows),{headers:{"Content-Type":"text/csv; charset=utf-8","Content-Disposition":'attachment; filename="contacts-fictifs.csv"',"Cache-Control":"no-store"}});
  } catch {return new Response("Export indisponible",{status:400,headers:{"Cache-Control":"no-store"}});}
}
