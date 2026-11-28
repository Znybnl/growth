"use client";

import { Check, ChevronRight, CircleAlert, LockKeyhole, ShieldCheck } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { PublicRedemptionView } from "@/lib/public-redemption-context";
import { CashierRedemptionContext } from "@/lib/types";
import { redeemedStatusLabel } from "@/lib/redemption-status-label";

type LookupStatus = "loading" | "ready" | "not_found" | "rate_limited" | "unavailable" | "error";

function getCodeFromPath() {
  if (typeof window === "undefined") return "";
  const segment = window.location.pathname.split("/").pop() ?? "";
  try {
    return decodeURIComponent(segment).trim();
  } catch {
    return segment.trim();
  }
}

type Phase = "ready" | "pin" | "confirm" | "redeemed";

function formatDateTime(value?: string) {
  if (!value) return "";
  return new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value));
}

function statusContent(status: CashierRedemptionContext["status"], redeemedAt?: string) {
  switch (status) {
    case "redeemed":
      return { label: redeemedStatusLabel(redeemedAt), tone: "border-[#f2c8c8] bg-[#fff5f5] text-[#8f1d1d]" };
    case "expired":
      return { label: "Lot expiré", tone: "border-[#f0dfaa] bg-[#fff9e8] text-[#74570b]" };
    case "not_available":
      return { label: "Lot pas encore disponible", tone: "border-[#f0dfaa] bg-[#fff9e8] text-[#74570b]" };
    case "available":
      return { label: "Lot disponible", tone: "border-[#b7e4c7] bg-[#f0fbf3] text-[#126b40]" };
    default:
      return { label: "Code de retrait invalide", tone: "border-[#f2c8c8] bg-[#fff5f5] text-[#8f1d1d]" };
  }
}

