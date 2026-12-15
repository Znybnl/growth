"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function StripeAffiliateReviewButton({eventId}: {eventId: string}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function retry() {
    if (busy) return;
    setBusy(true);
    try {
      const response = await fetch("/api/admin/stripe-billing/review/" + encodeURIComponent(eventId), {method:"POST"});
      setMessage(response.ok ? "Réexamen demandé." : "Réexamen impossible ou déjà demandé.");
      if (response.ok) router.refresh();
    } catch { setMessage("Réexamen indisponible."); }
    finally { setBusy(false); }
  }
  return <div><button type="button" className="okado-secondary-action px-3" disabled={busy} onClick={retry}>
    {busy ? "Réexamen…" : "Relancer le calcul"}
  </button><p role="status">{message}</p></div>;
}
