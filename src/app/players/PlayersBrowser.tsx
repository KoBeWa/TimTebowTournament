"use client";

import { useDeferredValue, useMemo, useState } from "react";
import Link from "next/link";
import { Search, X } from "lucide-react";
import { MANAGERS, MANAGER_COLORS, MANAGER_INK } from "@/lib/constants";
import { playerHref, POSITIONS, type PlayerListRow } from "@/lib/players";
import PlayerAvatar, { PlayerCutout } from "@/components/PlayerAvatar";
import PageHeader from "@/components/ui/PageHeader";
import Tabs from "@/components/ui/Tabs";
import Helmet from "@/components/manager/Helmet";
import ManagerName from "@/components/ui/ManagerName";
import { fmtInt, fmtNum } from "@/lib/format";

type SortKey = "starter_points" | "avg_start" | "starts" | "managers" | "times_drafted" | "moves" | "player_name";

const SORTS: { key: SortKey; label: string; head: string; title?: string }[] = [
  { key: "starter_points", label: "Punkte", head: "Punkte", title: "Punkte als Starter, alle Manager" },
  { key: "starts", label: "Starts", head: "Starts" },
  { key: "avg_start", label: "Schnitt pro Start", head: "Ø", title: "Punkte im Schnitt pro Start" },
  { key: "managers", label: "Anzahl Manager", head: "Manager", title: "So viele Manager hatten ihn im Kader" },
  { key: "times_drafted", label: "Wie oft gedraftet", head: "Gedraftet" },
  { key: "moves", label: "Anzahl Moves", head: "Moves", title: "Adds, Drops und Trades" },
  { key: "player_name", label: "Name", head: "Spieler" },
];
const POS_TABS = ["all", ...POSITIONS].map((p) => ({ key: p as string, label: p === "all" ? "Alle" : p }));
const PAGE = 25, MORE = 50;

/** "Ja'Marr Chase" is found by "jamarr" */
const plainName = (s: string) => s.normalize("NFD").toLowerCase().replace(/[^a-z0-9 ]/g, "");

const figure = (p: PlayerListRow, k: SortKey) => {
  if (k === "avg_start") return p.avg_start != null ? fmtNum(p.avg_start) : "–";
  if (k === "player_name" || k === "starter_points") return fmtNum(p.starter_points);
  return fmtInt(p[k] ?? 0);
};
const unit: Record<SortKey, string> = {
  starter_points: "Punkte", player_name: "Punkte", avg_start: "im Schnitt", starts: "Starts",
  managers: "Manager", times_drafted: "mal gedraftet", moves: "Moves",
};
const years = (p: PlayerListRow) =>
  !p.first_season ? "" : p.first_season === p.last_season ? `${p.first_season}` : `${p.first_season} bis ${p.last_season}`;

// The photo stands on the colour of the manager who had him longest
function block(p: PlayerListRow) {
  return p.top_manager
    ? { background: MANAGER_COLORS[p.top_manager], color: MANAGER_INK[p.top_manager] }
    : { background: "var(--color-paper-3)" };
}

function Owner({ p, size = 18 }: { p: PlayerListRow; size?: number }) {
  if (!p.top_manager) return null;
  return (
    <span className="flex items-center gap-1.5">
      <Helmet id={p.top_manager} size={size} />
      <span className="font-semibold text-ink">{p.top_manager}</span>
      <span className="tabular-nums">{p.top_manager_weeks} Wochen</span>
    </span>
  );
}

// Number one: the big card
function Lead({ p, sort }: { p: PlayerListRow; sort: SortKey }) {
  return (
    <li className="min-w-0">
      <Link href={playerHref(p.player_key)} className="group flex h-full flex-col rounded-[var(--radius-card)] border border-rule bg-paper-2 hover:border-ink">
        <div className="relative min-h-44 flex-1 overflow-hidden rounded-t-[3px] sm:min-h-64" style={block(p)}>
          <span className="score absolute left-4 top-3 text-5xl" aria-label="Platz 1">1</span>
          <PlayerCutout p={p} eager className="absolute inset-0 px-3 pt-3" textClass="text-6xl sm:text-8xl" />
        </div>
        <div className="p-4 sm:p-5">
          <p className="display-title text-3xl text-ink underline-offset-4 group-hover:underline sm:text-4xl">{p.player_name}</p>
          <p className="mt-2 flex flex-wrap items-baseline gap-x-2 text-muted">
            <span className="score text-5xl text-ink">{figure(p, sort)}</span>{unit[sort]}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-rule pt-3 text-sm text-muted">
            <span>{p.position ?? "–"}</span><span className="tabular-nums">{p.starts} Starts</span><Owner p={p} />
          </div>
        </div>
      </Link>
    </li>
  );
}

