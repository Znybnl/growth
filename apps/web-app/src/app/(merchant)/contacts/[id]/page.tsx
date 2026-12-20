import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader, SectionCard } from "@/components/ui/workspace";
import { listContacts } from "@/lib/contacts-repository";

export const dynamic = "force-dynamic";
export default async function ContactDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) notFound();
  const data = await listContacts({ q: "", source: "all", marketing: "all", page: 1, perPage: 25 }, { contactId: id });
  const row = data?.rows[0];
  if (!row) notFound();
  const sources: Record<string, string> = { game: "Jeu", loyalty: "Fidélité", import: "Import", manual: "Ajout manuel", unknown: "Non renseignée" };
  const states: Record<string, string> = { unknown: "Non renseigné", not_allowed: "Non autorisé", opposed: "Opposition" };
  return <div className="space-y-6"><Link className="text-sm text-primary hover:underline" href="/contacts">← Retour aux contacts</Link><PageHeader title="Fiche contact" description="Informations disponibles pour ce contact." /><SectionCard><dl className="grid gap-6 sm:grid-cols-2"><div><dt className="text-sm text-ash">Adresse e-mail</dt><dd className="mt-1 break-all font-medium">{row.email || "Non renseignée"}</dd></div><div><dt className="text-sm text-ash">Source</dt><dd className="mt-1">{sources[row.source] ?? "Non renseignée"}</dd></div><div><dt className="text-sm text-ash">État marketing</dt><dd className="mt-1">{states[row.marketing] ?? "Non renseigné"}</dd></div><div><dt className="text-sm text-ash">Date de création</dt><dd className="mt-1">{new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeZone: "Europe/Paris" }).format(new Date(row.createdAt))}</dd></div></dl><p className="mt-6 text-sm text-ash">L’absence de preuve ne signifie pas que le contact a accepté de recevoir des messages marketing.</p></SectionCard></div>;
}
