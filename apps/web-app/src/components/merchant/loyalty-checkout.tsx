"use client";

import Link from "next/link";
import { Camera, Check, ChevronLeft, CircleAlert, Gift, RotateCcw, ScanLine, ShieldCheck, Stamp } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import type { IScannerControls } from "@zxing/browser";
import { PageHeader } from "@/components/ui/workspace";

type Reward = { id: string; reward: string | null; conditions: string | null; awardedAt: string; status: "used" | "available"; usedAt: string | null };
type Card = { program: { threshold: number; stamps: number; reward: string | null; conditions: string | null }; rewards: Reward[]; result: { status?: string; rewardCreated?: boolean; replayed?: boolean } | null; contextToken?: string };
type Action = { operation: "stamp" | "redeem"; rewardId?: string; actionId: string };
const tokenPattern = /^(?:[A-Za-z0-9_-]{43}|oka1\.[A-Za-z0-9_-]{43}|okg1\.[A-Za-z0-9_-]{43}\.[0-9]{1,12}\.[0-9]{8})$/;
const actionButton = "inline-flex min-h-11 items-center justify-center gap-2 rounded-[4px] bg-aubergine px-5 py-3 text-sm font-semibold text-white transition hover:bg-deep-plum disabled:cursor-not-allowed disabled:opacity-50";
const secondaryButton = "inline-flex min-h-11 items-center justify-center gap-2 rounded-[4px] border border-fog bg-white px-4 py-3 text-sm font-semibold text-charcoal transition hover:border-lavender-mist hover:bg-purple-haze disabled:opacity-50";

