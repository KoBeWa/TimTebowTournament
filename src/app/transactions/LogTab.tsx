"use client";

import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp } from "lucide-react";
import ManagerName from "@/components/ui/ManagerName";
import { type Faces, type VTxRow, Players, fmt, valTone } from "./shared";

type LogCol = "season" | "week" | "date" | "owner" | "type" | "added" | "dropped" | "value";
const PAGE = 15;

const TYPE: Record<string, string> = { trade: "Trade", "add/drop": "Add/Drop", add: "Add", drop: "Drop" };
const fmtDate = (ts: string) => new Date(ts).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", year: "numeric" });

export default function LogTab({ rows, faces, onReset }: { rows: VTxRow[]; faces: Faces; onReset: () => void }) {
  const [sortCol, setSortCol] = useState<LogCol>("date");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [limit, setLimit] = useState(PAGE);

  function sortBy(col: LogCol, dir: "asc" | "desc") {
    setSortCol(col); setSortDir(dir); setLimit(PAGE);
  }
  function toggleSort(col: LogCol) {
    if (sortCol === col) sortBy(col, sortDir === "asc" ? "desc" : "asc");
    else sortBy(col, col === "value" ? "desc" : "asc");
  }

  const sorted = useMemo(() => [...rows].sort((a, b) => {
    const dir = sortDir === "asc" ? 1 : -1;
    switch (sortCol) {
      case "season":  return dir * (a.season_year - b.season_year);
      case "week":    return dir * (a.transaction_week - b.transaction_week);
      case "date":    return dir * a.transaction_at.localeCompare(b.transaction_at);
      case "owner":   return dir * a.team_name.localeCompare(b.team_name);
      case "type":    return dir * a.transaction_type.localeCompare(b.transaction_type);
      case "added":   return dir * (a.add_players ?? "").localeCompare(b.add_players ?? "");
      case "dropped": return dir * (a.drop_players ?? "").localeCompare(b.drop_players ?? "");
      case "value":   return dir * ((a.scored_value ?? a.net_value ?? 0) - (b.scored_value ?? b.net_value ?? 0));
    }
  }), [rows, sortCol, sortDir]);

  if (rows.length === 0) {
    return (
      <div className="cell flex flex-col items-start gap-3 p-5">
        <p>Für diese Auswahl gibt es keine Transaktionen.</p>
        <button type="button" className="btn" onClick={onReset}>Filter zurücksetzen</button>
      </div>
    );
  }

  const COLS: [LogCol, string][] = [
    ["date", "Datum"], ["season", "Saison"], ["week", "Woche"], ["owner", "Manager"], ["type", "Art"],
    ["added", "Geholt"], ["dropped", "Abgegeben"], ["value", "Wert"],
  ];

  return (
    <section>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <h2 className="section-title">Transaktionsliste</h2>
        <div role="group" aria-label="Sortieren" className="flex flex-wrap gap-x-4">
          {COLS.map(([col, label]) => {
            const active = sortCol === col;
            const Arrow = sortDir === "asc" ? ArrowUp : ArrowDown;
            return (
              <button key={col} type="button" aria-pressed={active} onClick={() => toggleSort(col)}
                aria-label={`Nach ${label} sortieren${active ? (sortDir === "asc" ? ", aufsteigend" : ", absteigend") : ""}`}
                className={`inline-flex min-h-11 items-center gap-1 text-sm ${active ? "font-bold text-ink underline decoration-accent decoration-4 underline-offset-8" : "text-muted hover:text-ink"}`}>
                {label}{active && <Arrow size={14} aria-hidden="true" />}
              </button>
            );
          })}
        </div>
      </div>
      <ol className="border-t-2 border-ink">
        {sorted.slice(0, limit).map((r) => {
          const val = r.scored_value ?? r.net_value;
          return (
            <li key={`${r.transaction_id}-${r.team_name}`} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-1 border-b border-rule py-3 md:grid-cols-[13rem_minmax(0,1fr)_minmax(0,1fr)_7rem] md:items-start">
              <div>
                <ManagerName id={r.team_name} size={20} className="min-h-11 font-bold" />
                <p className="text-sm tabular-nums text-muted">{r.season_year}, Woche {r.transaction_week}</p>
                <p className="text-sm tabular-nums text-muted">{TYPE[r.transaction_type] ?? r.transaction_type}, {fmtDate(r.transaction_at)}</p>
              </div>
              <span className={`score pt-2 text-right text-2xl md:order-last ${valTone(val)}`}>{fmt(val)}</span>
              <div className="col-span-2 min-w-0 md:col-span-1"><Players names={r.add_players} faces={faces} sign="+" /></div>
              <div className="col-span-2 min-w-0 md:col-span-1"><Players names={r.drop_players} faces={faces} sign="−" /></div>
            </li>
          );
        })}
      </ol>
      {sorted.length > limit && (
        <button type="button" className="btn mt-4 w-full sm:w-auto" onClick={() => setLimit(limit + PAGE)}>
          Mehr zeigen ({sorted.length - limit} weitere)
        </button>
      )}
    </section>
  );
}
