"use client";
import { useEffect, useState, type FormEvent } from "react";

export function LoyaltyLogin({ scope }: { scope: string }) {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [challenge, setChallenge] = useState("");
  const [authenticated, setAuthenticated] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  useEffect(() => { fetch(`/api/loyalty/identity?scope=${encodeURIComponent(scope)}`, { cache: "no-store" }).then(r => r.json()).then(data => setAuthenticated(data.authenticated === true)).catch(() => setMessage("Service momentanément indisponible.")); }, [scope]);
  async function send(action: string) {
    setBusy(true); setMessage("");
    try {
      const res = await fetch("/api/loyalty/identity", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action, scope, email, code, challengeId: challenge }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Service momentanément indisponible.");
      if (action === "request") { setChallenge(data.challengeId); setCode(""); setMessage("Si cette adresse est éligible, un code lui a été envoyé. Il est valable 10 minutes."); }
      if (action === "verify") { setAuthenticated(true); setCode(""); setMessage("Votre adresse est vérifiée."); }
      if (action === "logout") { setAuthenticated(false); setChallenge(""); setCode(""); setMessage("Vous êtes déconnecté."); }
    } catch (error) { setMessage(error instanceof Error ? error.message : "Service momentanément indisponible."); }
    finally { setBusy(false); }
  }
  function submit(e: FormEvent) { e.preventDefault(); void send(challenge ? "verify" : "request"); }
  const input = "mt-2 w-full rounded-xl border border-slate-300 bg-white px-4 py-3 text-base outline-none focus:border-violet-600 focus:ring-2 focus:ring-violet-200";
  return <main className="flex min-h-screen items-center justify-center bg-[#f7f5ff] px-4 py-10 text-slate-900"><section className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl shadow-violet-100 sm:p-10">
    <div className="mb-8 text-xl font-black tracking-tight text-violet-700">okado<span className="text-orange-500">.</span></div>
    <p className="mb-2 text-sm font-bold uppercase tracking-widest text-violet-700">Fidélité</p>
    <h1 className="text-3xl font-bold tracking-tight">{authenticated ? "Vous êtes connecté" : "Retrouvez vos avantages"}</h1>
    <p className="mt-3 text-sm leading-6 text-slate-600">{authenticated ? "Votre espace fidélité sera bientôt disponible ici." : "Connectez-vous avec votre adresse e-mail, sans mot de passe."}</p>
    {authenticated ? <button disabled={busy} onClick={() => void send("logout")} className="mt-8 w-full rounded-xl border border-violet-700 px-4 py-3 font-semibold text-violet-700 disabled:opacity-50">Se déconnecter</button> : <form onSubmit={submit} className="mt-8 space-y-5">
      <label className="block text-sm font-semibold">Adresse e-mail<input className={input} type="email" autoComplete="email" required maxLength={254} value={email} onChange={e => setEmail(e.target.value)} disabled={busy || !!challenge} placeholder="vous@exemple.test" /></label>
      {challenge && <label className="block text-sm font-semibold">Code à 6 chiffres<input className={input} inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" maxLength={6} required value={code} onChange={e => setCode(e.target.value)} disabled={busy} /></label>}
      <button disabled={busy} className="w-full rounded-xl bg-violet-700 px-4 py-3 font-semibold text-white hover:bg-violet-800 disabled:opacity-50">{busy ? "Patientez…" : challenge ? "Vérifier mon code" : "Recevoir mon code"}</button>
      {challenge && <div className="flex flex-wrap justify-between gap-3 text-sm"><button type="button" disabled={busy} className="font-semibold text-violet-700 underline" onClick={() => void send("request")}>Renvoyer le code</button><button type="button" disabled={busy} className="text-slate-600 underline" onClick={() => { setChallenge(""); setMessage(""); }}>Modifier l’adresse</button></div>}
    </form>}
    {message && <p role="status" aria-live="polite" className="mt-5 rounded-xl bg-violet-50 p-4 text-sm leading-6 text-slate-700">{message}</p>}
  </section></main>;
}
