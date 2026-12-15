import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "@/lib/supabase";
import { syncStripeMerchant } from "@/lib/stripe-billing";
import { retryStripeEvents } from "@/lib/stripe-events";
import { assertStripeEnvironment } from "@/lib/stripe-environment";

export const maxDuration = 300;
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== "Bearer " + secret)
    return NextResponse.json({error:"Non autorisé."},{status:401});
  try {
    assertStripeEnvironment();
    const retries = await retryStripeEvents(20);
    const db = getSupabaseAdmin();
    const {data,error} = await db.from("merchants").select("id")
      .not("stripe_subscription_id","is",null)
      .order("stripe_reconcile_attempted_at",{ascending:true,nullsFirst:true}).limit(20);
    if (error) throw new Error("storage_unavailable");
    let synchronized = 0, failed = 0;
    for (const merchant of data ?? []) {
      const {error: markError} = await db.from("merchants").update({
        stripe_reconcile_attempted_at:new Date().toISOString(),
      }).eq("id",merchant.id);
      if (markError) { failed++; continue; }
      try { await syncStripeMerchant(merchant.id); synchronized++; } catch { failed++; }
    }
    return NextResponse.json({ok:failed === 0 && retries.failed === 0,retries,synchronized,failed},
      {status:failed || retries.failed ? 503 : 200,headers:{"Cache-Control":"no-store"}});
  } catch { return NextResponse.json({error:"Réconciliation indisponible."},{status:503}); }
}
