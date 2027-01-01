"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { PageHeader, SectionCard } from "@/components/ui/workspace";

type State = "active" | "suspended" | "revoked";
type Entry = { workspaceId:string; scopeId:string; scopeName:string; locationId:string; locationName:string; state:State; changedAt:string; actorId:string | null; previousState:State | null; history?: { actorId:string; previousState:State | null; newState:State; changedAt:string }[] };
const pendingLabels: Record<State,string> = { active:"Habilitation…", suspended:"Suspension…", revoked:"Révocation…" };
type Target = Pick<Entry,"workspaceId"|"scopeId"|"locationId">;
const entryKey = (entry:Target) => `${entry.workspaceId}:${entry.scopeId}:${entry.locationId}`;
const labels: Record<State,string> = { active:"Habilité", suspended:"Suspendu", revoked:"Révoqué" };
export function LoyaltyPilotAdmin() {
  const [rows,setRows] = useState<Entry[] | null>(null);
  const [workspaceId,setWorkspace] = useState("");
  const [scopeId,setScope] = useState("");
  const [locationId,setLocation] = useState("");
  const [message,setMessage] = useState("");
  const [pending,setPending] = useState<{ key:string; state:State; label:string } | null>(null);
  const busy = pending !== null;
  const inFlight = useRef(false);
  async function refresh() {
    const response=await fetch("/api/admin/loyalty-pilots",{cache:"no-store"});
    if (!response.ok) throw new Error("Lecture indisponible.");
    const data=await response.json(); if (!Array.isArray(data.authorizations)) throw new Error("Réponse invalide."); setRows(data.authorizations);
  }
  useEffect(()=>{
    let active=true;
    void fetch("/api/admin/loyalty-pilots",{cache:"no-store"}).then(async response=>{
      if (!response.ok) throw new Error("Lecture indisponible.");
      const data=await response.json();
      if (!Array.isArray(data.authorizations)) throw new Error("Réponse invalide.");
      if (active) setRows(data.authorizations);
    }).catch(()=>{if(active) setMessage("Lecture indisponible.");});
    return ()=>{active=false;};
  },[]);
  async function change(entry:Target,state:State,form = false) {
    if (inFlight.current) return;
    const action=state==="active"?"habiliter":state==="suspended"?"suspendre":"révoquer";
    if (!window.confirm(`Confirmer : ${action} cet établissement pour ce périmètre ?`)) return;
    inFlight.current = true;
    const label = !form && state === "active" ? "Réactivation…" : pendingLabels[state];
    setPending({ key:form ? "form" : entryKey(entry), state, label });
    setMessage("");
    try {
      const response=await fetch("/api/admin/loyalty-pilots",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({workspaceId:entry.workspaceId,scopeId:entry.scopeId,locationId:entry.locationId,state,confirmed:true})});
      if (!response.ok) throw new Error("Modification impossible. Vérifiez le périmètre et vos accès.");
      await refresh(); setMessage("Habilitation enregistrée.");
    } catch { setMessage("Modification impossible. Vérifiez le périmètre et vos accès."); }
    finally { inFlight.current = false; setPending(null); }
  }
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault(); await change({workspaceId:workspaceId.trim(),scopeId:scopeId.trim(),locationId:locationId.trim()},"active",true);
  }
  const field="mt-1 w-full rounded border border-fog bg-white px-3 py-2";
  return <div className="space-y-6 pb-8">
    <PageHeader eyebrow="Administration" title="Pilotes fidélité" description="Gérez les établissements explicitement autorisés. La suspension conserve les droits acquis." />
    <SectionCard><form onSubmit={submit} className="space-y-4">
      <h2 className="okado-section-title">Habiliter un établissement</h2>
      <p className="text-sm text-ash">Renseignez les identifiants du workspace, du scope et de l’établissement. Chaque établissement doit être habilité séparément.</p>
      <div className="grid gap-3 lg:grid-cols-3">
        <label className="text-sm font-medium">Workspace<input className={field} required maxLength={200} value={workspaceId} onChange={e=>setWorkspace(e.target.value)} /></label>
        <label className="text-sm font-medium">Scope<input className={field} required value={scopeId} onChange={e=>setScope(e.target.value)} /></label>
        <label className="text-sm font-medium">Établissement<input className={field} required maxLength={200} value={locationId} onChange={e=>setLocation(e.target.value)} /></label>
      </div>
      <button disabled={busy} aria-busy={pending?.key === "form"} className="okado-primary-action px-4 py-2 text-sm">{pending?.key === "form" ? pending.label : "Habiliter"}</button>
    </form></SectionCard>
    <p role="status" aria-atomic="true" className={message ? "text-sm" : "sr-only"}>{pending?.label || message}</p>
    <SectionCard><h2 className="okado-section-title">Habilitations</h2><p className="mt-2 text-sm text-ash">Les 200 habilitations les plus récemment modifiées sont affichées.</p>
      {rows === null ? (!message && <p className="py-6 text-sm text-ash">Chargement…</p>) : rows.length===0 ? <p className="py-6 text-sm text-ash">Aucune habilitation affichée.</p> : <div className="mt-4 overflow-x-auto"><table className="block w-full text-left text-sm md:table"><thead className="hidden md:table-header-group"><tr><th className="p-2">Périmètre</th><th className="p-2">État</th><th className="p-2">Dernier changement</th><th className="p-2">Actions</th></tr></thead><tbody className="block md:table-row-group">
      {rows.map(row=><tr key={entryKey(row)} className="block border-t border-fog py-2 md:table-row"><td className="block p-2 md:table-cell"><strong>{row.locationName}</strong><div>{row.scopeName}</div><div className="break-all text-xs text-ash">{row.workspaceId} / {row.scopeId} / {row.locationId}</div></td><td className="block p-2 md:table-cell"><span className="font-medium md:hidden">État : </span>{labels[row.state]}</td><td className="block p-2 md:table-cell"><span className="font-medium md:hidden">Dernier changement : </span>{new Date(row.changedAt).toLocaleString("fr-FR")}<div className="break-all text-xs text-ash">{row.actorId || "Auteur indisponible"}</div>{Boolean(row.history?.length) && <details className="mt-2 text-xs"><summary className="cursor-pointer underline">Historique récent</summary><ul className="mt-2 space-y-2">{row.history?.map((event,index)=><li key={index}>{new Date(event.changedAt).toLocaleString("fr-FR")} · {event.actorId} · {event.previousState ? labels[event.previousState] : "Création"} → {labels[event.newState]}</li>)}</ul></details>}</td><td className="block p-2 md:table-cell"><div className="flex flex-wrap gap-2">{(["active","suspended","revoked"] as State[]).filter(s=>s!==row.state && !(row.state==='revoked' && s==='suspended')).map(s=>{
        const isPending = pending?.key === entryKey(row) && pending.state === s;
        return <button key={s} disabled={busy} aria-busy={isPending} onClick={()=>void change(row,s)} className="okado-secondary-action px-3 py-2 text-xs">{isPending ? pending.label : s==="active"?"Réactiver":s==="suspended"?"Suspendre":"Révoquer"}</button>;
      })}</div></td></tr>)}
      </tbody></table></div>}
    </SectionCard>
  </div>;
}
