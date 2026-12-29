"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { SectionCard } from "@/components/ui/workspace";

export function TeamAcceptView({ emailEnabled = false }: { emailEnabled?: boolean }) {
  const [invitation, setInvitation] = useState<{ id:string; token:string } | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    const frame = window.requestAnimationFrame(() => {
      const fragment = window.location.hash.slice(1);
      window.history.replaceState(window.history.state, "", window.location.pathname);
      const match = /^([0-9a-f-]{36})\.([A-Za-z0-9_-]{43})$/i.exec(fragment);
      if (match) setInvitation({ id:match[1], token:match[2] });
      else setMessage("Ce lien d’invitation est invalide. Demandez un nouveau lien à votre responsable.");
    });
    return () => window.cancelAnimationFrame(frame);
  }, []);
  async function accept() {
    if (!invitation || busy) return;
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/team", { method:"POST", headers:{ "Content-Type":"application/json" },
        body:JSON.stringify({ action:"accept", ...invitation }) });
      if (!response.ok) throw new Error("Impossible d’accepter ce lien. Connectez-vous avec le compte invité, puis rouvrez le lien ou demandez-en un nouveau.");
      setInvitation(null); setMessage("Invitation acceptée. Vous pouvez accéder à votre espace.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "L’invitation est indisponible."); }
    finally { setBusy(false); }
  }
  async function signIn(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/team/session", { method:"POST", headers:{ "Content-Type":"application/json" },
        body:JSON.stringify({ email:values.get("email"), password:values.get("password") }) });
      if (!response.ok) throw new Error("Connexion impossible. Vérifiez vos identifiants et votre adresse confirmée.");
      form.reset(); setMessage("Connexion réussie. Vous pouvez accepter votre invitation.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Connexion impossible."); }
    finally { setBusy(false); }
  }
  async function sendVerification() {
    if (!invitation || busy) return;
    setBusy(true); setMessage("");
    try {
      const response = await fetch("/api/team/verify-email", { method:"POST", headers:{ "Content-Type":"application/json" },
        body:JSON.stringify(invitation) });
      if (!response.ok) throw new Error("Impossible d’envoyer le lien de vérification. Vérifiez votre invitation ou réessayez plus tard.");
      setMessage("Un lien de vérification a été demandé. Consultez votre messagerie sur cet appareil, puis rouvrez le lien d’invitation.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Vérification indisponible."); }
    finally { setBusy(false); }
  }
  return <main className="mx-auto min-h-screen max-w-xl px-4 py-12 text-carbon"><SectionCard className="space-y-5"><div><p className="text-sm font-medium text-primary">Okado</p><h1 className="mt-2 text-3xl font-semibold">Rejoindre une équipe</h1><p className="mt-2 text-sm text-ash">Acceptez votre invitation avec le compte correspondant à votre adresse e-mail.</p></div>
    {message ? <p role="status" className="rounded border border-fog p-3 text-sm">{message}</p> : null}
    {invitation ? <details className="rounded border border-fog p-4"><summary className="cursor-pointer text-sm font-medium">Se connecter avec un compte existant</summary><form onSubmit={signIn} className="mt-4 space-y-3"><label className="block space-y-1 text-sm font-medium">Adresse e-mail<input required type="email" name="email" autoComplete="email" maxLength={320} className="h-11 w-full rounded border border-fog px-3 font-normal" /></label><label className="block space-y-1 text-sm font-medium">Mot de passe<input required type="password" name="password" autoComplete="current-password" maxLength={1024} className="h-11 w-full rounded border border-fog px-3 font-normal" /></label><Button type="submit" disabled={busy}>Se connecter</Button></form></details> : null}
    <div className="flex flex-wrap gap-3">{invitation ? <Button type="button" disabled={busy} onClick={accept}>Accepter l’invitation</Button> : null}{invitation && emailEnabled ? <Button type="button" disabled={busy} onClick={sendVerification}>Recevoir un lien de vérification</Button> : null}<Button asChild><Link href="/">Accéder à mon espace</Link></Button></div>
  </SectionCard></main>;
}
