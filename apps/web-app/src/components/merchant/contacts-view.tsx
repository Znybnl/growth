import Link from "next/link";
import { UsersRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHeader, SectionCard } from "@/components/ui/workspace";

export type ContactListRow = { id: string; email: string; source: string; marketing: string; createdAt: string };
export type ContactListView = { rows: ContactListRow[]; total: number; page: number; perPage: number; q: string; source: string; marketing: string };

const sources: Record<string, string> = { all: "Toutes les sources", game: "Jeu", loyalty: "Fidélité", import: "Import", manual: "Ajout manuel", unknown: "Non renseignée" };
const marketing: Record<string, string> = { all: "Tous les états", allowed: "Autorisé", not_allowed: "Non autorisé", unknown: "Non renseigné", opposed: "Opposition", unreachable: "Injoignable" };

export function ContactsView({ data, basePath = "/contacts", canManage = false, canCreate = false }: { data: ContactListView; basePath?: string; canManage?: boolean; canCreate?: boolean }) {
  const pages = Math.max(1, Math.ceil(data.total / data.perPage));
  function pageUrl(page: number) {
    const params = new URLSearchParams({ q: data.q, source: data.source, marketing: data.marketing, page: String(page), per_page: String(data.perPage) });
    return `${basePath}?${params}`;
  }
  return <div className="space-y-6">
    <PageHeader title="Contacts" icon={<UsersRound />} description="Retrouvez les contacts de votre établissement et leur état marketing." actions={canCreate ? <Button asChild variant="primary"><Link href={`${basePath}/new`}>Ajouter un contact</Link></Button> : undefined} />
    <SectionCard className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="okado-section-title">Tous les contacts</h2><p className="mt-1 text-sm text-ash">{data.total} contact{data.total > 1 ? "s" : ""}</p></div>{canManage ? <Button asChild><Link href={`${basePath}/export?${new URLSearchParams({ q: data.q, source: data.source, marketing: data.marketing })}`}>Exporter en CSV</Link></Button> : null}</div>
      <form className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(12rem,1fr)_minmax(10rem,0.7fr)_minmax(10rem,0.7fr)_auto]" action={basePath}>
        <label className="space-y-1 text-sm font-medium">Recherche<input name="q" defaultValue={data.q} maxLength={100} placeholder="Adresse e-mail" className="h-11 w-full rounded border border-fog bg-white px-3 font-normal" /></label>
        <label className="space-y-1 text-sm font-medium">Source<select name="source" defaultValue={data.source} className="h-11 w-full rounded border border-fog bg-white px-3 font-normal">{Object.entries(sources).filter(([v]) => v !== "unknown").map(([v, label]) => <option key={v} value={v}>{label}</option>)}</select></label>
        <label className="space-y-1 text-sm font-medium">État marketing<select name="marketing" defaultValue={data.marketing} className="h-11 w-full rounded border border-fog bg-white px-3 font-normal">{Object.entries(marketing).filter(([v]) => v !== "allowed" && v !== "unreachable").map(([v, label]) => <option key={v} value={v}>{label}</option>)}</select></label>
        <Button type="submit" className="self-end">Filtrer</Button>
      </form>
      {data.rows.length === 0 ? <p className="rounded border border-fog p-5 text-sm text-ash">Aucun contact ne correspond à votre recherche.</p> : <><ul className="divide-y divide-fog sm:hidden">{data.rows.map(row => <li key={row.id} className="space-y-2 py-4 text-sm"><Link className="break-all font-medium text-primary hover:underline" href={`${basePath}/${encodeURIComponent(row.id)}`}>{row.email}</Link><dl className="grid grid-cols-2 gap-2"><div><dt className="text-ash">Source</dt><dd>{sources[row.source] ?? sources.unknown}</dd></div><div><dt className="text-ash">État marketing</dt><dd>{marketing[row.marketing] ?? marketing.unknown}</dd></div></dl></li>)}</ul><div className="hidden overflow-x-auto sm:block"><table className="w-full min-w-[640px] text-left text-sm"><thead className="border-b border-fog text-ash"><tr><th className="px-3 py-3">Adresse e-mail</th><th className="px-3 py-3">Source</th><th className="px-3 py-3">État marketing</th><th className="px-3 py-3">Ajouté le</th></tr></thead><tbody>{data.rows.map(row => <tr key={row.id} className="border-b border-fog last:border-0"><td className="px-3 py-4"><Link className="font-medium text-primary underline-offset-4 hover:underline" href={`${basePath}/${encodeURIComponent(row.id)}`}>{row.email}</Link></td><td className="px-3 py-4">{sources[row.source] ?? sources.unknown}</td><td className="px-3 py-4">{marketing[row.marketing] ?? marketing.unknown}</td><td className="px-3 py-4">{new Intl.DateTimeFormat("fr-FR", { dateStyle: "medium", timeZone: "Europe/Paris" }).format(new Date(row.createdAt))}</td></tr>)}</tbody></table></div></>}
      <nav aria-label="Pagination des contacts" className="flex flex-wrap items-center justify-between gap-3"><span className="text-sm text-ash">Page {data.page} sur {pages}</span><div className="flex gap-2">{data.page > 1 ? <Button asChild><Link href={pageUrl(data.page - 1)}>Précédent</Link></Button> : <Button disabled>Précédent</Button>}{data.page < pages ? <Button asChild><Link href={pageUrl(data.page + 1)}>Suivant</Link></Button> : <Button disabled>Suivant</Button>}</div></nav>
    </SectionCard>
  </div>;
}
