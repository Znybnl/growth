"use client";
import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import Image from "next/image";
import { LoyaltyMarketingPreferences } from "./loyalty-marketing-preferences";
import { LoadingSkeleton } from "@/components/ui/workspace";
import { selectedGoogleWalletProgram } from "@/lib/google-wallet-selection";

type Card = { reconnect: boolean; commerce?: string; appleWalletBadge?: string; appleWalletPrograms?: { id: string; name: string }[]; googleWalletBadge?: string; googleWalletUnavailable?: boolean; googleWalletPrograms?: { id: string; name: string }[]; programs: { active: boolean; threshold: number; stamps: number; reward: string; conditions: string; locations: string[]; rewards: { terms: { reward?: string; conditions?: string }; awardedAt: string; status?: "used" | "available"; usedAt?: string | null }[] }[] };

const subscribeToDevice = () => () => {};
const isAppleDevice = () => /iPhone|iPad|iPod|Macintosh/i.test(navigator.userAgent) && !/Android/i.test(navigator.userAgent);
const unknownDevice = () => false;
const verifiedMessage = "Votre adresse est vérifiée.";

function subscribeToStorage(notify: () => void) {
  window.addEventListener("storage", notify);
  return () => window.removeEventListener("storage", notify);
}

const getServerVisit = () => null;

