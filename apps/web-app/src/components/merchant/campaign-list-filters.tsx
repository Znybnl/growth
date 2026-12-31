import Link from "next/link";

export function CampaignListFilters({ query, status = "all", action = "/campaigns", counts }: {
  query: string; status?: string; action?: string;
  counts?: { all: number; active: number; paused: number };
}) {
  const statusHref = (value: string) => {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (value !== "all") params.set("status", value);
    const search = params.toString();
    return search ? `${action}?${search}` : action;
  };

  return <form key={JSON.stringify([query, status])} action={action} method="get" role="search" aria-label="Filtrer les jeux" className="grid min-w-0 gap-3">
    {counts ? <nav className="flex min-w-0 gap-2 overflow-x-auto p-0.5" aria-label="Filtre rapide par statut">
      {([
        ["all", "Tous", counts.all],
        ["active", "Actifs", counts.active],
        ["paused", "En pause", counts.paused],
      ] as const).map(([value, label, count]) => <Link key={value} href={statusHref(value)} prefetch={false} aria-current={status === value ? "page" : undefined}
        className={`flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border px-3 text-sm font-semibold transition-colors ${status === value ? "border-aubergine bg-aubergine text-white" : "border-fog bg-white text-carbon hover:border-aubergine/50"}`}>
        {label}<span className={status === value ? "text-white/75" : "text-ash"}>{count}</span>
      </Link>)}
    </nav> : null}
    <div className="okado-card flex min-w-0 flex-wrap items-end gap-3 p-3 sm:p-4">
      <label className="min-w-0 flex-[1_1_12rem] text-sm font-medium text-carbon">
        Rechercher un jeu
        <input type="search" name="q" defaultValue={query} placeholder="Nom ou texte du jeu" className="mt-1 min-h-11 w-full rounded-lg border border-fog bg-white px-3 text-base sm:text-sm" />
      </label>
      {counts ? <input type="hidden" name="status" value={status} /> : (
        <label className="min-w-0 text-sm font-medium text-carbon">Statut
          <select name="status" defaultValue={status} className="mt-1 min-h-11 w-full rounded-lg border border-fog bg-white px-3 text-base sm:text-sm">
            <option value="all">Tous</option><option value="active">Actifs</option><option value="paused">En pause</option>
          </select>
        </label>
      )}
      <div className="flex items-center gap-2">
        <button type="submit" className="okado-secondary-action min-h-11 px-4">Filtrer</button>
        {query || status !== "all" ? <Link href={action} prefetch={false} className="okado-link flex min-h-11 items-center text-sm">Effacer</Link> : null}
      </div>
    </div>
  </form>;
}
