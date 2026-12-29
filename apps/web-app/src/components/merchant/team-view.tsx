"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { UsersRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader, SectionCard } from "@/components/ui/workspace";
import type { TeamOverview } from "@/lib/team-access-server";

const roleLabels: Record<string, string> = { admin:"Administrateur", manager:"Responsable", cashier:"Caisse", analyst:"Analyste" };

export function TeamView({ data, offset = 0 }: { data: TeamOverview; offset?: number }) {
  const router = useRouter();
  const [message, setMessage] = useState("");
  const [inviteLink, setInviteLink] = useState("");
  const [busy, setBusy] = useState(false);
  const roles = Object.entries(roleLabels).filter(([role]) => data.role === "owner" || role !== "admin");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const action = submitter?.value || String(values.get("action") ?? "");
    if ((action === "revoke" || action === "suspend" || action === "reactivate" || action === "revoke-invitation") &&
        !window.confirm("Confirmer cette action ?")) return;
    const payload = { action, email: values.get("email"), role: values.get("role"),
      locations: values.getAll("locations"), userId: values.get("userId"), id: values.get("id") };
    if (action === "suspend" || action === "reactivate" || action === "revoke") { payload.role = null; payload.locations = []; }
    if ((action === "issue" || action === "update") && payload.locations.length === 0) {
      setMessage("Choisissez au moins un établissement autorisé."); return;
    }
    setBusy(true); setMessage(""); setInviteLink("");
    try {
      const response = await fetch("/api/team", { method:"POST", headers:{ "Content-Type":"application/json" }, body:JSON.stringify(payload) });
      const result = await response.json();
      if (!response.ok) throw new Error("Cette action n’a pas pu être effectuée. Vérifiez les droits et réessayez.");
      if (action === "issue" && typeof result.id === "string" && typeof result.token === "string") {
        setInviteLink(`${window.location.origin}/team/accept#${encodeURIComponent(result.id)}.${encodeURIComponent(result.token)}`);
        form.reset(); setMessage("Invitation créée. Copiez le lien pour le transmettre à la personne.");
      } else setMessage("Modification enregistrée.");
      router.refresh();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Cette action n’a pas pu être effectuée."); }
    finally { setBusy(false); }
  }

  function siteChoices(selected: string[] = []) {
    return <fieldset className="space-y-2"><legend className="text-sm font-medium">Établissements autorisés</legend>
      <div className="flex flex-wrap gap-x-5 gap-y-2">{data.locations.map(site => <label key={site.id} className="flex items-center gap-2 text-sm"><input type="checkbox" name="locations" value={site.id} defaultChecked={selected.includes(site.id)} />{site.name}</label>)}</div>
      {data.locations.length === 0 ? <p className="text-sm text-ash">Aucun établissement actif disponible.</p> : null}
    </fieldset>;
  }
  function roleOptions() { return roles.map(([role, label]) => <option key={role} value={role}>{label}</option>); }

  return <div className="space-y-6">
    <PageHeader title="Équipe" icon={<UsersRound />} description="Invitez votre équipe et choisissez les établissements accessibles à chacun." />
    {message ? <p role="status" className="rounded border border-fog bg-white p-3 text-sm">{message}</p> : null}
    {inviteLink ? <div className="space-y-2 rounded border border-fog bg-white p-4"><label className="block text-sm font-medium" htmlFor="team-invite-link">Lien d’invitation</label><input id="team-invite-link" readOnly value={inviteLink} className="h-11 w-full rounded border border-fog px-3 text-sm" /><Button type="button" onClick={() => navigator.clipboard.writeText(inviteLink).then(() => setMessage("Lien copié.")).catch(() => setMessage("Sélectionnez le lien pour le copier."))}>Copier le lien</Button><p className="text-sm text-ash">Valable sept jours et utilisable une seule fois.</p></div> : null}
    <SectionCard className="space-y-4"><div><h2 className="okado-section-title">Inviter une personne</h2><p className="mt-1 text-sm text-ash">Choisissez son rôle et les établissements auxquels elle pourra accéder.</p></div>
      <form onSubmit={submit} className="space-y-4"><div className="grid gap-3 sm:grid-cols-2"><label className="space-y-1 text-sm font-medium">Adresse e-mail<input required type="email" name="email" maxLength={320} className="h-11 w-full rounded border border-fog bg-white px-3 font-normal" /></label><label className="space-y-1 text-sm font-medium">Rôle<select required name="role" defaultValue="" className="h-11 w-full rounded border border-fog bg-white px-3 font-normal"><option value="" disabled>Choisir un rôle</option>{roleOptions()}</select></label></div>{siteChoices()}<Button type="submit" name="action" value="issue" disabled={busy || data.locations.length === 0}>Créer l’invitation</Button></form>
    </SectionCard>
    <SectionCard className="space-y-4"><h2 className="okado-section-title">Membres</h2>{data.members.length === 0 ? <p className="text-sm text-ash">Aucun membre à gérer sur ces établissements.</p> : data.members.map(member => <form key={member.userId} onSubmit={submit} className="space-y-3 border-t border-fog py-4"><input type="hidden" name="userId" value={member.userId} /><div className="flex flex-wrap items-center justify-between gap-3"><div className="min-w-0"><p className="break-all font-medium">{member.email}</p><p className="text-sm text-ash">{member.status === "suspended" ? "Suspendu" : "Actif"}</p></div><label className="text-sm">Rôle <select name="role" defaultValue={member.role} className="h-10 rounded border border-fog bg-white px-2">{roleOptions()}</select></label></div>{siteChoices(member.locations)}<div className="flex flex-wrap gap-2"><Button type="submit" value="update" disabled={busy}>Enregistrer</Button>{member.status !== "suspended" ? <Button type="submit" value="suspend" disabled={busy}>Suspendre</Button> : <Button type="submit" value="reactivate" disabled={busy}>Rétablir</Button>}<Button type="submit" value="revoke" disabled={busy}>Révoquer</Button></div></form>)}</SectionCard>
    <SectionCard className="space-y-4"><h2 className="okado-section-title">Invitations en attente</h2>{data.invitations.length === 0 ? <p className="text-sm text-ash">Aucune invitation en attente.</p> : data.invitations.map(invite => <form key={invite.id} onSubmit={submit} className="flex flex-wrap items-center justify-between gap-3 border-t border-fog py-3"><input type="hidden" name="id" value={invite.id} /><div className="min-w-0"><p className="break-all font-medium">{invite.email}</p><p className="text-sm text-ash">{roleLabels[invite.role]} · expire le {new Intl.DateTimeFormat("fr-FR", { dateStyle:"medium", timeZone:"Europe/Paris" }).format(new Date(invite.expiresAt))}</p></div><Button type="submit" value="revoke-invitation" disabled={busy}>Révoquer</Button></form>)}</SectionCard>
    <nav aria-label="Pagination de l’équipe" className="flex items-center justify-between gap-3 text-sm"><span>Page {Math.floor(offset / 100) + 1}</span><div className="flex gap-2">{offset > 0 ? <Button asChild><Link href={`/team?offset=${Math.max(0, offset - 100)}`}>Précédent</Link></Button> : <Button disabled>Précédent</Button>}{data.hasNext ? <Button asChild><Link href={`/team?offset=${offset + 100}`}>Suivant</Link></Button> : <Button disabled>Suivant</Button>}</div></nav>
  </div>;
}
