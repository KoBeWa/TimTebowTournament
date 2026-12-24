"use client";

import { useMemo, useState } from "react";
import Tabs from "@/components/ui/Tabs";
import StatTile from "@/components/ui/StatTile";
import ManagerName from "@/components/ui/ManagerName";
import PlayerAvatar from "@/components/PlayerAvatar";
import { facePlayer, type Faces, type VTxRow, type FaTxRow, Players, fmt, valTone } from "./shared";
import { fmtNum, fmtPctPoints } from "@/lib/format";

type TeamPoint = { team: string; posValue: number; hitRate: number; count: number };
type Mode = "value" | "hitrate";

const MODE_TABS: { key: Mode; label: string }[] = [
  { key: "value", label: "Positiver Wert" },
  { key: "hitrate", label: "Trefferquote" },
];

// NFL teams, most picked up first; the bar shows positive value or hit rate
function TeamBars({ data, mode }: { data: TeamPoint[]; mode: Mode }) {
  const [all, setAll] = useState(false);
  const val = (d: TeamPoint) => (mode === "hitrate" ? d.hitRate : d.posValue);
  const max = Math.max(0.1, ...data.map(val));
  const shown = all ? data : data.slice(0, 10);
  const cols = "grid grid-cols-[3rem_minmax(0,1fr)_4.5rem_3rem] items-center gap-x-3";
  return (
    <div>
      <div aria-hidden className={`${cols} border-b-2 border-ink pb-2 text-sm text-muted`}>
        <span>Team</span><span /><span className="text-right">{mode === "hitrate" ? "Quote" : "Wert"}</span><span className="text-right">Adds</span>
      </div>
      <ol>
        {shown.map((d) => (
          <li key={d.team} className={`${cols} border-b border-rule py-2`}>
            <span className="font-bold">{d.team}</span>
            <span aria-hidden className="h-3"><span className="block h-full bg-cool" style={{ width: `${(val(d) / max) * 100}%` }} /></span>
            <span className="text-right font-semibold tabular-nums">{mode === "hitrate" ? fmtPctPoints(d.hitRate, 0) : fmtNum(d.posValue, 0)}</span>
            <span className="text-right tabular-nums text-muted">{d.count}</span>
          </li>
        ))}
      </ol>
      {data.length > 10 && (
        <button type="button" className="btn mt-4 w-full sm:w-auto" onClick={() => setAll(!all)}>
          {all ? "Weniger zeigen" : `Alle ${data.length} Teams zeigen`}
        </button>
      )}
    </div>
  );
}

function TradeSide({ side, faces }: { side: VTxRow | null; faces: Faces }) {
  if (!side) return <p className="text-muted">keine zweite Seite verzeichnet</p>;
  return (
    <div className="min-w-0">
      <div className="flex items-center justify-between gap-3">
        <ManagerName id={side.team_name} size={24} className="min-h-11 text-lg font-bold" />
        <span className={`score text-2xl ${valTone(side.net_value)}`}>{fmt(side.net_value)}</span>
      </div>
      <Players names={side.add_players} faces={faces} sign="+" />
      <Players names={side.drop_players} faces={faces} sign="−" />
    </div>
  );
}

