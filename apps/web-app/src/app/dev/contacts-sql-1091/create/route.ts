import { after } from "next/server";
import { assertTrustedMutationRequest } from "@/lib/request-security";
import { syntheticDemo1091 } from "@/lib/contacts-pglite-demo-server";
import { manualJson,manualSaveResponse,parseManualAnchor,readManualSubmission } from "@/lib/contacts-manual-b2";

export async function POST(request:Request) {
  if(process.env.NODE_ENV!=="development") return new Response(null,{status:404});
  try {
    assertTrustedMutationRequest(request);
    if (request.headers.get("accept") === "application/json") {
      const input=await readManualSubmission(request);
      if (!input) return manualJson({code:"invalid"},400);
      if (!/@example\.test$/i.test(input.email)) return manualJson({code:"invalid",field:"email"},422);
      const demo=await syntheticDemo1091();
      const target=input.target ? parseManualAnchor(demo.anchor(input.target)) : null;
      if (input.target && !target) return manualJson({code:"unavailable"},404);
      return await manualSaveResponse(await demo.save(input,target,after),"/dev/contacts-sql-1091",async value=>demo.opaque(value));
    }
    const length=request.headers.get("content-length");
    if(!length||!/^\d{1,4}$/.test(length)||Number(length)>4096||!request.headers.get("content-type")?.toLowerCase().startsWith("application/x-www-form-urlencoded")) throw new Error("Invalid request");
    const form=await request.formData(),email=form.get("email");
    const target=form.get("target");
    if(typeof email!=="string"||form.getAll("email").length!==1||form.getAll("target").length>1||[...form.keys()].some(key=>key!=="email"&&key!=="target")) throw new Error("Invalid address");
    const demo=await syntheticDemo1091();
    if(target!==null) {
      const anchor=typeof target==="string" ? demo.anchor(target) : null;
      if(!anchor) throw new Error("Invalid synthetic contact");
      await demo.edit(anchor,email.trim(),after);
      demo.setSearch(email.trim());
    } else {
      await demo.add(email.trim(),after);
      demo.setSearch("");
    }
    return new Response(null,{status:303,headers:{Location:"/dev/contacts-sql-1091","Cache-Control":"no-store"}});
  } catch {
    if (request.headers.get("accept") === "application/json") return manualJson({code:"unavailable"},503);
    return new Response(null,{status:303,headers:{Location:"/dev/contacts-sql-1091/new?error=1","Cache-Control":"no-store"}});
  }
}
