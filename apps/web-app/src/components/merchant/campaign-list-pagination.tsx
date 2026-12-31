import Link from "next/link";

const numberFormatter = new Intl.NumberFormat("fr-FR");

export const CAMPAIGN_LIST_PAGE_SIZE = 10;

export function CampaignListPagination({
  page,
  total,
  query,
  status,
  gameType,
  action,
}: {
  page: number;
  total: number;
  query: string;
  status: string;
  gameType: string;
  action: string;
}) {
  if (!total) return null;
  const pageCount = Math.ceil(total / CAMPAIGN_LIST_PAGE_SIZE);

  const hrefForPage = (target: number) => {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (status !== "all") params.set("status", status);
    if (gameType) params.set("type", gameType);
    params.set("page", String(target));
    return `${action}?${params.toString()}`;
  };
  const first = (page - 1) * CAMPAIGN_LIST_PAGE_SIZE + 1;
  const last = Math.min(page * CAMPAIGN_LIST_PAGE_SIZE, total);
  const nextCount = Math.min(CAMPAIGN_LIST_PAGE_SIZE, total - last);
  const summary = <p className="text-sm text-ash" aria-live="polite">
    {numberFormatter.format(first)}–{numberFormatter.format(last)} sur {numberFormatter.format(total)} {total === 1 ? "jeu" : "jeux"}
    {pageCount > 1 ? ` · page ${page} sur ${pageCount}` : null}
  </p>;
  const footer = "flex flex-wrap items-center justify-between gap-3 border-t border-fog px-4 py-3";

  if (pageCount === 1) return <div className={footer}>{summary}</div>;

  return <nav className={footer} aria-label="Pagination des jeux">
    {summary}
    <div className="flex items-center gap-2">
      {page > 1 ? <Link href={hrefForPage(page - 1)} prefetch={false} className="okado-secondary-action min-h-11 px-3">Précédent</Link> : null}
      {page < pageCount ? <Link href={hrefForPage(page + 1)} prefetch={false} className="okado-secondary-action min-h-11 px-3">{nextCount === 1 ? "Voir le suivant" : `Voir les ${numberFormatter.format(nextCount)} suivants`}</Link> : null}
    </div>
  </nav>;
}
