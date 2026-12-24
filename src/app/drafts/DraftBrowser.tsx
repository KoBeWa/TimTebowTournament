"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp } from "lucide-react";
import { SEASONS, MANAGERS } from "@/lib/constants";
import ManagerName from "@/components/ui/ManagerName";
import { sign, toneOf, TONE_TEXT } from "./shared";

export interface DraftPick {
  season_year: number;
  manager_id: string;
  round: number;
  overall_pick: number;
  player_name: string;
  position: string;
  team: string | null;
  grade4: number | null;
  actual_pts: number;
  projected_pts: number;
}

type SortKey = "manager_id" | "season_year" | "round" | "overall_pick" | "position" | "team" | "player_name" | "grade4";

// `cls` drops columns on phones, where their content moves under the player's name
const COLS: { key: SortKey; label: string; right?: boolean; cls?: string }[] = [
  { key: "player_name", label: "Spieler" },
  { key: "manager_id", label: "Manager", cls: "hidden md:table-cell" },
  { key: "season_year", label: "Saison", cls: "hidden md:table-cell" },
  { key: "round", label: "Runde", right: true, cls: "hidden md:table-cell" },
  { key: "overall_pick", label: "Pick", right: true },
  { key: "position", label: "Pos", cls: "hidden md:table-cell" },
  { key: "team", label: "Team", cls: "hidden md:table-cell" },
  { key: "grade4", label: "Note", right: true },
];

function sortValue(p: DraftPick, key: SortKey): number | string {
  if (key === "team") return p.team ?? "ZZZ";
  if (key === "grade4") return p.grade4 ?? -999;
  return p[key] as number | string;
}

const POSITIONS = ["QB", "RB", "WR", "TE", "K", "DST"];
// Phones page by 20, wider screens start with 50 and add 100
const PHONE = "(max-width: 639px)";
const watchPhone = (onChange: () => void) => {
  const list = window.matchMedia(PHONE);
  list.addEventListener("change", onChange);
  return () => list.removeEventListener("change", onChange);
};

