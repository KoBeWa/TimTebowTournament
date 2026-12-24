"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";
import Helmet from "@/components/manager/Helmet";
import ManagerName from "@/components/ui/ManagerName";
import { METRICS, type Metric, type MetricKey, type RankingRow } from "./metrics";

// Helmets closer than this (percent of the scale) move to a second lane, so none is hidden on a phone
const CLEAR = 8.5;
const LANE = 24;

function Strip({ m, rows, picked, pick }: { m: Metric; rows: RankingRow[]; picked: string | null; pick: (id: string) => void }) {
  const sorted = [...rows].sort((a, b) => a[m.key] - b[m.key]);
  const min = sorted[0][m.key], max = sorted[sorted.length - 1][m.key];
  const lanes: number[] = [];
  const marks = sorted.map((r) => {
    const at = max > min ? ((r[m.key] - min) / (max - min)) * 100 : 50;
    let lane = lanes.findIndex((last) => at - last >= CLEAR);
    if (lane < 0) lane = lanes.length;
    lanes[lane] = at;
    return { id: r.manager_id, at, lane, value: r[m.key] };
  });
  const mine = marks.find((x) => x.id === picked);
  const place = mine ? 1 + rows.filter((r) => r[m.key] > mine.value).length : 0;
  const leaders = sorted.filter((r) => r[m.key] === max).map((r) => r.manager_id);
  const height = lanes.length * LANE + 8;

  return (
    <li className="border-t-2 border-ink pt-2.5">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4">
        <h3 className="text-lg font-bold">{m.label}</h3>
        <p className="text-sm tabular-nums">
          {mine
            ? <><span className="font-bold">{mine.id} {m.format(mine.value)}</span><span className="text-muted">, {m.quality ? "Platz" : "Rang"} {place} von {rows.length}</span></>
            : <span className="text-muted">{m.quality ? "Vorn" : "Am höchsten"}: <span className="font-bold text-ink">{leaders.join(", ")}</span> {m.format(max)}</span>}
        </p>
      </div>
      <p className="mt-0.5 text-sm text-muted">{m.hint}</p>
      <div className="relative mt-2 bg-paper-3" style={{ height }} role="img"
        aria-label={`${m.label}, von hoch nach niedrig: ${[...sorted].reverse().map((r) => `${r.manager_id} ${m.format(r[m.key])}`).join(", ")}`}>
        <span aria-hidden className="yardlines absolute inset-y-0 left-3.5 right-3.5 border-r border-rule" />
        <div aria-hidden className="absolute inset-y-0 left-3.5 right-3.5">
          {marks.map((x) => {
            const on = picked === x.id;
            return (
              <button key={x.id} type="button" tabIndex={-1} onClick={() => pick(x.id)} title={`${x.id} ${m.format(x.value)}`}
                className={`absolute -translate-x-1/2 pointer-coarse:pointer-events-none transition-opacity ${on ? "z-10" : picked ? "opacity-25" : ""}`}
                style={{ left: `${x.at}%`, top: 4 + x.lane * LANE }}>
                <Helmet id={x.id} size={on ? 30 : 24} className={on ? "-my-0.5" : ""} />
              </button>
            );
          })}
        </div>
      </div>
      <div className="mt-1 flex justify-between gap-3 text-xs tabular-nums text-muted">
        <span>{m.ends[0]} {m.format(min)}</span>
        <span>{m.ends[1]} {m.format(max)}</span>
      </div>
    </li>
  );
}

