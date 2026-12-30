import { after } from "next/server";
import { syntheticDemo1091 } from "@/lib/contacts-pglite-demo-server";
import { assertTrustedMutationRequest } from "@/lib/request-security";

export async function POST(request:Request) {
  if (process.env.NODE_ENV!=="development") return new Response(null,{status:404});
  try {
    assertTrustedMutationRequest(request);
    const bytes=Number(request.headers.get("content-length"));
    if (!Number.isInteger(bytes) || bytes<1 || bytes>64 ||
        !request.headers.get("content-type")?.startsWith("application/x-www-form-urlencoded")) throw new Error("Invalid body");
    const form=await request.formData();
    const action=form.get("action");
    if (Array.from(form.keys()).length!==1) throw new Error("Invalid operation");
    const demo=await syntheticDemo1091();
    if (action==="game") {
      await demo.recordGame(after);
      demo.setSearch("Jeu de recette");
    } else if (action==="stamp") {
      await demo.recordStamp();
      demo.setSearch("Camille Martin");
    } else if (action==="restrict") {
      await demo.restrictDemoCard();
      demo.setSearch("louise.robert@example.test");
    } else if (action==="pause") {
      await demo.pauseHistory();
      demo.setSearch("");
    } else throw new Error("Invalid operation");
    return new Response(null,{status:303,headers:{Location:"/dev/contacts-sql-1091","Cache-Control":"no-store"}});
  } catch {
    return new Response("Opération fictive indisponible",{status:400,headers:{"Cache-Control":"no-store"}});
  }
}