export function ExpressRedemption() {
  const [code] = useState(getCodeFromPath);
  const pinInputRef = useRef<HTMLInputElement>(null);
  const [context, setContext] = useState<PublicRedemptionView | null>(null);
  const [lookupStatus, setLookupStatus] = useState<LookupStatus>("loading");
  const [lookupAttempt, setLookupAttempt] = useState(0);
  const [phase, setPhase] = useState<Phase>("ready");
  const [pin, setPin] = useState("");
  const [forceReason, setForceReason] = useState("");
  const [purchaseConfirmed, setPurchaseConfirmed] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void fetch(`/api/public/redeem/${encodeURIComponent(code)}`, { cache: "no-store" })
      .then(async (response) => {
        const payload = (await response.json().catch(() => null)) as { context?: PublicRedemptionView } | null;
        if (!active) return;
        if (!response.ok || !payload?.context) {
          setLookupStatus(response.status === 404 ? "not_found" : response.status === 429 ? "rate_limited" : response.status === 503 ? "unavailable" : "error");
          return;
        }
        setContext(payload.context);
        setLookupStatus("ready");
      })
      .catch(() => {
        if (active) setLookupStatus("error");
      });
    return () => { active = false; };
  }, [code, lookupAttempt]);

  if (!context) {
    const copy = {
      loading: { title: "Vérification du retrait", message: "Nous vérifions les informations du gain…" },
      ready: { title: "Vérification du retrait", message: "Nous vérifions les informations du gain…" },
      not_found: { title: "QR code introuvable", message: "Ce code ne correspond à aucun gain disponible." },
      rate_limited: { title: "Consultation momentanément limitée", message: "Trop de consultations ont été effectuées depuis cette connexion. Réessayez dans quelques minutes." },
      unavailable: { title: "Service temporairement indisponible", message: "La vérification sécurisée du retrait est momentanément indisponible. Réessayez dans un instant." },
      error: { title: "Vérification impossible", message: "Les informations du retrait n'ont pas pu être vérifiées." },
    }[lookupStatus];

    return (
      <main className="flex min-h-screen items-center justify-center bg-[#f4f7fb] px-5 py-10">
        <section className="w-full max-w-xl rounded-[28px] border border-[#dbe4f0] bg-white p-7 text-center shadow-[0_24px_70px_rgba(18,24,39,0.1)]" aria-live="polite">
          <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#b28719]">Retrait sécurisé</p>
          <h1 className="mt-3 font-display text-3xl font-semibold text-[#111827]">{copy.title}</h1>
          <p className="mt-3 text-sm leading-6 text-[#667286]">{copy.message}</p>
          {lookupStatus === "loading" ? <span className="sr-only">Chargement</span> : null}
          {lookupStatus !== "loading" ? <button type="button" onClick={() => { setLookupStatus("loading"); setLookupAttempt((attempt) => attempt + 1); }} className="mt-6 inline-flex rounded-[14px] bg-[#111827] px-5 py-3 text-sm font-semibold text-white">Réessayer</button> : null}
        </section>
      </main>
    );
  }

  const status = statusContent(context.status, context.redeemedAt);
  const isAvailable = context.status === "available";
  const canForce = context.status === "expired" || context.status === "not_available";

  function openMerchantValidation() {
    setError(null);
    setPhase("pin");
    window.setTimeout(() => pinInputRef.current?.focus(), 0);
  }

  async function submitPin(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!/^\d{4}$/.test(pin)) {
      setError("Saisissez le PIN commerçant à 4 chiffres.");
      return;
    }

    setIsSubmitting(true);
    setError(null);
    try {
      const response = await fetch(`/api/public/redeem/${encodeURIComponent(code)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "authorize", pin }),
      });
      const payload = (await response.json().catch(() => null)) as { context?: PublicRedemptionView; error?: string } | null;
      if (!response.ok || !payload?.context) throw new Error(payload?.error ?? "Autorisation impossible.");
      setContext(payload.context);
      setPhase("confirm");
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : "Autorisation impossible.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function redeem() {
    setIsSubmitting(true);
    setError(null);
    try {
      const response = await fetch(`/api/public/redeem/${encodeURIComponent(code)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: "redeem",
          pin,
          purchaseConfirmed,
          idempotencyKey: crypto.randomUUID(),
          forceRedemption: canForce,
          forceReason: canForce ? forceReason : undefined,
        }),
      });
      const payload = (await response.json().catch(() => null)) as { context?: PublicRedemptionView; error?: string } | null;
      if (!response.ok || !payload?.context) throw new Error(payload?.error ?? "Le retrait n’a pas pu être validé.");
      setContext(payload.context);
      setPhase("redeemed");
    } catch (redeemError) {
      setError(redeemError instanceof Error ? redeemError.message : "Le retrait n’a pas pu être validé.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <main className="okado-public-redemption min-h-screen bg-[#f4f7fb] px-4 py-6 text-[#182033] sm:px-6 sm:py-10">
      <div className="mx-auto w-full max-w-[560px]">
        {context.isPreview ? (
          <div
            role="status"
            className="mb-4 rounded-[16px] border border-[#9fb8ff] bg-[#eef2ff] px-4 py-3 text-center text-xs font-semibold leading-5 text-[#334477]"
          >
            Mode prévisualisation — ce retrait est simulé et n&apos;affecte pas le stock réel.
          </div>
        ) : null}
        <header className="mb-5 flex items-center justify-between gap-4 px-1">
          <div>
            <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-[#b28719]">Retrait sécurisé</p>
            <p className="mt-1 text-sm font-semibold text-[#526078]">
              {context.merchantName}
              {context.merchantCity ? ` · ${context.merchantCity}` : ""}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#dbe4f0] bg-white px-3 py-1.5 text-[11px] font-semibold text-[#667286]">
            <LockKeyhole className="h-3.5 w-3.5" aria-label="Connexion sécurisée" />
          </span>
        </header>

        <section className="overflow-hidden rounded-[28px] border border-[#dbe4f0] bg-white shadow-[0_24px_70px_rgba(18,24,39,0.1)]">
          <div className="border-b border-[#edf0f4] bg-[linear-gradient(135deg,#fffdf5,#fff8e8)] px-5 py-5 sm:px-7">
            <div>
              <div className="min-w-0">
                <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#b28719]">Validation du retrait</p>
                <h1 className="mt-2 w-full break-words font-display text-3xl font-semibold leading-tight tracking-[-0.04em] text-[#111827]">{context.prizeLabel ?? "Lot"}</h1>
                <p className="mt-2 text-sm text-[#667286]">{context.campaignTitle}</p>
              </div>
              <span className={`mt-3 inline-flex rounded-full border px-3 py-1.5 text-[11px] font-semibold ${status.tone}`}>{status.label}</span>
            </div>
          </div>

          <div className="space-y-5 px-5 py-5 sm:px-7 sm:py-7">
            {context.status === "not_available" ? (
              <div role="alert" className="flex items-start gap-3 rounded-[18px] border-2 border-[#e5b83e] bg-[#fff8dc] px-4 py-4 text-sm leading-6 text-[#74570b]">
                <CircleAlert className="mt-0.5 h-5 w-5 shrink-0" />
                <div>
                  <p className="font-semibold">Retrait pas encore disponible</p>
                  <p className="mt-1">Ce lot pourra être retiré à partir du {formatDateTime(context.rewardAvailableAt)}.</p>
                </div>
              </div>
            ) : context.status === "expired" ? (
              <div role="alert" className="flex items-start gap-3 rounded-[18px] border-2 border-[#e5b83e] bg-[#fff8dc] px-4 py-4 text-sm leading-6 text-[#74570b]">
                <CircleAlert className="mt-0.5 h-5 w-5 shrink-0" />
                <div>
                  <p className="font-semibold">Retrait impossible : période terminée</p>
                  <p className="mt-1">La validité de ce lot a pris fin le {formatDateTime(context.rewardExpiresAt)}.</p>
                </div>
              </div>
            ) : null}

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-[18px] border border-[#e5ebf2] bg-[#fbfcfe] p-4">
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8993a6]">Code</p>
                <p className="mt-2 break-all font-mono text-lg font-semibold tracking-[0.08em] text-[#182033] sm:col-span-2">{code}</p>
              </div>
            </div>

            {context.rewardAvailableAt || context.rewardExpiresAt ? (
              <div className="rounded-[18px] border border-[#e5ebf2] bg-[#fbfcfe] px-4 py-3 text-sm leading-6 text-[#667286]">
                {context.rewardAvailableAt ? <p>Disponible à partir du <strong className="font-semibold text-[#182033]">{formatDateTime(context.rewardAvailableAt)}</strong></p> : null}
                {context.rewardExpiresAt ? <p>Valable jusqu’au <strong className="font-semibold text-[#182033]">{formatDateTime(context.rewardExpiresAt)}</strong></p> : null}
              </div>
            ) : null}

            {context.prizeUsageConditions ? (
              <div className="rounded-[18px] border border-[#f0dfaa] bg-[#fff9e8] px-4 py-3 text-sm leading-6 text-[#6c5313]">
                <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-[#8a6a18]">Conditions de retrait</p>
                <p className="mt-1 whitespace-pre-line">{context.prizeUsageConditions}</p>
              </div>
            ) : null}

            {phase === "ready" && (isAvailable || canForce) ? (
              <button type="button" onClick={openMerchantValidation} className="inline-flex w-full items-center justify-center gap-2 rounded-[16px] bg-[#111827] px-5 py-4 text-sm font-semibold text-white shadow-[0_14px_28px_rgba(17,24,39,0.16)] transition hover:bg-[#273142]">
                <ShieldCheck className="h-4 w-4" /> Valider en tant que commerçant <ChevronRight className="h-4 w-4" />
              </button>
            ) : null}

            {phase === "pin" ? (
              <form onSubmit={submitPin} className="rounded-[20px] border border-[#dbe4f0] bg-[#f8fafc] p-4 sm:p-5">
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#fff3c9] text-[#9a7210]"><LockKeyhole className="h-4 w-4" /></span>
                  <div><p className="text-sm font-semibold text-[#182033]">Accès commerçant</p><p className="mt-1 text-xs leading-5 text-[#667286]">Ce contrôle est réservé au personnel du commerce. Demandez le PIN à un responsable si nécessaire.</p></div>
                </div>
                <label className="mt-4 block text-sm font-semibold text-[#182033]" htmlFor="redemption-pin">PIN commerçant</label>
                <input ref={pinInputRef} id="redemption-pin" type="password" inputMode="numeric" autoComplete="one-time-code" maxLength={4} value={pin} onChange={(event) => setPin(event.target.value.replace(/\D/g, ""))} placeholder="4 chiffres" className="mt-2 w-full rounded-[14px] border border-[#cfd9e6] bg-white px-4 py-3.5 text-center font-mono text-xl tracking-[0.28em] text-[#111827] outline-none focus:border-[#b28719] focus:ring-4 focus:ring-[#f4c14a]/20" />
                <div className="mt-4 flex flex-col gap-2 sm:flex-row"><button type="submit" disabled={isSubmitting} className="inline-flex flex-1 items-center justify-center gap-2 rounded-[14px] bg-[#b28719] px-4 py-3.5 text-sm font-semibold text-white disabled:opacity-50">{isSubmitting ? "Vérification…" : "Continuer"}<ChevronRight className="h-4 w-4" /></button><button type="button" onClick={() => { setPhase("ready"); setError(null); }} className="rounded-[14px] border border-[#d6dfeb] bg-white px-4 py-3.5 text-sm font-semibold text-[#526078]">Retour</button></div>
              </form>
            ) : null}

            {phase === "confirm" && (isAvailable || canForce) ? (
              <div className={`rounded-[20px] border p-4 sm:p-5 ${canForce ? "border-[#e5b83e] bg-[#fff8dc]" : "border-[#b7e4c7] bg-[#f0fbf3]"}`}>
                <div className="flex items-start gap-3"><span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${canForce ? "bg-[#ffefb4] text-[#8a6812]" : "bg-[#dff6e7] text-[#16834c]"}`}><ShieldCheck className="h-4 w-4" /></span><div><p className={`text-sm font-semibold ${canForce ? "text-[#74570b]" : "text-[#126b40]"}`}>{canForce ? "Retrait exceptionnel" : "Commerçant identifié"}</p><p className={`mt-1 text-xs leading-5 ${canForce ? "text-[#806b30]" : "text-[#39785a]"}`}>{canForce ? "Le retrait standard est impossible car la période est terminée ou n’a pas commencé. La validation exceptionnelle remettra le lot et sera journalisée avec son motif." : "Vérifiez une dernière fois le lot avant d’enregistrer sa remise."}</p></div></div>
                {context.purchaseRequired ? <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-[14px] border border-[#f0dfaa] bg-[#fff9e8] p-3 text-sm text-[#5f4b12]"><input type="checkbox" checked={purchaseConfirmed} onChange={(event) => setPurchaseConfirmed(event.target.checked)} className="mt-1 h-4 w-4 accent-[#b28719]" /><span><span className="block font-semibold">Achat vérifié</span><span className="mt-1 block text-xs leading-5 text-[#806b30]">Ce lot exige un achat pour être remis.</span></span></label> : null}
                {canForce ? <label className="mt-4 block text-sm font-semibold text-[#5f4b12]" htmlFor="force-reason">Motif du retrait exceptionnel<textarea id="force-reason" value={forceReason} onChange={(event) => setForceReason(event.target.value)} maxLength={500} rows={3} placeholder="Ex. Accord exceptionnel du responsable" className="mt-2 w-full resize-none rounded-[14px] border border-[#e5c86a] bg-white px-4 py-3 text-sm font-normal text-[#182033] outline-none focus:border-[#b28719] focus:ring-4 focus:ring-[#f4c14a]/20" /></label> : null}
                <button type="button" onClick={() => void redeem()} disabled={isSubmitting || (Boolean(context.purchaseRequired) && !purchaseConfirmed) || (canForce && forceReason.trim().length < 8)} className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-[16px] bg-[#111827] px-5 py-4 text-sm font-semibold text-white shadow-[0_14px_28px_rgba(17,24,39,0.16)] disabled:cursor-not-allowed disabled:opacity-45">{isSubmitting ? "Validation…" : canForce ? "CONFIRMER LE RETRAIT EXCEPTIONNEL" : "VALIDER LE RETRAIT DU LOT"}<Check className="h-4 w-4" /></button>
              </div>
            ) : null}

            {phase === "redeemed" ? (
              <div className="rounded-[20px] border border-[#b7e4c7] bg-[#f0fbf3] p-5 text-center"><span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#dff6e7] text-[#16834c]"><Check className="h-6 w-6" /></span><h2 className="mt-3 text-xl font-semibold text-[#126b40]">Retrait enregistré</h2><p className="mt-2 text-sm leading-6 text-[#39785a]">Le lot peut maintenant être remis au client. Cette opération est enregistrée.</p><p className="mt-3 font-mono text-sm font-semibold tracking-[0.1em] text-[#126b40]">{code}</p></div>
            ) : null}

            {error ? <div role="alert" className="flex items-start gap-2 rounded-[14px] border border-[#f2c8c8] bg-[#fff4f4] px-4 py-3 text-sm leading-6 text-[#a11a1a]"><CircleAlert className="mt-1 h-4 w-4 shrink-0" />{error}</div> : null}
          </div>
        </section>

        <p className="mt-4 px-2 text-center text-xs leading-5 text-[#8993a6]">Présentez ce QR code au personnel du commerce. Seul le personnel peut confirmer le retrait avec le PIN commerçant.</p>
      </div>
    </main>
  );
}
