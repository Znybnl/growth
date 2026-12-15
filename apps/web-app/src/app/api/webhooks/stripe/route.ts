import { NextResponse } from "next/server";
import { getStripeClient, getStripeWebhookSecret } from "@/lib/stripe";
import { processStripeEvent } from "@/lib/stripe-events";
import { stripeLiveMode } from "@/lib/stripe-billing";
import type Stripe from "stripe";

export async function POST(request: Request) {
  const signature = request.headers.get("stripe-signature");
  if (!signature) return NextResponse.json({ error: "Signature invalide." }, { status: 400 });
  const payload = await request.text();
  let stripe: Stripe, secret: string;
  try { stripe = getStripeClient(); secret = getStripeWebhookSecret(); stripeLiveMode(); }
  catch { return NextResponse.json({error:"Service indisponible."},{status:503}); }
  let event: Stripe.Event;
  try { event = stripe.webhooks.constructEvent(payload, signature, secret); }
  catch { return NextResponse.json({ error: "Signature invalide." }, { status: 400 }); }
  try {
    if (event.livemode !== stripeLiveMode()) return NextResponse.json({ error: "Mode invalide." }, { status: 400 });
    await processStripeEvent(event);
    return NextResponse.json({ received: true });
  } catch {
    return NextResponse.json({ error: "Traitement temporairement indisponible." }, { status: 503 });
  }
}