function Table({ rows, picked }: { rows: RankingRow[]; picked: string | null }) {
  const [sortKey, setSortKey] = useState<MetricKey>("avg_pf_season");
  const [desc, setDesc] = useState(true);
  const sorted = [...rows].sort((a, b) => (desc ? b[sortKey] - a[sortKey] : a[sortKey] - b[sortKey]));
  const sort = (key: MetricKey) => {
    if (key === sortKey) setDesc(!desc);
    else { setSortKey(key); setDesc(true); }
  };
  return (
    <div className="cell overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr>
            <th scope="col" className="sticky left-0 z-[1] bg-paper-2 px-3 py-2 text-left text-xs">Manager</th>
            {METRICS.map((c) => (
              <th key={c.key} scope="col" aria-sort={c.key === sortKey ? (desc ? "descending" : "ascending") : undefined} className="px-1 text-right text-xs">
                <button type="button" onClick={() => sort(c.key)}
                  className={`inline-flex min-h-11 items-center gap-1 whitespace-nowrap px-2 hover:text-ink ${c.key === sortKey ? "font-bold text-ink shadow-[inset_0_-3px_0_var(--color-accent)]" : ""}`}>
                  {c.label}
                  {c.key === sortKey && (desc ? <ChevronDown aria-hidden className="h-3.5 w-3.5" /> : <ChevronUp aria-hidden className="h-3.5 w-3.5" />)}
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sorted.map((row, i) => (
            <tr key={row.manager_id} className={`border-t border-rule ${picked === row.manager_id ? "bg-surface-2" : ""}`}>
              <th scope="row" className={`sticky left-0 z-[1] px-3 py-2.5 text-left ${picked === row.manager_id ? "bg-surface-2" : "bg-paper-2"}`}>
                <span className="flex items-center gap-2">
                  <span className="w-3 text-xs font-normal tabular-nums text-muted">{i + 1}</span>
                  <ManagerName id={row.manager_id} className="min-h-9 font-bold text-ink" />
                </span>
              </th>
              {METRICS.map((c) => (
                <td key={c.key} className={`whitespace-nowrap px-3 py-2.5 text-right tabular-nums ${c.key === sortKey ? "font-bold" : ""}`}>{c.format(row[c.key])}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function Scouting({ rows }: { rows: RankingRow[] }) {
  const [picked, setPicked] = useState<string | null>(null);
  const pick = (id: string) => setPicked((p) => (p === id ? null : id));
  const names = rows.map((r) => r.manager_id).sort();

  // How often the chosen manager is first or last where higher really is better
  const judged = METRICS.filter((m) => m.quality);
  const first = picked ? judged.filter((m) => rows.every((r) => r[m.key] <= rows.find((x) => x.manager_id === picked)![m.key])).length : 0;
  const last = picked ? judged.filter((m) => rows.every((r) => r[m.key] >= rows.find((x) => x.manager_id === picked)![m.key])).length : 0;

  return (
    <div className="space-y-14 sm:space-y-20">
      <section>
        <div className="sticky top-14 z-20 -mx-4 border-b border-rule bg-paper px-4 py-2 sm:mx-0 sm:px-0 lg:top-16">
          <div role="group" aria-label="Manager hervorheben" className="grid grid-cols-4 gap-1 lg:grid-cols-8">
            {names.map((id) => (
              <button key={id} type="button" aria-pressed={picked === id} onClick={() => pick(id)}
                className={`flex min-h-11 items-center justify-center gap-1.5 rounded-[var(--radius-card)] border px-1 text-sm font-semibold ${
                  picked === id ? "border-ink bg-ink text-paper" : "border-rule-2 bg-paper-2 hover:border-ink"}`}>
                <Helmet id={id} size={20} />{id}
              </button>
            ))}
          </div>
        </div>
        <p className="mt-3 min-h-6 text-sm text-muted" aria-live="polite">
          {picked
            ? `${picked} liegt in ${first} von ${judged.length} Wertungen vorn und in ${last} ganz hinten. Nochmal antippen hebt die Auswahl auf.`
            : "Ein Tipp auf einen Namen verfolgt ihn durch alle Wertungen. Rechts auf jeder Linie steht der höchste Wert."}
        </p>
        <ul className="mt-4 grid gap-x-10 gap-y-8 lg:grid-cols-2">
          {METRICS.map((m) => <Strip key={m.key} m={m} rows={rows} picked={picked} pick={pick} />)}
        </ul>
      </section>

      <section>
        <h2 className="section-title">Die genauen Werte</h2>
        <p className="mb-4 mt-2 text-muted">Ein Tipp auf eine Spaltenüberschrift sortiert die Tabelle.</p>
        <Table rows={rows} picked={picked} />
      </section>
    </div>
  );
}
