"use client";

import { useState } from "react";
import Link from "next/link";
import Tabs from "@/components/ui/Tabs";
import ManagerName from "@/components/ui/ManagerName";
import Helmet from "@/components/manager/Helmet";
import { MANAGER_COLORS } from "@/lib/constants";
import { sign } from "./shared";

export interface PositionPickRow {
  season_year: number;
  overall_pick: number;
  player_name: string;
  manager_id: string;
  grade4: number;
  team: string | null;
}

export interface PositionOwnerRow {
  id: string;
  avgGrade: number;
  picks: number;
  positive: number;
}

export interface PositionData {
  position: string;
  ownerRankings: PositionOwnerRow[];
  top5: PositionPickRow[];
  worst5: PositionPickRow[];
}

const POS_LABEL: Record<string, string> = {
  QB: "Quarterbacks", RB: "Running Backs", WR: "Wide Receiver",
  TE: "Tight Ends", K: "Kicker", DST: "Defenses",
};

function PickList({ title, rows, tone }: { title: string; rows: PositionPickRow[]; tone: "positive" | "negative" }) {
  return (
    <section>
      <h3 className="mb-2 text-base font-bold">{title}</h3>
      <ol className="border-t-2 border-ink">
        {rows.map((p, i) => (
          <li key={`${p.season_year}-${p.overall_pick}`} className="border-b border-rule">
            <Link href={`/drafts/${p.season_year}`} className="flex min-h-14 items-center gap-3 py-2 hover:bg-surface-2">
              <span className="w-4 shrink-0 text-sm tabular-nums text-muted">{i + 1}</span>
              <Helmet id={p.manager_id} size={24} />
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{p.player_name}</span>
                <span className="block text-sm text-muted">{p.manager_id} {p.season_year}, Pick {p.overall_pick}</span>
              </span>
              <span className={`score shrink-0 text-xl ${tone === "positive" ? "text-ok" : "text-bad"}`}>{sign(p.grade4)}</span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}

export default function PositionStats({ data }: { data: PositionData[] }) {
  const [pos, setPos] = useState("QB");

  const current = data.find((d) => d.position === pos);
  if (!current) return null;
  // the scale always holds the zero line, which sits where the values put it
  const low = Math.min(0, ...current.ownerRankings.map((o) => o.avgGrade));
  const span = Math.max(0, ...current.ownerRankings.map((o) => o.avgGrade)) - low || 1;
  const zero = (-low / span) * 100;

  return (
    <div className="space-y-12">
      <Tabs tabs={data.map((d) => ({ key: d.position, label: d.position }))} value={pos} onChange={setPos} label="Position" />

      <section>
        <h2 className="section-title">Wer draftet die besten {POS_LABEL[pos] ?? pos}?</h2>
        <p className="mt-2 text-muted">Ø Note je Manager. Die Balken gehen von der Null aus nach rechts (besser als erwartet) oder links (schlechter).</p>
        <ol className="mt-4 border-t-2 border-ink">
          {current.ownerRankings.map((o) => (
            <li key={o.id} className="flex min-h-14 items-center gap-2 border-b border-rule">
              <ManagerName id={o.id} className="w-28 shrink-0 font-bold sm:w-32" />
              <span aria-hidden className="relative h-6 flex-1">
                <span className="absolute inset-y-[-0.5rem] w-0.5 -translate-x-1/2 bg-ink" style={{ left: `${zero}%` }} />
                <span className="absolute inset-y-0" style={{
                  background: MANAGER_COLORS[o.id],
                  width: `${(Math.abs(o.avgGrade) / span) * 100}%`,
                  left: `${zero + (Math.min(0, o.avgGrade) / span) * 100}%`,
                }} />
              </span>
              <span className="w-16 shrink-0 text-right sm:w-32">
                <span className={`score block text-lg ${o.avgGrade >= 0 ? "text-ok" : "text-bad"}`}>{sign(o.avgGrade)}</span>
                <span className="block text-xs tabular-nums text-muted">{o.picks} Picks<span className="max-sm:hidden">, {o.positive} positiv</span></span>
              </span>
            </li>
          ))}
        </ol>
      </section>

      <div className="grid grid-cols-1 gap-x-10 gap-y-10 lg:grid-cols-2">
        <PickList title="Die fünf besten Picks" rows={current.top5} tone="positive" />
        <PickList title="Die fünf schlechtesten Picks" rows={current.worst5} tone="negative" />
      </div>
    </div>
  );
}
