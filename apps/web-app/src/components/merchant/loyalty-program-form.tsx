"use client";

import { useContext, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowRight, Check, Gift, Info, MapPin, Pencil, Plus, ScanLine } from "lucide-react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader, SectionCard } from "@/components/ui/workspace";
import { parseLoyaltyProgram, type LoyaltyProgramInput } from "@/lib/loyalty-program";
import { LoyaltyNavigationContext } from "@/components/merchant/loyalty-navigation";
import { loyaltyDescription, loyaltyTitle } from "@/components/merchant/loyalty-page-skeleton";
import { LoyaltyDistribution } from "@/components/merchant/loyalty-distribution";
import { clearConfirmedCreation, preparePendingCreation, readPendingCreation, rememberCreatedProgram } from "@/lib/loyalty-creation-recovery";

export type LoyaltyLocation = { id: string; name: string };

export function LoyaltyProgramForm({ locations, initial, programId, currentLocationId, scopeId, active = false, created, programs = [], statisticsVisible = false }: {
  locations: LoyaltyLocation[];
  initial: LoyaltyProgramInput;
  programId?: string;
  currentLocationId: string;
  scopeId?: string;
  created?: string;
  programs?: { id: string; reward: string; active: boolean }[];
  statisticsVisible?: boolean;
  active?: boolean;
}) {
  const router = useRouter();
  const navigateToLoyalty = useContext(LoyaltyNavigationContext);
  const [threshold, setThreshold] = useState(initial.threshold);
  const [reward, setReward] = useState(initial.reward);
  const [conditions, setConditions] = useState(initial.conditions);
  const [locationIds, setLocationIds] = useState(initial.locationIds);
  const [message, setMessage] = useState("");
  const [notice, setNotice] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!scopeId) return;
    const timer = window.setTimeout(() => {
      try {
        if (programId) { clearConfirmedCreation(sessionStorage, scopeId, programId); return; }
        const pending = readPendingCreation(sessionStorage, scopeId);
        if (!pending) return;
        setThreshold(pending.input.threshold); setReward(pending.input.reward);
        setConditions(pending.input.conditions); setLocationIds(pending.input.locationIds);
        setNotice("Une création attend sa confirmation. Vous pouvez la reprendre sans créer de doublon.");
      } catch { setMessage("La reprise de la création est indisponible sur cet appareil."); }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [scopeId, programId]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = parseLoyaltyProgram({ threshold, reward, conditions, locationIds });
    if (!input || !input.locationIds.includes(currentLocationId)) { setMessage("Vérifiez le seuil, la récompense et sélectionnez l’établissement courant."); return; }
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const activateAfterSave = !programId && submitter?.value === "activate";
    if (activateAfterSave && !window.confirm("Enregistrer et activer ce programme pour les établissements sélectionnés ?")) return;
    setSaving(true); setMessage(""); setNotice("");
    try {
      let id = programId;
      const pending = !programId && scopeId ? preparePendingCreation(sessionStorage, scopeId, input, () => crypto.randomUUID()) : null;
      if (!programId && !pending) throw new Error("Création indisponible : périmètre manquant.");
      if (pending?.programId) id = pending.programId;
      else {
        const response = await fetch("/api/loyalty/program", {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...input, programId: programId ?? null, ...(pending ? { requestId: pending.requestId } : {}) }),
        });
        if (!response.ok) throw new Error();
        const result = await response.json() as { id: string };
        id = result.id;
        if (pending && scopeId) rememberCreatedProgram(sessionStorage, scopeId, pending, id);
      }
      if (!id) throw new Error();
      let outcome = programId ? "saved" : "inactive";
      if (activateAfterSave) {
        try {
          const activation = await fetch("/api/loyalty/program/transition", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ programId: id, activate: true }) });
          outcome = activation.ok ? "active" : "activation_failed";
        } catch { outcome = "activation_failed"; }
      }
      router.push(`/loyalty?program=${encodeURIComponent(id)}&created=${outcome}`);
      router.refresh();
    } catch { setMessage("L’enregistrement n’a pas été confirmé. Vous pouvez reprendre cette création depuis cet onglet sans créer de doublon."); }
    finally { setSaving(false); }
  }

  const dirty = threshold !== initial.threshold || reward !== initial.reward || conditions !== initial.conditions ||
    [...locationIds].sort().join("\0") !== [...initial.locationIds].sort().join("\0");
  async function transition() {
    if (!programId || dirty) return;
    if (!window.confirm(active ? "Désactiver ce programme ? Les tampons et récompenses acquis sont conservés." : "Activer ce programme pour les établissements enregistrés ?")) return;
    setSaving(true); setMessage(""); setNotice("");
    try {
      const response = await fetch("/api/loyalty/program/transition", { method:"POST", headers:{"Content-Type":"application/json"}, body:JSON.stringify({programId,activate:!active}) });
      const result = await response.json();
      if (!response.ok) { setMessage(typeof result.error === "string" ? result.error : "Modification indisponible."); return; }
      setNotice(active ? "Programme désactivé. Les droits acquis sont conservés." : "Programme activé. Vous pouvez partager la carte et ouvrir la caisse fidélité.");
      router.refresh();
    } catch { setMessage("Modification indisponible. Réessayez."); }
    finally { setSaving(false); }
  }

  const previewThreshold = Number.isInteger(threshold) && threshold >= 3 && threshold <= 20 ? threshold : 0;
  const exampleStamps = previewThreshold ? Math.min(3, previewThreshold - 1) : 0;
  const commerce = locations.find(location => location.id === currentLocationId)?.name;
  const participants = locations.filter(location => locationIds.includes(location.id)).map(location => location.name).join(" · ");
  function reset() {
    setThreshold(initial.threshold);
    setReward(initial.reward);
    setConditions(initial.conditions);
    setLocationIds(initial.locationIds);
    setMessage("");
    setNotice("");
  }
  const field = "mt-2 w-full rounded-[12px] border border-fog bg-white px-3 py-2 font-normal";
  return <div className="okado-loyalty-page space-y-6 font-inter">
    <PageHeader title={loyaltyTitle} description={loyaltyDescription} actions={programId ? <>
      <Button asChild variant="outline" className="hidden sm:inline-flex"><Link href="/loyalty?new=1"><Plus size={16} aria-hidden="true" />Créer un programme</Link></Button>
      {scopeId && <Button asChild variant="primary"><Link href="/caisse/fidelite"><ScanLine size={16} aria-hidden="true" />Ouvrir la caisse fidélité</Link></Button>}
    </> : programs.length > 0 ? <Link href="/loyalty" className="okado-secondary-action px-4 py-2 text-sm">Revenir aux programmes</Link> : undefined} />
    {programId && created === "active" && active && <p role="status" className="rounded border border-green-300 bg-green-50 p-4">Votre programme est créé et actif. Vous pouvez partager la carte et ouvrir la caisse fidélité.</p>}
    {programId && created === "inactive" && !active && <p role="status" className="rounded border border-fog p-4">Votre programme est enregistré et reste inactif. Activez-le lorsque vous êtes prêt.</p>}
    {programId && created === "activation_failed" && !active && <p role="alert" className="rounded border border-amber-300 bg-amber-50 p-4">Le programme est enregistré. Son activation n’a pas été confirmée : vérifiez son statut et vos droits avant de réessayer.</p>}
    {programId && created === "activation_failed" && active && <p role="status" className="rounded border border-green-300 bg-green-50 p-4">Le programme est enregistré et actif.</p>}
    <div className="grid gap-2">
    {programId && <div className="flex flex-wrap items-center gap-3 border-t border-fog pt-5">
      <Select
        value={programId}
        disabled={saving}
        onValueChange={id => router.push(`/loyalty?program=${encodeURIComponent(id)}`)}
      >
        <SelectTrigger aria-label="Programme de fidélité" className="w-auto min-w-0 max-w-full gap-3 text-left text-xl! font-semibold! hover:border-aubergine hover:bg-purple-haze sm:max-w-sm">
          <SelectValue>{initial.reward}</SelectValue>
        </SelectTrigger>
        <SelectContent align="start" sideOffset={6} className="w-[max(16rem,var(--radix-select-trigger-width))] max-w-[var(--radix-select-content-available-width)]">
          {(programs.length ? programs : [{ id: programId, reward: initial.reward, active }]).map(program => (
            <SelectItem key={program.id} value={program.id} textValue={program.reward}>
              <span className="flex min-w-0 flex-1 items-start justify-between gap-3">
                <span className="min-w-0 [overflow-wrap:anywhere]">{program.reward}</span>
                <span className={`shrink-0 rounded px-2 py-0.5 text-xs ${program.active ? "bg-emerald-50 text-emerald-800" : "bg-fog text-carbon"}`}>{program.active ? "Actif" : "Inactif"}</span>
              </span>
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <span aria-label={active ? "Statut : Actif" : "Statut : Inactif"} className={`rounded px-3 py-1 text-xs ${active ? "bg-emerald-50 text-emerald-800" : "bg-fog text-carbon"}`}>{active ? "Actif" : "Inactif"}</span>
      {participants && <span className="inline-flex min-w-0 items-center gap-2 text-sm text-ash"><MapPin size={16} className="shrink-0" aria-hidden="true" />{participants}</span>}
      <a href="#modifier-programme" className="okado-secondary-action inline-flex min-h-10 items-center gap-2 px-4 text-sm sm:ml-auto"><Pencil size={15} aria-hidden="true" />Modifier le programme</a>
    </div>}
    <div className={programId && scopeId ? "grid items-stretch gap-5 lg:grid-cols-[minmax(0,51fr)_minmax(0,49fr)] min-[1440px]:grid-cols-[minmax(0,5fr)_minmax(0,4fr)]" : ""}>
      <SectionCard className="flex min-w-0 flex-col gap-3" aria-label="Prévisualisation du programme">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="okado-section-title">Aperçu de la carte</h2>
          {previewThreshold > 0 && <span className="text-xs text-ash">Exemple · {exampleStamps} tampons</span>}
        </div>
        <div className="flex min-h-64 flex-1 flex-col rounded-2xl bg-aubergine p-5 text-white sm:min-h-72 sm:p-7">
          {commerce && <p className="break-words text-sm font-semibold uppercase">{commerce}</p>}
          <p className="mt-4 break-words text-2xl font-bold sm:text-3xl">{reward.trim() || "Votre récompense"}</p>
          {previewThreshold > 0 && <p className="mt-1 text-sm">Après {previewThreshold} tampons</p>}
          <div className="mt-auto flex items-end justify-between gap-3 pt-6">
            <div aria-hidden="true" className="flex flex-wrap gap-2">
              {Array.from({ length: previewThreshold }, (_, index) => <span key={index} className={`flex size-9 items-center justify-center rounded-full text-sm ${index < exampleStamps ? "bg-[#fce5d4] text-aubergine" : "border border-dashed border-white/65"}`}>
                {index < exampleStamps ? <Check size={17} /> : index === previewThreshold - 1 ? <Gift size={16} /> : index + 1}
              </span>)}
            </div>
            {previewThreshold > 0 && <p aria-label={`Exemple : ${exampleStamps} sur ${previewThreshold} tampons`} className="whitespace-nowrap text-lg font-bold">{exampleStamps} / {previewThreshold}</p>}
          </div>
          {conditions.trim() && <p className="mt-4 whitespace-pre-wrap break-words text-sm">{conditions}</p>}
        </div>
      </SectionCard>
      {programId && scopeId && <LoyaltyDistribution scopeId={scopeId} active={active} />}
    </div>
    </div>
    {programId && <SectionCard><dl className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {[
        ["Tampons nécessaires", `${initial.threshold} tampons`],
        ["Récompense", initial.reward],
        ["Conditions", initial.conditions || "Sans conditions"],
        ["Établissements", locations.filter(location => initial.locationIds.includes(location.id)).map(location => location.name).join(" · ") || "—"],
      ].map(([label, value]) => <div key={label} className="min-w-0 lg:border-l lg:border-fog lg:pl-4 lg:first:border-0 lg:first:pl-0"><dt className="text-sm text-ash">{label}</dt><dd className="mt-2 break-words text-sm font-semibold">{value}</dd></div>)}
    </dl></SectionCard>}
    <form id="modifier-programme" onSubmit={save} className="scroll-mt-4">
      <SectionCard className="space-y-5">
        <div><h2 className="okado-section-title">{programId ? "Modifier le programme" : "Créer un programme"}</h2>{!programId && <p className="mt-2 text-sm text-ash">Choisissez de l’activer maintenant ou de le conserver inactif.</p>}</div>
        <div className="grid gap-x-10 gap-y-5 md:grid-cols-2 lg:gap-x-14">
        <div>
          <label htmlFor="loyalty-threshold" className="text-sm font-medium">Tampons nécessaires</label>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Button type="button" variant="secondary" aria-label="Retirer un tampon" disabled={saving || previewThreshold <= 3} onClick={() => setThreshold(previewThreshold - 1)}>−</Button>
            <input id="loyalty-threshold" className="h-11 w-20 rounded-xl border border-fog bg-white px-2 text-center" type="number" min={3} max={20} step={1} required value={Number.isFinite(threshold) ? threshold : ""} onChange={event => setThreshold(event.target.valueAsNumber)} />
            <Button type="button" variant="secondary" aria-label="Ajouter un tampon au seuil" disabled={saving || previewThreshold >= 20} onClick={() => setThreshold(previewThreshold ? previewThreshold + 1 : 3)}>+</Button>
            <span className="text-sm text-ash">De 3 à 20 tampons</span>
          </div>
        </div>
        <label className="block text-sm font-medium">Récompense
          <input className={field} required maxLength={200} value={reward} onChange={event => setReward(event.target.value)} placeholder="Ex. : un café offert" />
        </label>
        <label className="block text-sm font-medium">Conditions de la récompense
          <textarea className={field} maxLength={2000} rows={3} value={conditions} onChange={event => setConditions(event.target.value)} placeholder="Précisez les conditions applicables" />
        </label>
        <fieldset aria-labelledby="loyalty-participating-sites" className="min-w-0">
          <div className="relative flex items-center gap-2">
          <span id="loyalty-participating-sites" className="text-sm font-medium">Établissements participants</span>
          <details>
            <summary className="flex size-7 cursor-pointer list-none items-center justify-center rounded text-aubergine marker:content-none focus-visible:outline-2 focus-visible:outline-aubergine">
              <Info size={16} aria-hidden="true" />
              <span className="sr-only">Aide sur les établissements participants</span>
            </summary>
            <p className="absolute left-0 top-full z-10 mt-1 w-64 max-w-full rounded-xl border border-fog bg-white p-3 text-xs leading-5 text-carbon shadow-sm">
              Cochez les établissements qui partagent ce programme. Le lien d’inscription leur est commun. Cocher un établissement ne l’active pas.
            </p>
          </details>
          </div>
          <div className="mt-2 space-y-2">{locations.map(location => <label key={location.id} className="flex items-center gap-2 text-sm"><input type="checkbox" disabled={active} checked={locationIds.includes(location.id)} onChange={event => setLocationIds(ids => event.target.checked ? [...ids, location.id] : ids.filter(id => id !== location.id))} />{location.name}</label>)}</div>
          <p className="mt-2 text-xs text-ash">{active ? "Désactivez le programme pour modifier les établissements." : "L’établissement courant doit être sélectionné."}</p>
        </fieldset>
        </div>
        <p className="text-sm text-ash">Les cycles déjà commencés et les récompenses acquises conservent leurs conditions initiales.</p>
        {programId && dirty && <p className="text-sm text-ash">Enregistrez vos modifications avant de changer le statut.</p>}
        {message && <p role="alert" className="text-sm text-red-700">{message}</p>}
        {notice && <p role="status" className="text-sm">{notice}</p>}
        <div className="flex flex-wrap items-center gap-3 border-t border-fog pt-4">
          {programId && <Button type="button" variant="secondary" disabled={saving || dirty} onClick={() => void transition()}>{saving ? "Traitement…" : active ? "Désactiver le programme" : "Activer le programme"}</Button>}
          {programId && <Button type="button" variant="secondary" className="sm:ml-auto" disabled={saving || !dirty} onClick={reset}>Annuler</Button>}
          {!programId && <Button type="submit" variant="primary" value="activate" disabled={saving}>{saving ? "Enregistrement…" : "Enregistrer et activer"}</Button>}
          <Button type="submit" variant={programId ? "primary" : "secondary"} value="save" disabled={saving}>{saving ? "Enregistrement…" : programId ? "Enregistrer les modifications" : "Enregistrer sans activer"}</Button>
        </div>
      </SectionCard>
    </form>
    {programId && <div className="flex flex-wrap items-center justify-between gap-4">
      {statisticsVisible && <Link href="/loyalty/statistics" prefetch={false} onNavigate={event => {
        if (!navigateToLoyalty) return;
        event.preventDefault();
        navigateToLoyalty("/loyalty/statistics");
      }} className="inline-flex items-center gap-2 text-sm font-semibold text-aubergine">Voir les statistiques fidélité <ArrowRight size={16} aria-hidden="true" /></Link>}
      <Button asChild variant="outline" className="w-full sm:hidden"><Link href="/loyalty?new=1"><Plus size={16} aria-hidden="true" />Créer un programme</Link></Button>
    </div>}
  </div>;
}