export function LoyaltyCheckout() {
  const [token, setToken] = useState("");
  const [card, setCard] = useState<Card | null>(null);
  const [camera, setCamera] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [confirmation, setConfirmation] = useState<{ operation: "stamp" | "redeem"; rewardId?: string } | null>(null);
  const [uncertain, setUncertain] = useState(false);
  const [confirmAbandon, setConfirmAbandon] = useState(false);
  const actionRef = useRef<Action | null>(null);
  const scanAttemptRef = useRef<{token: string; id: string} | null>(null);
  const busyRef = useRef(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const tokenRef = useRef("");
  const confirmRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (!confirmation) return;
    const frame = window.requestAnimationFrame(() => confirmRef.current?.focus());
    return () => window.cancelAnimationFrame(frame);
  }, [confirmation]);

  useEffect(() => {
    if (!camera || !videoRef.current) return;
    let stopped = false;
    let controls: IScannerControls | undefined;
    async function start() {
      try {
        const { BrowserQRCodeReader } = await import("@zxing/browser");
        if (stopped || !videoRef.current) return;
        const reader = new BrowserQRCodeReader();
        controls = await reader.decodeFromConstraints({ video: { facingMode: { ideal: "environment" } }, audio: false }, videoRef.current, result => {
          if (stopped || !result) return;
          const scanned = result.getText().trim();
          if (!tokenPattern.test(scanned)) { setCameraError("Ce code ne correspond pas à une carte de fidélité Okado."); return; }
          stopped = true;
          controls?.stop();
          setCamera(false); setCameraError(""); setToken(scanned); tokenRef.current = scanned;
          void lookup(scanned);
        });
        if (stopped) controls.stop();
      } catch {
        if (!stopped) { setCamera(false); setCameraError("Caméra indisponible. Autorisez son accès ou utilisez un lecteur de code."); }
      }
    }
    void start();
    return () => { stopped = true; controls?.stop(); };
    // lookup is intentionally invoked only after a successful scan.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [camera]);

  async function send(operation: "scan" | "stamp" | "redeem", currentToken: string, action?: Action, scanAttemptId?: string) {
    let response: Response;
    try {
      response = await fetch("/api/loyalty/checkout", { method: "POST", headers: { "Content-Type": "application/json" }, cache: "no-store", body: JSON.stringify({ operation, token: currentToken, ...(scanAttemptId ? {scanAttemptId} : {}), ...(action ? { actionId: action.actionId, ...(action.rewardId ? { rewardId: action.rewardId } : {}) } : {}) }) });
    } catch { throw new Error("Connexion indisponible. Vérifiez le réseau puis réessayez."); }
    const data = await response.json().catch(() => null) as (Card & { error?: string }) | null;
    if (!response.ok || !data?.program) {
      if (response.status === 429) throw new Error("Trop de tentatives. Patientez une minute puis réessayez.");
      if (response.status === 401 || response.status === 403 || response.status === 404) throw new Error("Carte expirée, programme indisponible ou accès refusé. Vérifiez vos droits et demandez un nouveau code.");
      throw new Error("Connexion indisponible. Vérifiez le réseau puis réessayez.");
    }
    return data;
  }
  async function lookup(value: string) {
    if (busyRef.current) return;
    if (!tokenPattern.test(value)) { setError("Ce code ne correspond pas à une carte de fidélité Okado."); return; }
    busyRef.current = true; setBusy(true); setError(""); setNotice("");
    if (value.startsWith("okg1.") && scanAttemptRef.current?.token !== value) scanAttemptRef.current = {token:value,id:crypto.randomUUID()};
    const scanAttemptId = value.startsWith("okg1.") ? scanAttemptRef.current?.id : undefined;
    try { const result = await send("scan", value, undefined, scanAttemptId); tokenRef.current = result.contextToken ?? value; setCard(result); }
    catch (e) { setError(e instanceof Error ? e.message : "Carte indisponible."); }
    finally { busyRef.current = false; setBusy(false); }
  }
  function submit(event: FormEvent<HTMLFormElement>) { event.preventDefault(); void lookup(token.trim()); }
  function reset() {
    setCamera(false); setToken(""); tokenRef.current = ""; setCard(null); setConfirmation(null); setError(""); setNotice(""); setUncertain(false); setConfirmAbandon(false); actionRef.current = null; scanAttemptRef.current = null;
    window.setTimeout(() => inputRef.current?.focus(), 0);
  }
  async function confirmAction() {
    if (busyRef.current || !confirmation || !tokenRef.current) return;
    if (!actionRef.current) actionRef.current = { ...confirmation, actionId: crypto.randomUUID() };
    const action = actionRef.current;
    busyRef.current = true; setBusy(true); setError(""); setNotice("");
    try {
      const result = await send(action.operation, tokenRef.current, action);
      setCard(result); setConfirmation(null); setUncertain(false); actionRef.current = null;
      if (action.operation === "stamp") setNotice(result.result?.rewardCreated ? "Tampon ajouté : une récompense est disponible !" : "Tampon ajouté à la carte.");
      else setNotice(result.result?.status === "already_used" ? "Cette récompense a déjà été utilisée." : "Récompense fidélité validée.");
    } catch (e) {
      setUncertain(true);
      setError((e instanceof Error ? e.message : "Opération indisponible.") + " Le résultat n’est pas confirmé : réessayez avec cette carte avant de passer au client suivant.");
    } finally { busyRef.current = false; setBusy(false); }
  }

  return <div className="w-full space-y-5 pb-10">
    <div className="flex flex-wrap items-start justify-between gap-3"><PageHeader eyebrow="Caisse · Fidélité" title="Carte de fidélité" /><Link href="/caisse" className={secondaryButton}><ChevronLeft className="h-4 w-4" aria-hidden="true" />Retrait d’un gain de jeu</Link></div>
    {!card ? <section className="okado-card p-5 sm:p-7" aria-labelledby="loyalty-scan-title">
      <div className="flex items-start gap-4"><div className="rounded-xl bg-purple-haze p-3 text-aubergine"><ScanLine className="h-6 w-6" aria-hidden="true" /></div><div><p className="okado-label">Nouveau client</p><h2 id="loyalty-scan-title" className="okado-section-title mt-2">Scanner la carte</h2><p className="mt-2 text-sm leading-6 text-ash">Le client présente le QR code de sa carte digitale. Le scan ne déclenche aucune opération.</p></div></div>
      {camera ? <div className="mt-5 max-w-lg"><div className="overflow-hidden rounded-xl bg-carbon" data-replay-private><video ref={videoRef} className="aspect-video w-full object-cover" muted playsInline aria-label="Aperçu de la caméra" /></div><button type="button" className={`${secondaryButton} mt-3`} onClick={() => setCamera(false)}>Fermer la caméra</button></div> : <button type="button" className={`${actionButton} mt-5`} onClick={() => { setCameraError(""); setCamera(true); }} disabled={busy}><Camera className="h-4 w-4" aria-hidden="true" />Ouvrir la caméra</button>}
      {cameraError && <p role="alert" className="mt-3 text-sm text-coral-alert">{cameraError}</p>}
      <form onSubmit={submit} className="mt-6 max-w-xl border-t border-fog pt-5" data-replay-private><label htmlFor="loyalty-reader" className="text-sm font-semibold text-graphite">Ou utiliser un lecteur de code</label><p className="mt-1 text-xs text-ash">Placez le curseur ici, puis scannez avec votre lecteur USB.</p><div className="mt-3 flex flex-col gap-3 sm:flex-row"><input ref={inputRef} id="loyalty-reader" type="password" maxLength={80} value={token} onChange={event => setToken(event.target.value)} autoComplete="off" spellCheck={false} className="min-h-11 min-w-0 flex-1 rounded-[4px] border border-fog bg-white px-4 text-base outline-none focus:border-aubergine focus:ring-2 focus:ring-aubergine/20" /><button type="submit" disabled={busy} className={secondaryButton}>{busy ? "Recherche…" : "Vérifier la carte"}</button></div></form>
    </section> : <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(280px,1fr)]" data-replay-private>
      <section className="okado-card p-5 sm:p-7" aria-labelledby="loyalty-progress-title"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="okado-label">Carte reconnue</p><h2 id="loyalty-progress-title" className="okado-section-title mt-2">Progression fidélité</h2></div><span className="inline-flex items-center gap-1 rounded-full bg-[#edf9f1] px-3 py-1 text-xs font-semibold text-[#126b40]"><ShieldCheck className="h-4 w-4" aria-hidden="true" />Carte vérifiée</span></div>
        <p className="mt-6 text-3xl font-bold text-carbon">{card.program.stamps} <span className="text-xl font-medium text-ash">/ {card.program.threshold} tampons</span></p><div className="mt-3 flex flex-wrap gap-2" aria-hidden="true">{Array.from({ length: card.program.threshold }, (_, i) => <span key={i} className={`h-6 w-6 rounded-full border-2 ${i < card.program.stamps ? "border-aubergine bg-aubergine" : "border-lavender-mist bg-white"}`} />)}</div>
        <div className="mt-5 rounded-xl bg-soft-white p-4"><p className="text-xs font-semibold uppercase tracking-wide text-ash">Récompense du programme</p><p className="mt-2 font-semibold text-carbon [overflow-wrap:anywhere]">{card.program.reward || "Récompense fidélité"}</p>{card.program.conditions && <p className="mt-1 whitespace-pre-line text-sm text-ash [overflow-wrap:anywhere]">{card.program.conditions}</p>}</div>
        <button type="button" className={`${actionButton} mt-5 w-full sm:w-auto`} disabled={busy || uncertain} onClick={() => setConfirmation({ operation: "stamp" })}><Stamp className="h-4 w-4" aria-hidden="true" />Ajouter un tampon</button>
      </section>
      <section className="okado-card p-5 sm:p-7" aria-labelledby="loyalty-rewards-title"><div className="flex items-center gap-3"><span className="rounded-xl bg-purple-haze p-3 text-aubergine"><Gift className="h-5 w-5" aria-hidden="true" /></span><div><p className="okado-label">Fidélité</p><h2 id="loyalty-rewards-title" className="okado-section-title mt-1">Récompenses</h2></div></div><p className="mt-3 text-sm text-ash">Ces avantages sont distincts des gains de jeux.</p>
        {card.rewards.length === 0 ? <p className="mt-5 rounded-xl bg-soft-white p-4 text-sm text-ash">Aucune récompense acquise pour le moment.</p> : <ul className="mt-5 space-y-3">{card.rewards.map(reward => <li key={reward.id} className="rounded-xl border border-fog p-4"><div className="flex flex-wrap items-start justify-between gap-2"><p className="font-semibold text-carbon [overflow-wrap:anywhere]">{reward.reward || "Récompense fidélité"}</p><span className={`text-xs font-semibold ${reward.status === "used" ? "text-ash" : "text-[#126b40]"}`}>{reward.status === "used" ? "Utilisée" : "Disponible"}</span></div>{reward.conditions && <p className="mt-2 whitespace-pre-line text-sm text-ash [overflow-wrap:anywhere]">{reward.conditions}</p>}{reward.status === "available" && <button type="button" disabled={busy || uncertain} className={`${secondaryButton} mt-4 w-full`} onClick={() => setConfirmation({ operation: "redeem", rewardId: reward.id })}>Utiliser cette récompense</button>}</li>)}</ul>}
      </section>
    </div>}
    {confirmation && card && <section className="okado-card border border-aubergine/30 p-5" aria-labelledby="loyalty-confirm-title" data-replay-private><h2 ref={confirmRef} tabIndex={-1} id="loyalty-confirm-title" className="text-base font-bold text-carbon outline-none">{confirmation.operation === "stamp" ? "Confirmer l’attribution ?" : "Confirmer l’utilisation ?"}</h2><p className="mt-2 text-sm leading-6 text-ash">{confirmation.operation === "stamp" ? "Ajoutez un tampon pour cette action éligible." : "La récompense fidélité ne pourra être utilisée qu’une seule fois."}</p><div className="mt-4 flex flex-wrap gap-3"><button type="button" className={actionButton} disabled={busy} onClick={() => void confirmAction()}>{busy ? "Enregistrement…" : uncertain ? "Réessayer la même opération" : confirmation.operation === "stamp" ? "Confirmer le tampon" : "Confirmer l’utilisation"}</button>{!uncertain && <button type="button" className={secondaryButton} disabled={busy} onClick={() => setConfirmation(null)}>Annuler</button>}</div></section>}
    {error && <div role="alert" className="flex items-start gap-2 rounded-xl border border-[#f2c8c8] bg-[#fff4f4] p-4 text-sm leading-6 text-[#a11a1a]"><CircleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />{error}</div>}
    {notice && <div role="status" className="flex items-center gap-2 rounded-xl border border-[#b7e4c7] bg-[#f0fbf3] p-4 text-sm font-semibold text-[#126b40]"><Check className="h-5 w-5" aria-hidden="true" />{notice}</div>}
    {card && <div className="flex flex-wrap items-center gap-3"><button type="button" className={secondaryButton} disabled={busy} onClick={() => uncertain ? setConfirmAbandon(true) : reset()}><RotateCcw className="h-4 w-4" aria-hidden="true" />Scanner un autre client</button>{uncertain && <p className="text-xs text-ash">Avant de changer de client, vérifiez l’opération avec le client actuel.</p>}</div>}
    {confirmAbandon && <section className="rounded-xl border border-amber-300 bg-amber-50 p-4" aria-labelledby="loyalty-uncertain-title"><h2 id="loyalty-uncertain-title" className="font-bold">Le résultat n’est pas confirmé</h2><p className="mt-2 text-sm">Vérifiez la carte du client avant de quitter. Une nouvelle action pourrait ajouter un tampon supplémentaire.</p><div className="mt-3 flex flex-wrap gap-2"><button type="button" className={secondaryButton} onClick={() => setConfirmAbandon(false)}>Revenir</button><button type="button" className={secondaryButton} onClick={reset}>Quitter malgré l’incertitude</button></div></section>}
  </div>;
}
