import { NextResponse } from "next/server";
import { getAuthenticatedSession } from "@/lib/auth";
import { isSaasAdminEmail } from "@/lib/admin";
import { assertTrustedMutationRequest } from "@/lib/request-security";
import { getSupabaseAdmin } from "@/lib/supabase";
import { syncStripeMerchant } from "@/lib/stripe-billing";

export async function POST(request: Request, {params}: {params: Promise<{merchantId:string}>}) {
  try { assertTrustedMutationRequest(request); } catch { return NextResponse.json({error:"Origine refusée."},{status:403}); }
  const session = await getAuthenticatedSession();
  if (!session) return NextResponse.json({error:"Authentification requise."},{status:401});
  if (!isSaasAdminEmail(session.user.email)) return NextResponse.json({error:"Accès refusé."},{status:403});
  const {merchantId} = await params;
  try {
    const db = getSupabaseAdmin();
    const {data: action,error} = await db.from("stripe_billing_admin_actions").insert({
      merchant_id:merchantId,actor_id:session.user.id,action:"resync",status:"pending",
    }).select("id").single();
    if (error || !action) throw new Error("storage_unavailable");
    try {
      await syncStripeMerchant(merchantId);
      const {error: finish} = await db.from("stripe_billing_admin_actions").update({
        status:"completed",finished_at:new Date().toISOString(),
      }).eq("id",action.id);
      if (finish) throw new Error("storage_unavailable");
    } catch {
      await db.from("stripe_billing_admin_actions").update({status:"failed",finished_at:new Date().toISOString()}).eq("id",action.id);
      throw new Error("sync_failed");
    }
    return NextResponse.json({ok:true});
  } catch { return NextResponse.json({error:"Synchronisation impossible. Vérifiez le rattachement et réessayez."},{status:409}); }
}
