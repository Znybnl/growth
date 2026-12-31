import { Check, ChevronDown, Search, SlidersHorizontal } from "lucide-react";
import Form from "next/form";
import Link from "next/link";

import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { gameTypeLabel } from "@/lib/format";
import type { GameType } from "@/lib/types";
import styles from "./campaign-list.module.css";

export function CampaignListFilters({ query, status, gameType, action, counts }: {
  query: string;
  status: string;
  gameType: GameType | "";
  action: string;
  counts: { all: number; active: number; paused: number };
}) {
  const filterHref = (nextStatus: string, nextType: GameType | "") => {
    const params = new URLSearchParams();
    if (query) params.set("q", query);
    if (nextStatus !== "all") params.set("status", nextStatus);
    if (nextType) params.set("type", nextType);
    const search = params.toString();
    return search ? `${action}?${search}` : action;
  };

  return <>
    <nav className={styles.statusTabs} aria-label="Filtre rapide par statut">
      {([
        ["all", "Tous", counts.all],
        ["active", "Actifs", counts.active],
        ["paused", "En pause", counts.paused],
      ] as const).map(([value, label, count]) => (
        <Link key={value} href={filterHref(value, gameType)} prefetch={false} aria-current={status === value ? "page" : undefined}>
          {label}{value === "all" && <span className={styles.allLabel}> les jeux</span>} <span className="tabular-nums">({count})</span>
        </Link>
      ))}
    </nav>

    <div className={styles.toolbar}>
      <Form key={JSON.stringify([query, status, gameType])} action={action} prefetch={false} role="search" aria-label="Rechercher dans les jeux"
        className={`flex h-11 min-w-0 items-center rounded-xl border border-fog bg-white focus-within:ring-2 focus-within:ring-primary/40 ${styles.searchForm}`}>
        <button type="submit" className="grid size-11 shrink-0 place-items-center rounded-xl text-ash hover:text-aubergine" aria-label="Lancer la recherche">
          <Search size={17} aria-hidden="true" />
        </button>
        <input aria-label="Rechercher un jeu" name="q" type="search" defaultValue={query} placeholder="Rechercher un jeu"
          className="h-full min-w-0 flex-1 !rounded-none !border-0 !bg-transparent !py-0 !ps-0 pe-2 text-base !shadow-none !ring-0 !outline-none placeholder:text-ash sm:text-sm" />
        {status !== "all" && <input type="hidden" name="status" value={status} />}
        {gameType && <input type="hidden" name="type" value={gameType} />}
      </Form>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button type="button" className="okado-secondary-action min-h-11 gap-2 px-3"
            aria-label={gameType ? gameTypeLabel(gameType) : "Filtrer par type de jeu"}>
            <SlidersHorizontal size={16} aria-hidden="true" />
            <span className={styles.typeLabel}>{gameType ? gameTypeLabel(gameType) : "Filtrer par type de jeu"}</span>
            <span className={styles.typeShortLabel}>{gameType === "wheel" ? "Roue" : gameType === "scratch" ? "Ticket" : "Type"}</span>
            <ChevronDown size={14} className={styles.typeLabel} aria-hidden="true" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent className="min-w-52">
          {(["", "wheel", "scratch"] as const).map(value => (
            <DropdownMenuItem key={value} asChild>
              <Link href={filterHref(status, value)} prefetch={false} aria-current={gameType === value ? "true" : undefined}
                className="min-h-10 cursor-pointer justify-between">
                {value ? gameTypeLabel(value) : "Tous les types"}
                {gameType === value && <Check size={16} aria-hidden="true" />}
              </Link>
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
      {(query || status !== "all" || gameType) && <Link href={action} prefetch={false} className="okado-link flex min-h-11 items-center text-sm">Effacer</Link>}
    </div>
  </>;
}
