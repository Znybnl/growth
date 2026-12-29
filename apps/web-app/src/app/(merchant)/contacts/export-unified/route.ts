import { parseContactsQuery } from "@/lib/contacts-query.mjs";
import { CONTACTS_EXPORT_MAX_ROWS, serializeUnifiedContactsCsv } from "@/lib/contacts-export.mjs";
import { readHistoricalContacts } from "@/lib/contacts-history-server";

export async function GET(request:Request) {
  let query;
  try { query=parseContactsQuery(new URL(request.url).searchParams); }
  catch { return new Response("Paramètres invalides",{status:400,headers:{"Cache-Control":"no-store"}}); }
  let data;
  try { data=await readHistoricalContacts({...query,page:1,perPage:CONTACTS_EXPORT_MAX_ROWS+1},{forExport:true}); }
  catch { return new Response("Export indisponible",{status:503,headers:{"Cache-Control":"no-store"}}); }
  if (!data) return new Response("Indisponible",{status:404,headers:{"Cache-Control":"no-store"}});
  if (data.partial) return new Response("Export indisponible : certaines sources ne sont pas accessibles.",{status:503,headers:{"Cache-Control":"no-store"}});
  if (data.total>CONTACTS_EXPORT_MAX_ROWS) return new Response("Affinez les filtres pour exporter au maximum 1 000 contacts.",{status:413,headers:{"Cache-Control":"no-store"}});
  if (data.rows.length!==data.total) return new Response("Export indisponible",{status:503,headers:{"Cache-Control":"no-store"}});
  return new Response(serializeUnifiedContactsCsv(data.rows),{headers:{"Content-Type":"text/csv; charset=utf-8","Content-Disposition":'attachment; filename="contacts-unifies.csv"',"Cache-Control":"private, no-store","X-Content-Type-Options":"nosniff"}});
}
