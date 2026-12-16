import { NextResponse } from "next/server";
import { getAuthenticatedSession } from "@/lib/auth";
import { isSaasAdminEmail } from "@/lib/admin";
import { assertTrustedMutationRequest } from "@/lib/request-security";
import { getSupabaseAdmin } from "@/lib/supabase";
import { getStripeClient } from "@/lib/stripe";
import { stripeLiveMode } from "@/lib/stripe-billing";
import { processStripeEvent } from "@/lib/stripe-events";

export async function POST(request: Request, {params}: {params: Promise<{eventId: string}>}) {
  try { assertTrustedMutationRequest(request); } catch { return NextResponse.json({error:"Origine refusée."},{status:403}); }
  const session = await getAuthenticatedSession();
  if (!session) return NextResponse.json({error:"Authentification requise."},{status:401});
  if (!isSaasAdminEmail(session.user.email)) return NextResponse.json({error:"Accès refusé."},{status:403});
  const {eventId} = await params;
  if (!/^evt_[a-zA-Z0-9_]{1,200}$/.test(eventId)) return NextResponse.json({error:"Référence invalide."},{status:400});
  try {
    const event = await getStripeClient().events.retrieve(eventId);
    if (event.livemode !== stripeLiveMode() || event.type !== "invoice.paid")
      return NextResponse.json({error:"Événement incompatible."},{status:409});
    const {data,error} = await getSupabaseAdmin().rpc("request_stripe_affiliate_review",{
      p_event:eventId,p_actor:session.user.id,
    });
    if (error) throw new Error("storage_unavailable");
    if (!data) return NextResponse.json({error:"Cet événement ne peut pas être repris."},{status:409});
    // The durable queue also permits recovery if this request is interrupted.
    try { await processStripeEvent(event); } catch { /* the scheduled retry will resume */ }
    return NextResponse.json({queued:true},{status:202,headers:{"Cache-Control":"no-store"}});
  } catch { return NextResponse.json({error:"Reprise indisponible."},{status:503}); }
}