export default function PlayersTeamsTab({ vtx, filt, filtFatx, isFiltered, faces }: {
  vtx: VTxRow[];
  filt: VTxRow[];
  filtFatx: FaTxRow[];
  isFiltered: boolean;
  faces: Faces;
}) {
  const [mode, setMode] = useState<Mode>("value");
  const [limit, setLimit] = useState(5);

  const stats = useMemo(() => {
    const gains = filtFatx.filter(r => r.item_direction === "gain" && r.position !== "DEF" && r.position !== "DST");

    // By player
    const playerMap: Record<string, { count: number; value: number }> = {};
    for (const r of gains) {
      (playerMap[r.player_name] ??= { count: 0, value: 0 }).count++;
      playerMap[r.player_name].value += r.item_value;
    }
    const players = Object.entries(playerMap).map(([name, d]) => ({ name, ...d }));
    const mostTransactedPlayer = [...players].sort((a, b) => b.count - a.count)[0] ?? null;
    const mostValuePlayer      = [...players].sort((a, b) => b.value - a.value)[0] ?? null;

    // By NFL team
    const teamMap: Record<string, { count: number; value: number; posCount: number; posValue: number }> = {};
    for (const r of gains) {
      if (!r.nfl_team || r.nfl_team === "FA") continue;
      const entry = (teamMap[r.nfl_team] ??= { count: 0, value: 0, posCount: 0, posValue: 0 });
      entry.count++;
      entry.value += r.item_value;
      if (r.item_value > 0) { entry.posCount++; entry.posValue += r.item_value; }
    }
    const teams = Object.entries(teamMap).map(([team, d]) => ({
      team, ...d,
      hitRate: d.count > 0 ? (d.posCount / d.count) * 100 : 0,
    }));
    const mostTransactedTeam = [...teams].sort((a, b) => b.count - a.count)[0] ?? null;
    const mostValueTeam      = [...teams].sort((a, b) => b.posValue - a.posValue)[0] ?? null;

    // Chart: sorted by count desc, top 32
    const chartTeams = [...teams].sort((a, b) => b.count - a.count).slice(0, 32);

    return { mostTransactedPlayer, mostValuePlayer, mostTransactedTeam, mostValueTeam, chartTeams };
  }, [filtFatx]);

  // Trade pairs: both sides of a trade, biggest swing first
  const tradePairs = useMemo(() => {
    const filtTrades = filt.filter(r => r.transaction_type === "trade");
    const allTrades  = vtx.filter(r => r.transaction_type === "trade");
    const seen = new Set<string>();
    const pairs: { key: string; side1: VTxRow; side2: VTxRow | null }[] = [];
    for (const row of filtTrades) {
      const key = `${row.season_year}-${row.transaction_at}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const sides = allTrades.filter(r => r.season_year === row.season_year && r.transaction_at === row.transaction_at);
      pairs.push({ key, side1: sides.find(s => s.team_name === row.team_name) ?? row, side2: sides.find(s => s.team_name !== row.team_name) ?? null });
    }
    return pairs.sort((a, b) => {
      const aM = Math.max(Math.abs(a.side1.net_value), Math.abs(a.side2?.net_value ?? 0));
      const bM = Math.max(Math.abs(b.side1.net_value), Math.abs(b.side2?.net_value ?? 0));
      return bM - aM;
    }).slice(0, 15);
  }, [filt, vtx]);

  const { mostTransactedPlayer: tp, mostValuePlayer: vp, mostTransactedTeam: tt, mostValueTeam: vt, chartTeams } = stats;
  const face = (name: string) => <span className="flex items-center gap-2 text-ink"><PlayerAvatar p={facePlayer(name, faces)} size={40} />{name}</span>;

  return (
    <div className="space-y-12">
      <section>
        <h2 className="section-title mb-5">{isFiltered ? "Die größten Trades" : "Top-Trades aller Zeiten"}</h2>
        {tradePairs.length === 0 ? (
          <p className="text-muted">Für diese Auswahl gibt es keine Trades. Wähle oben eine andere Saison oder einen anderen Manager.</p>
        ) : (
          <>
            <ol className="border-t-2 border-ink">
              {tradePairs.slice(0, limit).map(({ key, side1, side2 }) => (
                <li key={key} className="border-b border-rule py-4">
                  <p className="text-sm tabular-nums text-muted">{side1.season_year}, Woche {side1.transaction_week}</p>
                  <div className="mt-1 grid gap-x-12 gap-y-4 md:grid-cols-2">
                    <TradeSide side={side1} faces={faces} />
                    <TradeSide side={side2} faces={faces} />
                  </div>
                </li>
              ))}
            </ol>
            {tradePairs.length > limit && (
              <button type="button" className="btn mt-4 w-full sm:w-auto" onClick={() => setLimit(15)}>
                Mehr zeigen ({tradePairs.length - limit} weitere)
              </button>
            )}
          </>
        )}
      </section>

      <div className="grid grid-cols-2 gap-x-6 gap-y-6 lg:grid-cols-4">
        <StatTile label="Oft geholt" value={tp ? `${tp.count}×` : "–"} hint={tp ? face(tp.name) : undefined} />
        <StatTile label="Wertvollster Spieler" value={vp ? <span className={valTone(vp.value)}>{fmt(vp.value)}</span> : "–"} hint={vp ? face(vp.name) : undefined} />
        <StatTile label="Oft geholtes Team" value={tt?.team ?? "–"} hint={tt ? `${tt.count} mal Spieler geholt` : undefined} />
        <StatTile label="Wertvollstes Team" value={vt?.team ?? "–"}
          hint={vt ? <span className={valTone(vt.posValue)}>{fmt(vt.posValue)}</span> : undefined} />
      </div>

      {chartTeams.length > 0 && (
        <section className="max-w-3xl">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
            <h2 className="section-title">Von welchen NFL-Teams geholt wird</h2>
            <Tabs tabs={MODE_TABS} value={mode} onChange={setMode} size="sm" label="Was die Balken zeigen" />
          </div>
          <TeamBars data={chartTeams} mode={mode} />
        </section>
      )}
    </div>
  );
}