export default function DraftBrowser({ picks }: { picks: DraftPick[] }) {
  const [season, setSeason] = useState<number | "all">("all");
  const [manager, setManager] = useState("all");
  const [position, setPosition] = useState("all");
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState<SortKey>("overall_pick");
  const [sortDir, setSortDir] = useState<1 | -1>(1);
  const [more, setMore] = useState(0);
  const phone = useSyncExternalStore(watchPhone, () => window.matchMedia(PHONE).matches, () => false);
  const shown = phone ? 20 + more * 20 : 50 + more * 100;

  function handleSort(key: SortKey) {
    if (sortKey === key) setSortDir((d) => (d === 1 ? -1 : 1));
    else {
      setSortKey(key);
      setSortDir(key === "grade4" ? -1 : 1);
    }
    setMore(0);
  }
  const reset = () => { setSeason("all"); setManager("all"); setPosition("all"); setQuery(""); setMore(0); };
  const change = <T,>(set: (v: T) => void) => (v: T) => { set(v); setMore(0); };

  const needle = query.trim().toLowerCase();
  const filtered = picks
    .filter((p) => (season === "all" || p.season_year === season)
      && (manager === "all" || p.manager_id === manager)
      && (position === "all" || p.position === position)
      && (!needle || p.player_name.toLowerCase().includes(needle)))
    .sort((a, b) => {
      const av = sortValue(a, sortKey);
      const bv = sortValue(b, sortKey);
      if (av < bv) return -1 * sortDir;
      if (av > bv) return 1 * sortDir;
      // Secondary sort: natural pick order
      if (a.season_year !== b.season_year) return a.season_year - b.season_year;
      return a.overall_pick - b.overall_pick;
    });

  const avgGrade = filtered.length ? filtered.reduce((s, p) => s + (p.grade4 ?? 0), 0) / filtered.length : null;
  const filtering = season !== "all" || manager !== "all" || position !== "all" || needle !== "";

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <label className="flex flex-col gap-1 text-sm text-muted">Saison
          <select value={season} onChange={(e) => change(setSeason)(e.target.value === "all" ? "all" : Number(e.target.value))}>
            <option value="all">Alle Saisons</option>
            {SEASONS.slice().reverse().map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm text-muted">Manager
          <select value={manager} onChange={(e) => change(setManager)(e.target.value)}>
            <option value="all">Alle Manager</option>
            {MANAGERS.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm text-muted">Position
          <select value={position} onChange={(e) => change(setPosition)(e.target.value)}>
            <option value="all">Alle Positionen</option>
            {POSITIONS.map((p) => <option key={p} value={p}>{p}</option>)}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-sm text-muted">Spieler suchen
          <input type="search" value={query} onChange={(e) => change(setQuery)(e.target.value)} placeholder="Name" />
        </label>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2">
        <p className="text-sm text-muted" aria-live="polite">
          <span className="tabular-nums">{filtered.length}</span> Picks
          {avgGrade !== null && <>, Ø Note <span className={`font-bold tabular-nums ${avgGrade >= 0 ? "text-ok" : "text-bad"}`}>{sign(avgGrade)}</span></>}
        </p>
        <div className="flex flex-wrap items-center gap-x-5">
          {filtering && <button type="button" className="more" onClick={reset}>Filter zurücksetzen</button>}
          {season !== "all" && <Link href={`/drafts/${season}`} className="more">Draftboard {season} ansehen</Link>}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="cell flex flex-col items-center gap-3 py-12 text-center text-muted">
          Für diese Auswahl gibt es keine Picks.
          <button type="button" className="btn" onClick={reset}>Filter zurücksetzen</button>
        </div>
      ) : (
        <div className="cell overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs">
                {COLS.map((col, i) => {
                  const active = sortKey === col.key;
                  return (
                    <th key={col.key} aria-sort={active ? (sortDir === 1 ? "ascending" : "descending") : "none"}
                      className={`whitespace-nowrap px-2 ${i === 0 ? "pl-3 sm:pl-5" : ""} ${i === COLS.length - 1 ? "pr-3 sm:pr-5" : ""} ${col.right ? "text-right" : ""} ${col.cls ?? ""}`}>
                      <button type="button" onClick={() => handleSort(col.key)} className={`inline-flex min-h-11 min-w-8 items-center gap-1 hover:text-ink ${col.right ? "justify-end" : ""} ${active ? "font-bold text-ink" : ""}`}>
                        {col.label}
                        {active && (sortDir === 1 ? <ArrowUp size={12} aria-hidden /> : <ArrowDown size={12} aria-hidden />)}
                      </button>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {filtered.slice(0, shown).map((p) => (
                <tr key={`${p.season_year}-${p.overall_pick}`} className="border-t border-rule">
                  <td className="py-2.5 pl-3 pr-2 sm:pl-5">
                    <span className="block font-semibold">{p.player_name}</span>
                    <span className="block text-xs text-muted md:hidden">{p.manager_id} {p.season_year}, {p.position}{p.team && p.position !== "DST" ? `, ${p.team}` : ""}</span>
                  </td>
                  <td className="hidden px-2 py-2.5 md:table-cell"><ManagerName id={p.manager_id} /></td>
                  <td className="hidden px-2 py-2.5 tabular-nums md:table-cell"><Link href={`/drafts/${p.season_year}`} className="underline-offset-4 hover:underline">{p.season_year}</Link></td>
                  <td className="hidden px-2 py-2.5 text-right tabular-nums text-muted md:table-cell">{p.round}</td>
                  <td className="px-2 py-2.5 text-right tabular-nums text-muted">{p.overall_pick}</td>
                  <td className="hidden px-2 py-2.5 md:table-cell">{p.position}</td>
                  <td className="hidden px-2 py-2.5 md:table-cell">{p.team ?? "–"}</td>
                  <td className={`py-2.5 pl-2 pr-3 text-right font-bold tabular-nums sm:pr-5 ${TONE_TEXT[toneOf(p.grade4)]}`}>{p.grade4 === null ? "–" : sign(p.grade4)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {filtered.length > shown && (
        <div className="flex justify-center">
          <button type="button" className="btn" onClick={() => setMore((n) => n + 1)}>Mehr zeigen ({filtered.length - shown} weitere)</button>
        </div>
      )}
    </div>
  );
}
