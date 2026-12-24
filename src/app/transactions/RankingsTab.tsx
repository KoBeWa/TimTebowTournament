"use client";

import { useMemo, useState } from "react";
import { MANAGERS, MANAGER_COLORS } from "@/lib/constants";
import StatTile from "@/components/ui/StatTile";
import ManagerName from "@/components/ui/ManagerName";
import Tabs from "@/components/ui/Tabs";
import { type VTxRow, fmt, valTone } from "./shared";

type Kind = "totalAvg" | "waiverAvg" | "tradeAvg";
const KINDS: { key: Kind; label: string; title: string }[] = [
  { key: "totalAvg", label: "Gesamt", title: "Manager-Ranking" },
  { key: "waiverAvg", label: "Waiver", title: "Waiver-Ranking" },
  { key: "tradeAvg", label: "Trades", title: "Trade-Ranking" },
];

// Bars to the right of the zero line are gained value, to the left lost value
function Ranking({ rows }: { rows: { team: string; value: number }[] }) {
  const max = Math.max(0, ...rows.map((r) => r.value));
  const min = Math.min(0, ...rows.map((r) => r.value));
  const span = max - min || 1;
  const zero = (-min / span) * 100;
  return (
    <ol className="border-t-2 border-ink">
      {rows.map((r, i) => (
        <li key={r.team} className="grid grid-cols-[1.25rem_6.5rem_minmax(0,1fr)_auto] items-center gap-x-2 border-b border-rule py-1.5 sm:grid-cols-[2rem_10rem_minmax(0,1fr)_7rem] sm:gap-x-4">
          <span className="score text-xl text-muted">{i + 1}</span>
          <ManagerName id={r.team} size={22} className="min-h-11 font-bold" />
          <span aria-hidden className="relative block h-6">
            <span className="absolute inset-y-0" style={{
              left: `${r.value >= 0 ? zero : zero - (-r.value / span) * 100}%`,
              width: `${(Math.abs(r.value) / span) * 100}%`,
              background: MANAGER_COLORS[r.team],
            }} />
            <span className="absolute -inset-y-2 w-0.5 bg-ink" style={{ left: `${zero}%` }} />
          </span>
          <span className={`score text-right text-xl sm:text-2xl ${valTone(r.value)}`}>{fmt(r.value)}</span>
        </li>
      ))}
    </ol>
  );
}

type SeasonRecord = { team: string; season: number; total: number } | null;

export default function RankingsTab({ vtx, filt, seasonFiltered }: {
  vtx: VTxRow[];
  filt: VTxRow[];
  seasonFiltered: boolean;
}) {
  const [kind, setKind] = useState<Kind>("totalAvg");
  // Team rankings, averaged per season unless a single season is selected
  const teamRankings = useMemo(() => MANAGERS.map(team => {
    const tv = seasonFiltered ? filt.filter(r => r.team_name === team) : vtx.filter(r => r.team_name === team);
    const numSeasons = seasonFiltered ? 1 : (new Set(tv.map(r => r.season_year)).size || 1);
    const waiverVal  = tv.filter(r => r.transaction_type !== "trade" && r.is_meaningful && r.scored_value != null)
      .reduce((s, r) => s + (r.scored_value ?? 0), 0);
    const tradeVal   = tv.filter(r => r.transaction_type === "trade").reduce((s, r) => s + r.net_value, 0);
    return { team, waiverAvg: waiverVal / numSeasons, tradeAvg: tradeVal / numSeasons, totalAvg: (waiverVal + tradeVal) / numSeasons };
  }), [filt, vtx, seasonFiltered]);

  // Best and worst owner seasons
  const seasonRecords = useMemo(() => {
    const base = seasonFiltered ? filt : vtx;
    const wm: Record<string, { team: string; season: number; total: number }> = {};
    for (const r of base.filter(r => r.transaction_type !== "trade" && r.is_meaningful && r.scored_value != null)) {
      const k = `${r.team_name}-${r.season_year}`;
      (wm[k] ??= { team: r.team_name, season: r.season_year, total: 0 }).total += r.scored_value ?? 0;
    }
    const wl = Object.values(wm).sort((a, b) => b.total - a.total);
    const tm: Record<string, { team: string; season: number; total: number }> = {};
    for (const r of base.filter(r => r.transaction_type === "trade")) {
      const k = `${r.team_name}-${r.season_year}`;
      (tm[k] ??= { team: r.team_name, season: r.season_year, total: 0 }).total += r.net_value;
    }
    const tl = Object.values(tm).sort((a, b) => b.total - a.total);
    return {
      bestWaiver: wl[0] ?? null, worstWaiver: wl[wl.length - 1] ?? null,
      bestTrade:  tl[0] ?? null, worstTrade:  tl[tl.length - 1] ?? null,
    };
  }, [filt, vtx, seasonFiltered]);

  const records: { label: string; data: SeasonRecord; tone: "positive" | "negative" }[] = [
    { label: "Top Waiver-Jahr",        data: seasonRecords.bestWaiver,  tone: "positive" },
    { label: "Flop Waiver-Jahr",   data: seasonRecords.worstWaiver, tone: "negative" },
    { label: "Top Trade-Jahr",         data: seasonRecords.bestTrade,   tone: "positive" },
    { label: "Flop Trade-Jahr",    data: seasonRecords.worstTrade,  tone: "negative" },
  ];
  const current = KINDS.find((k) => k.key === kind)!;

  return (
    <div className="space-y-12">
      <section>
        <div className="mb-4 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
          <div>
            <h2 className="section-title">{current.title}</h2>
            <p className="mt-2 text-muted">{seasonFiltered ? "Gewonnener Wert in dieser Saison" : "Gewonnener Wert im Schnitt pro Saison"}</p>
          </div>
          <Tabs size="sm" label="Ranking" value={kind} onChange={setKind} tabs={KINDS} />
        </div>
        <Ranking rows={[...teamRankings].sort((a, b) => b[kind] - a[kind]).map(r => ({ team: r.team, value: r[kind] }))} />
      </section>

      <section>
        <h2 className="section-title mb-5">Saison-Rekorde</h2>
        <div className="grid grid-cols-2 gap-x-6 gap-y-6 lg:grid-cols-4">
          {records.map(({ label, data, tone }) => (
            <StatTile key={label} label={label}
              value={data ? fmt(data.total) : "–"}
              tone={data ? tone : undefined}
              hint={data ? <span className="flex flex-wrap items-center gap-x-3"><ManagerName id={data.team} className="min-h-11 font-semibold text-ink" />{!seasonFiltered && data.season}</span> : undefined} />
          ))}
        </div>
      </section>
    </div>
  );
}
