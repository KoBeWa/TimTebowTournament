"use client";

import { useMemo } from "react";
import ManagerName from "@/components/ui/ManagerName";
import { fmtInt } from "@/lib/format";
import { type Faces, type FaTxRow, PlayerChip, POS_LIST, POS_LABEL, fmt, valTone } from "./shared";

// The best add is good news; the drop with the highest value is the one that hurt
function Extreme({ label, row, faces, bad }: { label: string; row: FaTxRow | null; faces: Faces; bad?: boolean }) {
  return (
    <div className="min-w-0">
      <p className="text-sm text-muted">{label}</p>
      {row ? (
        <>
          <div className="flex items-center justify-between gap-3">
            <PlayerChip name={row.player_name} faces={faces} size={40} className="font-bold" />
            <span className={`score text-2xl ${bad ? "text-bad" : valTone(row.item_value)}`}>{fmt(row.item_value)}</span>
          </div>
          <p className="flex flex-wrap items-center gap-x-3 text-sm text-muted">
            <ManagerName id={row.team_name} size={18} className="min-h-11 font-semibold text-ink" />
            <span className="tabular-nums">{row.season_year}</span>
          </p>
        </>
      ) : <p className="py-2 text-muted">keiner</p>}
    </div>
  );
}

export default function PositionsTab({ filtFatx, faces }: { filtFatx: FaTxRow[]; faces: Faces }) {
  const posStats = useMemo(() => POS_LIST.map(pos => {
    const rows   = filtFatx.filter(r => pos === "DEF" ? (r.position === "DEF" || r.position === "DST") : r.position === pos);
    const gains  = rows.filter(r => r.item_direction === "gain");
    const losses = rows.filter(r => r.item_direction === "loss");
    return {
      pos, totalAdded: gains.length, totalDropped: losses.length,
      topAdd:    [...gains].sort((a, b) => b.item_value - a.item_value)[0] ?? null,
      worstDrop: [...losses].sort((a, b) => b.item_value - a.item_value)[0] ?? null,
    };
  }), [filtFatx]);
  const max = Math.max(1, ...posStats.flatMap((p) => [p.totalAdded, p.totalDropped]));

  return (
    <section>
      <h2 className="section-title mb-5">Position für Position</h2>
      <ul className="border-t-2 border-ink">
        {posStats.map((p) => (
          <li key={p.pos} className="grid gap-x-10 gap-y-3 border-b border-rule py-5 md:grid-cols-2 lg:grid-cols-[16rem_minmax(0,1fr)_minmax(0,1fr)]">
            <div className="md:col-span-2 lg:col-span-1">
              <h3 className="display-title text-2xl">{POS_LABEL[p.pos]}</h3>
              {([["Geholt", p.totalAdded, "bg-cool"], ["Abgegeben", p.totalDropped, "bg-rule-2"]] as const).map(([label, n, tone]) => (
                <div key={label} className="mt-2 grid grid-cols-[5.5rem_minmax(0,1fr)_3rem] items-center gap-2 text-sm">
                  <span className="text-muted">{label}</span>
                  <span aria-hidden className={`h-3 ${tone}`} style={{ width: `${(n / max) * 100}%` }} />
                  <span className="text-right font-bold tabular-nums">{fmtInt(n)}</span>
                </div>
              ))}
            </div>
            <Extreme label="Bester Add" row={p.topAdd} faces={faces} />
            <Extreme label="Schmerzhaftester Drop" row={p.worstDrop} faces={faces} bad />
          </li>
        ))}
      </ul>
    </section>
  );
}