// Numbers two to four: one row each, the same height whatever the name does
function Runner({ p, rank, sort }: { p: PlayerListRow; rank: number; sort: SortKey }) {
  return (
    <li className="flex min-w-0">
      <Link href={playerHref(p.player_key)} className="group flex w-full items-stretch rounded-[var(--radius-card)] border border-rule bg-paper-2 hover:border-ink">
        <span className="relative flex w-24 shrink-0 items-end overflow-hidden rounded-l-[3px] sm:w-36" style={block(p)}>
          <span className="score absolute left-2 top-1.5 text-2xl" aria-label={`Platz ${rank}`}>{rank}</span>
          <PlayerCutout p={p} eager className="h-24 w-full pt-2 sm:h-32" textClass="pl-3 text-2xl sm:text-4xl" />
        </span>
        <span className="flex min-w-0 flex-1 flex-col justify-center p-3 sm:p-4">
          <span className="display-title text-lg text-ink underline-offset-4 group-hover:underline sm:text-2xl">{p.player_name}</span>
          <span className="mt-1 flex flex-wrap items-baseline gap-x-2 text-sm text-muted">
            <span className="score text-2xl text-ink sm:text-3xl">{figure(p, sort)}</span>{unit[sort]}
          </span>
          <span className="mt-1 flex flex-wrap items-center gap-x-3 text-sm text-muted">
            <span>{p.position ?? "–"}</span><Owner p={p} size={16} />
          </span>
        </span>
      </Link>
    </li>
  );
}

