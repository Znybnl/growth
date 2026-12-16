"use client";
import { useState } from "react";

export function AdminBillingSyncButton({merchantId}:{merchantId:string}) {
  const [busy,setBusy] = useState(false);
  const [message,setMessage] = useState("");
  async function sync() {
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/admin/merchants/" + encodeURIComponent(merchantId) + "/billing-sync",{method:"POST"});
      const body = await response.json() as {error?:string};
      setMessage(response.ok ? "Synchronisé." : body.error ?? "Synchronisation impossible.");
    } catch { setMessage("Synchronisation impossible."); }
    finally { setBusy(false); }
  }
  return <div><button type="button" className="okado-secondary-action px-3 text-xs" disabled={busy} onClick={sync}>
    {busy ? "Synchronisation…" : "Synchroniser Stripe"}</button>
    {message && <p role="status" className="text-xs">{message}</p>}</div>;
}
