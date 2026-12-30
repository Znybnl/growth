"use client";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { DialogShell } from "@/components/ui/dialog";
import type { LeadStatus } from "@/lib/types";

export function LeadPrizeActions({ leadId, status, hasPrize, purchaseRequired, isExpired = false, contactPending = false }: {
  leadId: string; status: LeadStatus | null; hasPrize: boolean; purchaseRequired: boolean; isExpired?: boolean; contactPending?: boolean;
}) {
  const router = useRouter();
  const dialogTitleId = useId();
  const dialogDescriptionId = useId();
  const [confirmingPurchase, setConfirmingPurchase] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (contactPending || status === null) return null;
  if (!hasPrize) return <span className="text-sm text-[#7b8496]">Aucun lot</span>;
  async function submit(action: "redeem" | "reset", purchaseConfirmed = false) {
    setPending(true); setError(null);
    try {
      const response = await fetch(`/api/merchant/leads/${leadId}/${action}`, {
        method: "POST",
        ...(purchaseConfirmed ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify({ purchaseConfirmed }) } : {}),
      });
      const payload = await response.json() as { error?: string };
      if (!response.ok) throw new Error(payload.error ?? "Action impossible");
      router.refresh();
    } catch (err) { setError(err instanceof Error ? err.message : "Action impossible"); }
    finally { setPending(false); }
  }
  const classes = "inline-flex h-10 w-[150px] max-w-full items-center justify-center rounded-[4px] px-3 text-xs font-semibold leading-tight transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-45";
  return <div className="min-w-0 space-y-2 md:min-w-[250px]"><div className="flex flex-wrap gap-2">
    <button type="button" onClick={() => purchaseRequired ? setConfirmingPurchase(true) : void submit("redeem")} disabled={pending || status === "redeemed" || isExpired} title={isExpired ? "Lot expiré" : undefined} className={`${classes} bg-aubergine text-white`}>Marquer récupéré</button>
    <button type="button" onClick={() => submit("reset")} disabled={pending || status === "claimed"} className={`${classes} border border-[#d7e0ed] bg-white text-[#182033]`}>Réinitialiser</button>
  </div>{error ? <p role="alert" className="text-xs font-semibold text-[#c2410c]">{error}</p> : null}
    <DialogShell open={confirmingPurchase} onClose={() => setConfirmingPurchase(false)} labelledBy={dialogTitleId} describedBy={dialogDescriptionId} className="max-w-lg p-6">
      <h2 id={dialogTitleId} className="text-xl font-semibold text-carbon">Confirmer l’achat</h2>
      <p id={dialogDescriptionId} className="mt-3 text-sm leading-6 text-ash">Ce lot exige un achat. Confirmez que vous avez vérifié l’achat avant de remettre le lot.</p>
      <div className="mt-6 flex flex-wrap justify-end gap-3">
        <button type="button" onClick={() => setConfirmingPurchase(false)} className="okado-secondary-action px-4 text-sm">Annuler</button>
        <button type="button" onClick={() => { setConfirmingPurchase(false); void submit("redeem", true); }} className="okado-primary-action px-4 text-sm">Achat vérifié</button>
      </div>
    </DialogShell>
  </div>;
}