export function LoyaltyLogin({ scope, commerceName, marketingNotice, checkoutEnabled = false }: { scope: string; commerceName?: string | null; marketingNotice?: { name: string; controller: string; privacyUrl: string }; checkoutEnabled?: boolean }) {
  const appleDevice = useSyncExternalStore(subscribeToDevice, isAppleDevice, unknownDevice);
  const [marketingOptIn, setMarketingOptIn] = useState(false);
  const [marketingChoiceOverride, setMarketingChoiceOverride] = useState<boolean | null>(null);
  const knownVisit = useSyncExternalStore(subscribeToStorage, () => {
    try { return localStorage.getItem("loyalty-returning:" + scope) === "1"; }
    catch { return false; }
  }, getServerVisit);
  const showMarketingChoice = marketingChoiceOverride ?? knownVisit === false;
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [challenge, setChallenge] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [card, setCard] = useState<Card | null>(null);
  const [cardError, setCardError] = useState(false);
  const [cardAttempt, setCardAttempt] = useState(0);
  const [busyAction, setBusyAction] = useState<"request" | "verify" | "logout" | null>(null);
  const busy = busyAction !== null;
  const resending = busyAction === "request" && !!challenge;
  const [message, setMessage] = useState("");
  const [presenting, setPresenting] = useState(false);
  const [qr, setQr] = useState("");
  const [qrError, setQrError] = useState("");
  const [qrAttempt, setQrAttempt] = useState(0);
  const [appleProgram, setAppleProgram] = useState("");
  const [appleBusy, setAppleBusy] = useState(false);
  const [appleError, setAppleError] = useState("");
  const [googleProgram, setGoogleProgram] = useState("");
  const [googleBusy, setGoogleBusy] = useState(false);
  const [googleRetrying, setGoogleRetrying] = useState(false);
  const [googleError, setGoogleError] = useState("");
  const [googleView, setGoogleView] = useState<{scope:string;programId:string;url:string}|null>(null);
  const canPresent = checkoutEnabled && !!card && !card.reconnect && card.programs.some(program => program.active);
  const googleOptions=card?.googleWalletPrograms || [];
  const selectedGoogleProgram=selectedGoogleWalletProgram(googleOptions,googleProgram);
  const savedGoogleCard=googleView?.scope===scope && googleView.programId===selectedGoogleProgram ? googleView : null;
  useEffect(() => { fetch(`/api/loyalty/identity?scope=${encodeURIComponent(scope)}`, { cache: "no-store" }).then(r => r.json()).then(data => setAuthenticated(data.authenticated === true)).catch(() => setMessage("Service momentanément indisponible.")); }, [scope]);
  useEffect(() => {
    if (message !== verifiedMessage) return;
    const timer = setTimeout(() => setMessage(current => current === verifiedMessage ? "" : current), 3000);
    return () => clearTimeout(timer);
  }, [message]);
  useEffect(() => {
    if (!authenticated) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    async function refreshCard() {
      try {
        const response = await fetch(`/api/loyalty/card?scope=${encodeURIComponent(scope)}`, { cache: "no-store", signal: controller.signal });
        if (controller.signal.aborted) return;
        if (response.status === 401) {
          setGoogleView(null);
          setCard(null);
          setCardError(false);
          setAuthenticated(false);
          setMessage("Votre session a expiré. Connectez-vous à nouveau.");
          return;
        }
        if (!response.ok) throw new Error();
        const data = await response.json() as Card;
        if (controller.signal.aborted) return;
        if (data.reconnect || !data.programs.some(program => program.active)) {
          setPresenting(false);
          setQr("");
          setQrError("");
        }
        setCard(data);
        setCardError(false);
      } catch {
        if (!controller.signal.aborted) setCardError(true);
      } finally {
        if (!controller.signal.aborted) {
          setGoogleRetrying(false);
          if (checkoutEnabled) timer = setTimeout(refreshCard, 15_000);
        }
      }
    }
    void refreshCard();
    return () => { controller.abort(); if (timer) clearTimeout(timer); };
  }, [scope, authenticated, checkoutEnabled, cardAttempt]);
  useEffect(() => {
    if(!authenticated || !selectedGoogleProgram || !card?.googleWalletBadge || card.reconnect) return;
    let active=true, controller:AbortController|undefined;
    function refreshStatus() {
      controller?.abort();controller=new AbortController(); const current=controller;
      void fetch("/api/loyalty/google-wallet",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"status",scope,programId:selectedGoogleProgram}),cache:"no-store",signal:current.signal})
       .then(async response=>response.ok?response.json():null).then((data:unknown)=>{
        if(!active || current.signal.aborted) return;
        if(data && typeof data==="object" && "url" in data && typeof data.url==="string") {
         try {const url=new URL(data.url);if(url.origin==="https://pay.google.com" && /^\/gp\/v\/object\/\d+\.[0-9a-f]{64}$/.test(url.pathname) && !url.search && !url.hash) {setGoogleView({scope,programId:selectedGoogleProgram,url:url.href});return;}} catch { /* Keep the add button available. */ }
        }
        setGoogleView(null);
       }).catch(()=>{if(active && !current.signal.aborted)setGoogleView(null);});
    }
    function onVisible(){if(document.visibilityState==="visible") refreshStatus();}
    refreshStatus();document.addEventListener("visibilitychange",onVisible);
    return ()=>{active=false;controller?.abort();document.removeEventListener("visibilitychange",onVisible);};
  },[authenticated,scope,selectedGoogleProgram,card?.googleWalletBadge,card?.reconnect]);
  useEffect(() => {
    if (!authenticated || !canPresent || !presenting) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let expiresAt = 0;
    let inFlight = false;
    async function refreshPresentation() {
      if (inFlight) return;
      inFlight = true;
      setQr("");
      try {
        const response = await fetch("/api/loyalty/presentation", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ scope }), cache: "no-store" });
        if (!response.ok) throw new Error();
        const data = await response.json();
        if (!active) return;
        if (typeof data.qr !== "string" || !data.qr.startsWith("data:image/png;base64,") || typeof data.validForSeconds !== "number") throw new Error();
        setQr(data.qr); setQrError("");
        expiresAt = Date.now() + data.validForSeconds * 1000;
        timer = setTimeout(refreshPresentation, Math.max(1, Math.min(100, data.validForSeconds - 5)) * 1000);
      } catch {
        if (active) { setQr(""); setQrError("Code indisponible. Réessayez dans un instant."); }
      } finally { inFlight = false; }
    }
    function onVisibilityChange() {
      if (document.visibilityState === "visible" && expiresAt && Date.now() >= expiresAt - 10_000) {
        if (timer) clearTimeout(timer);
        void refreshPresentation();
      }
    }
    document.addEventListener("visibilitychange", onVisibilityChange);
    void refreshPresentation();
    return () => { active = false; if (timer) clearTimeout(timer); document.removeEventListener("visibilitychange", onVisibilityChange); };
  }, [scope, authenticated, canPresent, presenting, qrAttempt]);
  async function send(action: "request" | "verify" | "logout") {
    if (busy) return;
    setBusyAction(action); setMessage("");
    try {
      const res = await fetch("/api/loyalty/identity", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, scope, email, code, challengeId: challenge, ...(action === "request" && marketingNotice && showMarketingChoice && marketingOptIn ? { marketingOptIn: true } : {}) }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Service momentanément indisponible.");
      if (action === "request") { setChallenge(data.challengeId); setCode(""); setMessage("Si cette adresse est éligible, un code lui a été envoyé. Il est valable 10 minutes."); }
      if (action === "verify") {
        setAuthenticated(true); setCode(""); setMessage(verifiedMessage);
        setMarketingChoiceOverride(false); setMarketingOptIn(false);
        if (marketingNotice) { try { localStorage.setItem("loyalty-returning:" + scope, "1"); } catch { /* Optional display hint. */ } }
      }
      if (action === "logout") { setPresenting(false); setQr(""); setQrError(""); setAppleError(""); setAppleProgram(""); setGoogleError(""); setGoogleProgram(""); setGoogleView(null); setCard(null); setCardError(false); setAuthenticated(false); setChallenge(""); setCode(""); setMessage("Vous êtes déconnecté."); }
    } catch (error) { setMessage(error instanceof Error ? error.message : "Service momentanément indisponible."); }
    finally { setBusyAction(null); }
  }
  function submit(e: FormEvent) { e.preventDefault(); void send(challenge ? "verify" : "request"); }
  async function addAppleWallet() {
    const options=card?.appleWalletPrograms || [];
    const programId=options.length===1 ? options[0].id : appleProgram;
    if (!programId || appleBusy) return;
    setAppleBusy(true); setAppleError("");
    try {
      const response=await fetch("/api/loyalty/apple-wallet",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({scope,programId}),cache:"no-store"});
      if (!response.ok || !response.headers.get("content-type")?.startsWith("application/vnd.apple.pkpass")) throw new Error();
      const url=URL.createObjectURL(await response.blob());
      const link=document.createElement("a"); link.href=url; link.download="carte-fidelite.pkpass"; document.body.append(link); link.click(); link.remove();
      window.setTimeout(()=>URL.revokeObjectURL(url),60_000);
    } catch { setAppleError("Carte Apple Wallet indisponible. Réessayez ou utilisez votre carte web."); }
    finally { setAppleBusy(false); }
  }
  async function addGoogleWallet() {
    const options=card?.googleWalletPrograms || [];
    const programId=selectedGoogleWalletProgram(options,googleProgram);
    if (!programId || googleBusy) return;
    setGoogleBusy(true); setGoogleError("");
    try {
      const response=await fetch("/api/loyalty/google-wallet",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({scope,programId}),cache:"no-store"});
      if(!response.ok) throw new Error();
      const data:unknown=await response.json();
      if(!data || typeof data!=="object" || !("url" in data) || typeof data.url!=="string") throw new Error();
      const url=new URL(data.url); if(url.origin!=="https://pay.google.com" || !url.pathname.startsWith("/gp/v/save/")) throw new Error();
      window.location.assign(url.href);
    } catch {setGoogleError("Carte Google Wallet indisponible. Réessayez ou utilisez votre carte web.");}
    finally {setGoogleBusy(false);}
  }
  const input = "mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base outline-none focus:border-violet-600 focus:ring-2 focus:ring-violet-200";
  return <main className="flex min-h-screen flex-col items-center justify-center bg-[#f7f5ff] px-4 py-10 text-slate-900"><section className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl shadow-violet-100 sm:p-10">
    <p className="mb-8 break-words text-xl font-bold tracking-tight text-slate-900">{commerceName || card?.commerce || "Programme de fidélité"}</p>
    <p className="mb-2 text-sm font-bold uppercase tracking-widest text-violet-700">Fidélité</p>
    <h1 className="text-3xl font-bold tracking-tight">{authenticated ? "Votre carte de fidélité" : "Retrouvez vos avantages"}</h1>
    <p className="mt-3 text-sm leading-6 text-slate-600">{authenticated ? (canPresent ? "Présentez cette page à votre commerçant lors de votre visite." : "Retrouvez ici votre programme et vos récompenses.") : "Connectez-vous avec votre adresse e-mail, sans mot de passe."}</p>
    {authenticated ? <>
      {cardError ? <div className="mt-6" role="alert">
        <p className="text-sm text-slate-600">Carte momentanément indisponible.</p>
        <button type="button" className="mt-3 font-semibold text-violet-700 underline" onClick={() => { setCardError(false); setCardAttempt(attempt => attempt + 1); }}>Réessayer</button>
      </div> : !card && <div role="status" aria-label="Chargement de votre carte" className="mt-6 min-h-44 space-y-4 rounded-2xl border border-violet-100 p-4">
        <LoadingSkeleton className="h-5 w-2/3" />
        <LoadingSkeleton className="h-4 w-1/2" />
        <LoadingSkeleton className="h-16 rounded-xl" />
      </div>}
      {canPresent && <section className="mt-6 rounded-2xl border border-violet-100 p-4 text-center" aria-label="Code de présentation en caisse">
        <p className="text-sm font-semibold">Présentez votre code au personnel</p>
        {!presenting ? <button type="button" className="mt-3 rounded-xl bg-violet-700 px-5 py-3 font-semibold text-white" onClick={() => setPresenting(true)}>Afficher mon code</button> : <>
          {qr ? <Image className="mx-auto mt-3" src={qr} alt="Code de fidélité à présenter en caisse" width={224} height={224} unoptimized /> : <p className="mt-3 text-sm text-slate-600">{qrError || "Chargement du code…"}</p>}
          {qrError && <button type="button" className="mt-3 text-sm font-semibold text-violet-700 underline" onClick={() => setQrAttempt(value => value + 1)}>Réessayer</button>}
          <button type="button" className="mt-3 block w-full text-sm font-semibold text-violet-700 underline" onClick={() => { setPresenting(false); setQr(""); setQrError(""); }}>Masquer le code</button>
        </>}
      </section>}
      {card?.reconnect && <p className="mt-6 text-sm text-slate-700">Pour retrouver votre carte, déconnectez-vous puis vérifiez à nouveau votre adresse.</p>}
      {card && !card.reconnect && card.programs.length === 0 && <p className="mt-6 text-sm text-slate-700">Aucun programme de fidélité disponible pour le moment.</p>}
      {card?.programs.map((program, index) => {
        const remaining = Math.max(0, program.threshold - program.stamps);
        return <section key={index} className="mt-6 rounded-2xl bg-violet-50 p-5">
        <h2 className="text-lg font-bold">{program.locations.join(" · ") || "Programme de fidélité"}</h2>
        {!program.active && <p className="mt-2 text-sm text-slate-600">Programme indisponible pour de nouvelles opérations.</p>}
        <p className="mt-4 font-semibold">{program.stamps} / {program.threshold} {program.threshold === 1 ? "tampon" : "tampons"}</p>
        <div className="mt-3 flex flex-wrap gap-2" aria-hidden="true">{Array.from({ length: program.threshold }, (_, i) => <span key={i} className={`h-7 w-7 rounded-full border-2 ${i < program.stamps ? "border-violet-700 bg-violet-700" : "border-violet-300 bg-white"}`} />)}</div>
        {remaining > 0 && <p className="mt-4 text-sm">Encore {remaining} {remaining === 1 ? "tampon" : "tampons"} pour votre récompense.</p>}
        <p className="mt-3 font-semibold">{program.reward}</p>
        {program.conditions && <p className="mt-1 whitespace-pre-wrap text-sm text-slate-600">{program.conditions}</p>}
        {program.rewards.length > 0 && <><h3 className="mt-6 font-bold">Récompenses acquises</h3><ul className="mt-2 space-y-3">{program.rewards.map((reward, i) => <li key={i} className="rounded-xl bg-white p-3 text-sm"><strong>{reward.terms.reward || "Récompense acquise"}</strong>{reward.terms.conditions && <p className="mt-1 whitespace-pre-wrap text-slate-600">{reward.terms.conditions}</p>}<p className="mt-1 text-slate-500">Acquise le {new Date(reward.awardedAt).toLocaleDateString("fr-FR")}</p>{reward.status && <p className="mt-1 font-semibold">{reward.status === "used" ? "Récompense utilisée" : program.active ? "Récompense disponible" : "Récompense non utilisée"}</p>}</li>)}</ul></>}
        </section>;
      })}
      {appleDevice && card && !card.reconnect && !!card.appleWalletBadge && !!card.appleWalletPrograms?.length && <section className="mt-6" aria-label="Apple Wallet">
        {card.appleWalletPrograms.length>1 && <label className="mb-3 block text-sm font-semibold">Choisissez votre programme<select className={input} value={appleProgram} onChange={event=>setAppleProgram(event.target.value)}><option value="">Sélectionner</option>{card.appleWalletPrograms.map(program=><option key={program.id} value={program.id}>{program.name}</option>)}</select></label>}
        <button type="button" disabled={appleBusy || (card.appleWalletPrograms.length>1 && !appleProgram)} onClick={()=>void addAppleWallet()} aria-label="Ajouter à Apple Wallet" className="block">
          <Image src={card.appleWalletBadge} alt="" width={190} height={60} unoptimized className="h-auto w-[190px] max-w-full" />
        </button>
        {appleBusy && <p role="status" className="mt-2 text-sm text-slate-600">Préparation de votre carte…</p>}
        <p className="mt-2 text-xs leading-5 text-slate-600">Pour ajouter la carte, ouvrez cette page sur votre iPhone ou Mac.</p>
        {appleError && <p role="alert" className="mt-3 rounded-xl bg-violet-50 p-3 text-sm text-slate-700">{appleError}</p>}
      </section>}
      {card && !card.reconnect && (card.googleWalletUnavailable || (!!card.googleWalletBadge && googleOptions.length > 0)) &&
        <section className="mt-4 rounded-2xl border border-violet-100 p-4" aria-label="Google Wallet">
          {card.googleWalletUnavailable ? <>
            <p role="status" className="text-sm leading-6 text-slate-700">Google Wallet est momentanément indisponible. Vous pouvez toujours utiliser votre carte web.</p>
            <button type="button" disabled={googleRetrying} aria-busy={googleRetrying} className="mt-2 text-sm font-semibold text-violet-700 underline"
              onClick={() => { setGoogleRetrying(true); setCardAttempt(attempt => attempt + 1); }}>
              {googleRetrying ? "Vérification en cours…" : "Réessayer Google Wallet"}
            </button>
          </> : <>
            {!savedGoogleCard && <p className="mb-3 text-center text-sm leading-6 text-slate-700">Retrouvez votre carte directement dans Google Wallet.</p>}
            {googleOptions.length > 1 && <label className="mb-3 block text-sm font-semibold">Choisissez votre programme
              <select className={input} value={googleProgram} onChange={event => { setGoogleProgram(event.target.value); setGoogleError(""); }}>
                <option value="">Sélectionner</option>
                {googleOptions.map(program => <option key={program.id} value={program.id}>{program.name}</option>)}
              </select>
            </label>}
            {savedGoogleCard ? <>
              <a href={savedGoogleCard.url} aria-label="Afficher dans Google Wallet" className="mx-auto block w-fit">
                <Image src="/google-wallet-voir-fr.svg" alt="" width={199} height={55} unoptimized className="h-auto w-[190px] max-w-full" />
              </a>
              <details className="mt-3 text-sm leading-5 text-slate-700">
                <summary className="w-fit cursor-pointer py-1 font-medium">Vous ne retrouvez pas votre carte ?</summary>
                <p className="mt-2">Vérifiez que Google Wallet est ouvert avec le compte utilisé lors de l’ajout.</p>
                <button type="button" disabled={googleBusy} className="mt-2 text-sm font-semibold text-violet-700 underline"
                  onClick={() => void addGoogleWallet()}>Ajouter à nouveau dans Google Wallet</button>
              </details>
            </> : card.googleWalletBadge && <button type="button" disabled={googleBusy || !selectedGoogleProgram}
              onClick={() => void addGoogleWallet()} aria-label="Ajouter à Google Wallet" className="mx-auto block disabled:opacity-50">
              <Image src={card.googleWalletBadge} alt="" width={199} height={55} unoptimized className="h-auto w-[190px] max-w-full" />
            </button>}
            {googleBusy && <p role="status" className="mt-2 text-sm text-slate-600">Préparation de votre carte…</p>}
            {googleError && <p role="alert" className="mt-3 rounded-xl bg-violet-50 p-3 text-sm text-slate-700">{googleError}</p>}
          </>}
        </section>}
      {marketingNotice && <LoyaltyMarketingPreferences scope={scope} privacyUrl={marketingNotice.privacyUrl} />}
      <button disabled={busy} aria-busy={busy} onClick={() => void send("logout")} className="mt-8 w-full rounded-xl border border-violet-700 px-4 py-3 font-semibold text-violet-700 disabled:opacity-50">{busy ? "Déconnexion…" : "Se déconnecter"}</button>
    </> : <form onSubmit={submit} className="mt-8 space-y-5">
      <label className="block text-sm font-semibold">Adresse e-mail<input className={input} type="email" autoComplete="email" required maxLength={254} value={email} onChange={e => { setEmail(e.target.value); setMarketingOptIn(false); }} disabled={busy || !!challenge} placeholder="vous@exemple.test" /></label>
      {marketingNotice && (knownVisit === true || marketingChoiceOverride === false) && !showMarketingChoice && !challenge && <button type="button"
        className="text-sm font-semibold text-aubergine underline underline-offset-2" onClick={() => setMarketingChoiceOverride(true)}>
        Première inscription à cette carte ?
      </button>}
      {marketingNotice && showMarketingChoice && !challenge && <div className="space-y-2 text-sm leading-5">
        <label className="flex items-start gap-3">
          <input type="checkbox" aria-describedby="loyalty-marketing-notice" className="mt-0.5 size-4 shrink-0 accent-aubergine" checked={marketingOptIn} disabled={busy}
            onChange={event => setMarketingOptIn(event.target.checked)} />
          <span>J’accepte de recevoir par e-mail les offres et actualités de {marketingNotice.name}.</span>
        </label>
        <p id="loyalty-marketing-notice" className="pl-7 text-ash">Facultatif. Désinscription à tout moment.<br />
          Responsable du traitement&nbsp;: {marketingNotice.controller}.{" "}
          <a href={marketingNotice.privacyUrl} target="_blank" rel="noreferrer" className="text-aubergine underline underline-offset-2">Informations de confidentialité</a>
        </p>
      </div>}
      {challenge && <label className="block text-sm font-semibold">Code à 6 chiffres<input className={input} inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={code} onChange={e => setCode(e.target.value)} disabled={busy} /></label>}
      <button disabled={busy} className="w-full rounded-xl bg-violet-700 px-4 py-3 font-semibold text-white hover:bg-violet-800 disabled:opacity-50">{busy && !resending ? "Patientez…" : challenge ? "Vérifier mon code" : "Recevoir mon code"}</button>
      {challenge && <div className="flex flex-wrap justify-between gap-3 text-sm"><button type="button" disabled={busy} aria-busy={resending} className="font-semibold text-violet-700 underline" onClick={() => void send("request")}>{resending ? "Envoi en cours…" : "Renvoyer le code"}</button><button type="button" disabled={busy} className="text-slate-600 underline" onClick={() => { setChallenge(""); setMessage(""); }}>Modifier l’adresse</button></div>}
    </form>}
    {(resending || message) && <p role="status" aria-live="polite" className={resending ? "sr-only" : "mt-5 rounded-xl bg-violet-50 p-4 text-sm leading-6 text-slate-700"}>{resending ? "Renvoi du code en cours…" : message}</p>}
  </section><footer className="mt-6 flex w-full max-w-md justify-center"><Image src="/okado-horizontal-principal.svg" alt="Okado" width={107} height={36} className="h-auto w-[84px]" /></footer></main>;
}
