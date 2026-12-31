"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, useSyncExternalStore, useTransition, type FormEvent } from "react";
import { Pencil, UserRoundPlus, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export type ContactEditorValues = { email: string; firstName: string; lastName: string };
export type ContactEditorTarget = ContactEditorValues & { token: string; revision: number; mixed: boolean };
type Props = { action: string; basePath: string; target?: ContactEditorTarget; synthetic?: boolean; returnParams?: string; prefillEmail?: string };
type Failure = { code?: string; field?: keyof ContactEditorValues; href?: string };
const empty: ContactEditorValues = { email: "", firstName: "", lastName: "" };
const subscribeToHydration = () => () => {};
const clientSnapshot = () => true;
const serverSnapshot = () => false;
const errors: Record<string, string> = {
  invalid: "Vérifiez les coordonnées saisies.",
  duplicate: "Un contact manuel utilise déjà cette adresse.",
  conflict: "Cette fiche a été modifiée. Fermez le panneau et rouvrez la fiche avant de réessayer.",
  split: "Confirmez la séparation pour enregistrer le changement d’adresse.",
  unavailable: "Impossible d’enregistrer pour le moment. Vos coordonnées saisies sont conservées.",
};

function safeDetailHref(value: unknown, basePath: string) {
  return typeof value === "string" && value.startsWith(`${basePath}/`) &&
    /^[a-zA-Z0-9_-]+(?:\?saved=1)?$/.test(value.slice(basePath.length + 1)) ? value : null;
}

export function ContactEditor({ action, basePath, target, synthetic, returnParams="",prefillEmail }: Props) {
  const router = useRouter();
  const hydrated=useSyncExternalStore(subscribeToHydration,clientSnapshot,serverSnapshot);
  const dialog = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const discardPrompt = useRef<HTMLDivElement>(null);
  const pendingRef = useRef(false);
  const savedRef = useRef(false);
  const requestId = useRef("");
  const titleId = useId();
  const errorId = useId();
  const initial:ContactEditorValues = target
    ? {email:target.email,firstName:target.firstName,lastName:target.lastName}
    : prefillEmail ? {...empty,email:prefillEmail} : empty;
  const [values, setValues] = useState<ContactEditorValues>(initial);
  const [saving, setSaving] = useState(false);
  const [navigating, startNavigation] = useTransition();
  const pending = saving || navigating;
  const [confirmSplit, setConfirmSplit] = useState(false);
  const [failure, setFailure] = useState<Failure>({});
  const [confirmDiscard, setConfirmDiscard] = useState(false);
  const title = target ? "Modifier le contact" : "Ajouter un contact";
  const changedAddress = Boolean(target && values.email.trim() && values.email.trim() !== initial.email);
  const split = changedAddress && Boolean(target?.mixed);
  const dirty = values.email !== initial.email || values.firstName !== initial.firstName || values.lastName !== initial.lastName;

  useEffect(()=>{
    if (!pending && failure.field) formRef.current?.querySelector<HTMLElement>(`[name=${failure.field}]`)?.focus();
  },[failure,pending]);
  useEffect(()=>{
    if (confirmDiscard) discardPrompt.current?.querySelector("button")?.focus();
  },[confirmDiscard]);
  useEffect(() => {
    if (pending || !savedRef.current) return;
    savedRef.current = false;
    pendingRef.current = false;
    dialog.current?.close();
  }, [pending]);

  function open() {
    setValues(initial);
    setConfirmSplit(false);
    setConfirmDiscard(false);
    setFailure({});
    requestId.current = crypto.randomUUID();
    dialog.current?.showModal();
    formRef.current?.querySelector<HTMLInputElement>("[name=email]")?.focus();
  }

  function close() {
    if (pendingRef.current) return;
    if (dirty) setConfirmDiscard(true);
    else dialog.current?.close();
  }

  function change(field: keyof ContactEditorValues, value: string) {
    setValues(previous => ({ ...previous, [field]: value }));
    setFailure({});
    if (field === "email") setConfirmSplit(false);
    requestId.current = crypto.randomUUID();
  }

  function reject(code: string, field?: keyof ContactEditorValues, href?: string) {
    if (field && !["email","firstName","lastName"].includes(field)) field = undefined;
    setFailure({ code, field, href });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pendingRef.current) return;
    const email = values.email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/u.test(email) || (synthetic && !/@example\.test$/i.test(email))) {
      reject("invalid", "email");
      return;
    }
    if (changedAddress && !confirmSplit) {
      reject("split");
      formRef.current?.querySelector<HTMLElement>("[name=confirmSplit]")?.focus();
      return;
    }

    pendingRef.current = true;
    setSaving(true);
    setFailure({});
    try {
      const body = new URLSearchParams({
        email, firstName:values.firstName, lastName:values.lastName, requestId:requestId.current,
        ...(target ? { target: target.token, revision: String(target.revision), confirmSplit: confirmSplit ? "yes" : "no" } : {}),
      });
      const response = await fetch(action, {
        method: "POST", headers: { Accept: "application/json" }, body, redirect: "error", cache: "no-store",
      });
      const result = await response.json() as Failure;
      const location = safeDetailHref(result.href, basePath);
      const href = location && returnParams ? `${location}${location.includes("?")?"&":"?"}${returnParams}` : location;
      if (response.ok && href) {
        savedRef.current = true;
        startNavigation(() => {
          if (href === `${window.location.pathname}${window.location.search}`) router.refresh();
          else if (target) router.replace(href, { scroll: false });
          else router.push(href);
        });
      } else {
        reject(result.code && result.code in errors ? result.code : "unavailable", result.field, href ?? undefined);
      }
    } catch {
      reject("unavailable");
    } finally {
      if (!savedRef.current) pendingRef.current = false;
      setSaving(false);
    }
  }

  const inputStyle = "mt-1.5 h-11 w-full rounded-xl border border-fog bg-white px-3 text-base font-normal focus-visible:outline-2 focus-visible:outline-primary sm:text-sm";
  const field = (name: keyof ContactEditorValues, label: string, maxLength: number, autoComplete: string) => (
    <label className="block min-w-0 text-sm font-medium">
      {label} <span className="font-normal text-ash">{name === "email" ? "· requis" : "· facultatif"}</span>
      <input name={name} type={name === "email" ? "email" : "text"} required={name === "email"}
        className={inputStyle} value={values[name]} autoComplete={autoComplete} maxLength={maxLength} disabled={pending}
        aria-invalid={failure.field === name || undefined} aria-describedby={failure.field === name ? errorId : undefined}
        onChange={event => change(name, event.target.value)} />
    </label>
  );

  return <>
    <Button ref={trigger} type="button" variant="primary" aria-haspopup="dialog" disabled={!hydrated} onClick={open}>
      {target ? <Pencil aria-hidden="true" /> : <UserRoundPlus aria-hidden="true" />}{title}
    </Button>
    <dialog ref={dialog} aria-labelledby={titleId}
      className="ph-no-capture fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-dvh w-full max-w-full border-0 bg-white p-0 text-foreground shadow-lg backdrop:bg-black/35 sm:w-[470px]"
      data-replay-private onCancel={event => { event.preventDefault(); close(); }}
      onClose={() => trigger.current?.focus()}>
      <form ref={formRef} action={action} method="post" noValidate onSubmit={submit} className="flex h-full flex-col" aria-busy={pending}>
        <header className="flex items-start justify-between gap-4 border-b border-fog px-5 py-5 sm:px-6">
          <div>
            <h2 id={titleId} className="text-xl font-semibold tracking-tight">{title}</h2>
            {target && <p className="mt-1 text-sm text-ash">Coordonnées de la source Ajout manuel</p>}
          </div>
          <Button type="button" variant="ghost" size="icon" aria-label="Fermer" onClick={close} disabled={pending}><X size={20} /></Button>
        </header>
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-5 py-6 sm:px-6">
          {field("email", "Adresse e-mail", 320, "email")}
          {synthetic && <p className="-mt-3 text-xs text-ash">Utilisez une adresse se terminant par @example.test.</p>}
          <div className="grid gap-4 sm:grid-cols-2">
            {field("firstName", "Prénom", 80, "given-name")}
            {field("lastName", "Nom", 80, "family-name")}
          </div>
          <p className="rounded-xl bg-purple-haze/60 p-4 text-sm text-ash">{changedAddress
            ? `${split ? "Le changement d’adresse sépare les coordonnées manuelles du groupe actuel. " : ""}La nouvelle adresse remplace uniquement l’adresse de la fiche manuelle. Les participations, les gains et la carte de fidélité restent liés à leurs sources. Les choix marketing de l’ancienne adresse ne sont pas transférés.`
            : "Cet enregistrement ne crée aucune inscription marketing."}</p>
          {changedAddress && <label className="flex items-start gap-3 text-sm">
            <input name="confirmSplit" type="checkbox" className="mt-1 size-4 accent-primary" checked={confirmSplit} disabled={pending}
              onChange={event => setConfirmSplit(event.target.checked)} />
            {split ? "Je confirme la séparation du contact manuel." : "Je confirme le changement d’adresse."}
          </label>}
          {failure.code && <div className="space-y-2">
            <p id={errorId} role="alert" className="text-sm text-red-700">{errors[failure.code]}{synthetic && failure.field === "email" ? " Utilisez @example.test." : ""}</p>
            {failure.href && <Button asChild size="sm"><Link href={failure.href} onClick={() => dialog.current?.close()}>Ouvrir la fiche existante</Link></Button>}
          </div>}
          {confirmDiscard && <div ref={discardPrompt} role="alert" className="space-y-3 rounded-xl border border-fog p-4">
            <p className="text-sm font-medium">Abandonner les modifications en cours&nbsp;?</p>
            <div className="flex flex-wrap gap-2">
              <Button type="button" size="sm" onClick={() => {
                setConfirmDiscard(false);
                formRef.current?.querySelector<HTMLInputElement>("[name=email]")?.focus();
              }}>Continuer la saisie</Button>
              <Button type="button" size="sm" variant="destructive" onClick={() => dialog.current?.close()}>Abandonner</Button>
            </div>
          </div>}
        </div>
        <footer className="flex justify-end gap-2 border-t border-fog px-5 py-4 sm:px-6">
          <Button type="button" onClick={close} disabled={pending}>Annuler</Button>
          <Button type="submit" variant="primary" disabled={pending}>{navigating ? "Ouverture de la fiche…" : saving ? "Enregistrement…" : target ? "Enregistrer" : "Créer le contact"}</Button>
        </footer>
      </form>
    </dialog>
  </>;
}
