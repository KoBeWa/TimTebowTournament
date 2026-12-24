"use client";

import { useState } from "react";
import ManagerName from "@/components/ui/ManagerName";
import Tabs from "@/components/ui/Tabs";
import { fmt, PlayerChip, splitNames, valTone, type Faces, type VTxRow } from "./shared";
import { rankMoves } from "./moves";

function MoveList({ rows, best, faces }: { rows: VTxRow[]; best: boolean; faces: Faces }) {
  if (!rows.length) return <p className="py-4 text-muted">Für diese Auswahl gibt es keine Moves.</p>;
  return (
    <ol className="border-t-2 border-ink">
      {rows.map((r, i) => {
        const value = best ? r.scored_value ?? 0 : r.gain_value;
        return (
          <li key={`${r.transaction_id}-${r.team_name}`} className="grid grid-cols-[1.5rem_minmax(0,1fr)_auto] gap-x-3 border-b border-rule py-3">
            <span className="score pt-3 text-xl text-muted">{i + 1}</span>
            <div className="min-w-0">
              <div className="font-bold">
                {splitNames(r.add_players).map((n) => <PlayerChip key={n} name={n} faces={faces} size={36} />)}
              </div>
              <p className="flex flex-wrap items-center gap-x-3 text-sm text-muted">
                <ManagerName id={r.team_name} size={18} className="min-h-11 font-semibold text-ink" />
                <span className="tabular-nums">{r.season_year}, Woche {r.transaction_week}</span>
              </p>
              {r.drop_players && <p className="text-sm text-muted">Dafür ging {r.drop_players}</p>}
            </div>
            <span className={`score pt-3 text-2xl ${valTone(value)}`}>{fmt(value)}</span>
          </li>
        );
      })}
    </ol>
  );
}

export default function MovesTab({ filt, faces }: { filt: VTxRow[]; faces: Faces }) {
  const [side, setSide] = useState<"best" | "worst">("best");
  const { best, worst } = rankMoves(filt);
  return (
    <div>
      <div className="mb-4 lg:hidden">
        <Tabs size="sm" label="Beste oder schlechteste" value={side} onChange={setSide}
          tabs={[{ key: "best", label: "Die besten" }, { key: "worst", label: "Die schlechtesten" }]} />
      </div>
      <div className="grid gap-10 lg:grid-cols-2">
        <section className={side === "best" ? "" : "max-lg:hidden"}>
          <h2 className="section-title mb-4">Beste 10 Waiver-Moves</h2>
          <MoveList rows={best} best faces={faces} />
        </section>
        <section className={side === "worst" ? "" : "max-lg:hidden"}>
          <h2 className="section-title mb-4">Schlechteste 10 Waiver-Moves</h2>
          <MoveList rows={worst} best={false} faces={faces} />
        </section>
      </div>
    </div>
  );
}
