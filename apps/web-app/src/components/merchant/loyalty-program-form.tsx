"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { PageHeader, SectionCard } from "@/components/ui/workspace";
import { parseLoyaltyProgram, type LoyaltyProgramInput } from "@/lib/loyalty-program";
import { LoyaltyDistribution } from "@/components/merchant/loyalty-distribution";
import { clearConfirmedCreation, preparePendingCreation, readPendingCreation, rememberCreatedProgram } from "@/lib/loyalty-creation-recovery";

export type LoyaltyLocation = { id: string; name: string };

export function LoyaltyProgramForm({ locations, initial, programId, currentLocationId, scopeId, active = false, created, showHeader = true }: {
  locations: LoyaltyLocation[];
  initial: LoyaltyProgramInput;
  programId?: string;
  currentLocationId: string;
  scopeId?: string;
  created?: string;
  showHeader?: boolean;
  active?: boolean;
}) {
  const router = useRouter();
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

  const field = "mt-2 w-full rounded-[12px] border border-fog bg-white px-3 py-2 font-normal";
  return <div className="space-y-6 font-inter">
    {showHeader && <PageHeader title="Fidélité" description="Configurez votre programme et choisissez les établissements participants." />}
    {programId && created === "active" && active && <p role="status" className="rounded border border-green-300 bg-green-50 p-4">Votre programme est créé et actif. Vous pouvez partager la carte et ouvrir la caisse fidélité.</p>}
    {programId && created === "inactive" && !active && <p role="status" className="rounded border border-fog p-4">Votre programme est enregistré et reste inactif. Activez-le lorsque vous êtes prêt.</p>}
    {programId && created === "activation_failed" && !active && <p role="alert" className="rounded border border-amber-300 bg-amber-50 p-4">Le programme est enregistré. Son activation n’a pas été confirmée : vérifiez son statut et vos droits avant de réessayer.</p>}
    {programId && created === "activation_failed" && active && <p role="status" className="rounded border border-green-300 bg-green-50 p-4">Le programme est enregistré et actif.</p>}
    {programId && scopeId && <LoyaltyDistribution scopeId={scopeId} active={active} />}
    <form onSubmit={save} className="grid items-start gap-6 xl:grid-cols-2">
      <SectionCard className="space-y-5">
        <div><h2 className="okado-section-title">{programId ? "Modifier le programme" : "Créer un programme"}</h2>{!programId && <p className="mt-2 text-sm text-ash">Choisissez de l’activer maintenant ou de le conserver inactif.</p>}</div>
        <label className="block text-sm font-medium">Nombre de tampons pour obtenir la récompense
          <input className={field} type="number" min={3} max={20} step={1} required value={threshold} onChange={event => setThreshold(event.target.valueAsNumber)} />
          <span className="mt-1 block font-normal text-ash">Entre 3 et 20 tampons.</span>
        </label>
        <label className="block text-sm font-medium">Récompense
          <input className={field} required maxLength={200} value={reward} onChange={event => setReward(event.target.value)} placeholder="Ex. : un café offert" />
        </label>
        <label className="block text-sm font-medium">Conditions de la récompense
          <textarea className={field} maxLength={2000} rows={3} value={conditions} onChange={event => setConditions(event.target.value)} placeholder="Précisez les conditions applicables" />
        </label>
        <fieldset><legend className="text-sm font-medium">Établissements participants</legend><p className="mt-1 text-sm text-ash">Sélectionnez l’établissement courant et, si souhaité, les autres établissements qui partagent ce programme. Leur sélection ne les active pas.</p>
          {active && <p className="mt-1 text-sm text-ash">Pour modifier les établissements, désactivez d’abord le programme.</p>}
          <div className="mt-3 space-y-2">{locations.map(location => <label key={location.id} className="flex items-center gap-2 text-sm"><input type="checkbox" disabled={active} checked={locationIds.includes(location.id)} onChange={event => setLocationIds(ids => event.target.checked ? [...ids, location.id] : ids.filter(id => id !== location.id))} />{location.name}</label>)}</div>
        </fieldset>
        <p className="text-sm text-ash">Les cycles déjà commencés et les récompenses acquises conservent leurs conditions initiales.</p>
        {programId && <div className="space-y-2 border-t border-fog pt-4"><p className="text-sm font-semibold">Statut : {active ? "Actif" : "Inactif"}</p>
          <p className="text-sm text-ash">Pour activer, tous les établissements enregistrés doivent être autorisés, votre accès et votre abonnement valides et aucun autre programme actif ne doit les utiliser.</p>
          {dirty && <p className="text-sm text-ash">Enregistrez vos modifications avant de changer le statut.</p>}
          <Button type="button" variant="secondary" disabled={saving || dirty} aria-busy={saving} onClick={() => void transition()}>{saving ? "Traitement…" : active ? "Désactiver le programme" : "Activer le programme"}</Button>
        </div>}
        {message && <p role="alert" className="text-sm text-red-700">{message}</p>}
        {notice && <p role="status" className="text-sm">{notice}</p>}
        <div className="flex flex-wrap gap-3">
          {!programId && <Button type="submit" variant="primary" value="activate" disabled={saving}>{saving ? "Enregistrement…" : "Enregistrer et activer"}</Button>}
          <Button type="submit" variant={programId ? "primary" : "secondary"} value="save" disabled={saving}>{saving ? "Enregistrement…" : programId ? "Enregistrer les modifications" : "Enregistrer sans activer"}</Button>
        </div>
      </SectionCard>
      <SectionCard className="space-y-4" aria-label="Prévisualisation du programme">
        <h2 className="okado-section-title">Prévisualisation</h2>
        <p className="text-sm text-ash">Aperçu de votre carte de fidélité.</p>
        <div className="rounded-[16px] border border-fog p-5"><p className="font-medium">Votre carte de fidélité</p><p className="mt-2 text-sm">{Number.isInteger(threshold) && threshold >= 3 && threshold <= 20 ? threshold : "—"} tampons pour obtenir :</p><p className="mt-2 break-words text-lg font-semibold">{reward.trim() || "Votre récompense"}</p>{conditions.trim() && <p className="mt-3 whitespace-pre-wrap break-words text-sm text-ash">{conditions}</p>}<div aria-hidden="true" className="mt-5 flex flex-wrap gap-2">{Array.from({ length: Number.isInteger(threshold) && threshold >= 3 && threshold <= 20 ? threshold : 0 }, (_, index) => <span key={index} className="h-8 w-8 rounded-full border-2 border-fog" />)}</div></div>
      </SectionCard>
    </form>
  </div>;
}