export default function PlayersBrowser({ players }: { players: PlayerListRow[] }) {
  const [query, setQuery] = useState("");
  const [pos, setPos] = useState("all");
  const [manager, setManager] = useState("all");
  const [sort, setSort] = useState<SortKey>("starter_points");
  const [limit, setLimit] = useState(PAGE);
  const deferred = useDeferredValue(query);

  const named = useMemo(() => players.filter((p) => p.player_name).map((p) => ({ p, search: plainName(p.player_name) })), [players]);
  const rows = useMemo(() => {
    const q = plainName(deferred.trim());
    return named
      .filter((r) => !q || r.search.includes(q))
      .map((r) => r.p)
      .filter((p) => (pos === "all" || p.position === pos) && (manager === "all" || p.top_manager === manager))
      .sort((a, b) => sort === "player_name" ? a.player_name.localeCompare(b.player_name) : Number(b[sort] ?? 0) - Number(a[sort] ?? 0));
  }, [named, deferred, pos, manager, sort]);

  // Every change of a filter starts the list at the top again
  const pick = <T,>(set: (v: T) => void) => (v: T) => { set(v); setLimit(PAGE); };
  const setQ = pick(setQuery), setP = pick(setPos), setM = pick(setManager), setS = pick(setSort);
  const reset = () => { setQ(""); setP("all"); setM("all"); };
  const cardSort = sort === "player_name" ? "starter_points" : sort;
  const best = sort === "player_name" ? [...rows].sort((a, b) => b.starter_points - a.starter_points).slice(0, 4) : rows.slice(0, 4);
  const shown = rows.slice(0, limit);
  const sortLabel = SORTS.find((s) => s.key === cardSort)!.label;

  return (
    <div className="space-y-10 sm:space-y-14">
      <div>
        <PageHeader title="Spieler" description={`Alle ${fmtInt(named.length)} Spieler, die seit 2015 in einem Kader der Liga standen.`} />
        <label className="relative block">
          <Search size={22} aria-hidden="true" className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
          <input type="search" value={query} onChange={(e) => setQ(e.target.value)} placeholder="Spieler suchen"
            aria-label="Spieler suchen" autoComplete="off" enterKeyHint="search"
            className="h-16 w-full !pl-12 !pr-14 text-xl font-semibold sm:h-20 sm:text-3xl [&::-webkit-search-cancel-button]:hidden" />
          {query && (
            <button type="button" onClick={() => setQ("")} aria-label="Suche leeren"
              className="absolute right-2 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center text-muted hover:text-ink">
              <X size={22} aria-hidden="true" />
            </button>
          )}
        </label>
        <div className="mt-4 flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <Tabs label="Position" value={pos} onChange={setP} tabs={POS_TABS} />
          <div className="flex gap-3 max-sm:w-full">
            <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm text-muted" title="Manager, der ihn am längsten im Kader hatte">
              Meist bei
              <select value={manager} onChange={(e) => setM(e.target.value)}>
                <option value="all">Allen</option>
                {MANAGERS.map((m) => <option key={m} value={m}>{m}</option>)}
              </select>
            </label>
            <label className="flex min-w-0 flex-1 flex-col gap-1 text-sm text-muted">
              Sortiert nach
              <select value={sort} onChange={(e) => setS(e.target.value as SortKey)}>
                {SORTS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
              </select>
            </label>
          </div>
        </div>
      </div>

      <p className="sr-only" role="status">{rows.length} Spieler gefunden</p>

      {rows.length === 0 ? (
        <div className="cell flex flex-col items-start gap-3 p-5">
          <p>Kein Spieler passt zu dieser Suche und diesen Filtern.</p>
          <button type="button" onClick={reset} className="btn">Suche und Filter zurücksetzen</button>
        </div>
      ) : (
        <div className={`space-y-10 sm:space-y-14 ${deferred !== query ? "opacity-60" : ""}`}>
          {/* On a phone a search shows its hits right away, without the cards in between */}
          <section className={query ? "max-sm:hidden" : ""}>
            <h2 className="section-title">
              {manager !== "all" ? `${manager}s Beste` : "Die Besten"}{pos !== "all" ? ` auf ${pos}` : ""}
            </h2>
            <p className="mt-2 text-sm text-muted">Sortiert nach: {sortLabel}. Die Farbe zeigt, wer ihn am längsten hatte.</p>
            <ol className="mt-5 grid grid-cols-1 gap-3 sm:gap-4 lg:grid-cols-2">
              {best[0] && <Lead p={best[0]} sort={cardSort} />}
              {best.length > 1 && (
                <li className="min-w-0">
                  <ol start={2} className="grid h-full auto-rows-fr grid-cols-1 gap-3 sm:gap-4">
                    {best.slice(1).map((p, i) => <Runner key={p.player_key} p={p} rank={i + 2} sort={cardSort} />)}
                  </ol>
                </li>
              )}
            </ol>
          </section>

          <section>
            <h2 className="section-title">{query ? "Treffer" : "Die ganze Liste"}
              <span className="ml-3 text-base font-medium tabular-nums tracking-normal text-muted">{fmtInt(rows.length)}</span>
            </h2>
            <div className="mt-5 border-t-2 border-ink">
              <table className="w-full text-sm">
                <thead className="max-lg:sr-only">
                  <tr className="border-b border-rule">
                    {[SORTS[6], ...SORTS.slice(0, 6)].map((s) => (
                      <th key={s.key} title={s.title} aria-sort={sort === s.key ? (s.key === "player_name" ? "ascending" : "descending") : undefined}
                        className={s.key === "player_name" ? "text-left" : "px-3 text-right"}>
                        <button type="button" onClick={() => setS(s.key)}
                          className={`inline-flex min-h-11 min-w-11 items-center ${s.key === "player_name" ? "" : "justify-end"} ${sort === s.key ? "font-bold text-ink underline decoration-accent decoration-4 underline-offset-8" : "hover:text-ink"}`}>
                          {s.head}
                        </button>
                      </th>
                    ))}
                    <th className="pl-6 text-left">Meist bei</th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((p) => (
                    <tr key={p.player_key} className="border-b border-rule">
                      <td className="max-w-0 py-2 pr-3 lg:max-w-none lg:w-[30%]">
                        <Link href={playerHref(p.player_key)} className="group flex min-h-12 items-center gap-3">
                          <PlayerAvatar p={p} size={44} />
                          <span className="min-w-0">
                            <span className="block text-base font-semibold text-ink underline-offset-4 group-hover:underline">{p.player_name}</span>
                            <span className="flex flex-wrap items-center gap-x-3 text-muted">
                              <span>{p.position ?? "–"}</span>
                              <span className="tabular-nums max-sm:hidden">{years(p)}</span>
                              {p.top_manager && (
                                <span className="flex items-center gap-1 lg:hidden"><Helmet id={p.top_manager} size={16} />{p.top_manager}</span>
                              )}
                            </span>
                          </span>
                        </Link>
                      </td>
                      {SORTS.slice(0, 6).map((s) => (
                        <td key={s.key} className={`px-3 text-right tabular-nums max-lg:hidden ${sort === s.key ? "font-bold text-ink" : "text-ink-2"}`}>{figure(p, s.key)}</td>
                      ))}
                      <td className="whitespace-nowrap pl-6 max-lg:hidden">
                        {p.top_manager ? (
                          <span className="flex items-center gap-2">
                            <ManagerName id={p.top_manager} size={20} />
                            <span className="tabular-nums text-muted">{p.top_manager_weeks} Wochen</span>
                          </span>
                        ) : "–"}
                      </td>
                      <td className="w-px whitespace-nowrap py-2 text-right lg:hidden">
                        <span className="score block text-xl">{figure(p, sort)}</span>
                        <span className="text-muted">{unit[sort]}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {rows.length > shown.length && (
              <button type="button" className="btn mt-5 w-full sm:w-auto" onClick={() => setLimit(limit + MORE)}>
                Mehr zeigen ({fmtInt(rows.length - shown.length)} weitere)
              </button>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
