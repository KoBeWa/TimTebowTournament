"use client";

import { Suspense, useState, useMemo, useEffect, useCallback } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { SEASONS, MANAGERS } from "@/lib/constants";
import PageHeader from "@/components/ui/PageHeader";
import Tabs from "@/components/ui/Tabs";
import { type VTxRow, type FaTxRow, type Faces, pct } from "./shared";
import { rankMoves } from "./moves";
import MoveDuel from "./MoveDuel";
import OverviewTab from "./OverviewTab";
import RankingsTab from "./RankingsTab";
import MovesTab from "./MovesTab";
import PositionsTab from "./PositionsTab";
import PlayersTeamsTab from "./PlayersTeamsTab";
import LogTab from "./LogTab";

type TabKey = "overview" | "rankings" | "moves" | "positions" | "players" | "log";

/** Reads ?season=&tab=log, the way in from a season page, without making the page dynamic */
function UrlStart({ onStart }: { onStart: (season: number) => void }) {
  const params = useSearchParams();
  const season = params.get("tab") === "log" ? Number(params.get("season")) : 0;
  useEffect(() => { if (SEASONS.includes(season)) onStart(season); }, [season, onStart]);
  return null;
}

export default function TransactionDashboard({ vtx, fatx, faces }: { vtx: VTxRow[]; fatx: FaTxRow[]; faces: Faces }) {
  const [season, setSeason] = useState<number | "all">("all");
  const [owner, setOwner]   = useState<string>("all");
  const [tab, setTab]       = useState<TabKey>("overview");

  const startList = useCallback((s: number) => {
    setSeason(s);
    setTab("log");
    requestAnimationFrame(() => document.getElementById("transaktions-bereiche")?.scrollIntoView());
  }, []);

  function resetFilters() { setSeason("all"); setOwner("all"); }

  const ownerFiltered  = owner !== "all";
  const seasonFiltered = season !== "all";
  const isFiltered     = ownerFiltered || seasonFiltered;

  // Rankings only make sense across managers
  const tabs: { key: TabKey; label: string }[] = [
    { key: "overview", label: "Übersicht" },
    ...(ownerFiltered ? [] : [{ key: "rankings" as const, label: "Rankings" }]),
    { key: "moves", label: "Beste und schlechteste" },
    { key: "positions", label: "Positionen" },
    { key: "players", label: "Spieler und Teams" },
    { key: "log", label: "Liste" },
  ];
  // Fall back to the overview when the selected tab is not available for the current filter
  const activeTab: TabKey = tabs.some(t => t.key === tab) ? tab : "overview";

  // Filtered datasets
  const filt = useMemo(() => vtx.filter(r =>
    (season === "all" || r.season_year === season) &&
    (owner === "all" || r.team_name === owner)
  ), [vtx, season, owner]);

  const filtFatx = useMemo(() => fatx.filter(r =>
    (season === "all" || r.season_year === season) &&
    (owner === "all" || r.team_name === owner)
  ), [fatx, season, owner]);

  const lead = useMemo(() => rankMoves(filt, 1), [filt]);

  // Header counts
  const waiverRows   = filt.filter(r => r.transaction_type !== "trade");
  const tradeRows    = filt.filter(r => r.transaction_type === "trade");
  const uniqueTrades = ownerFiltered ? tradeRows.length : Math.round(tradeRows.length / 2);
  const totalTx      = waiverRows.length + uniqueTrades;

  // Owner-specific positive % stats
  const ownerStats = useMemo(() => {
    if (!ownerFiltered) return null;
    const waiverMoves = filt.filter(r => r.transaction_type !== "trade" && r.add_players != null);
    const posWaiver   = waiverMoves.filter(r => r.gain_value > 0).length;
    const tradeSides  = filt.filter(r => r.transaction_type === "trade");
    const posTrades   = tradeSides.filter(r => r.net_value > 0).length;
    return {
      waiverPct: pct(posWaiver, waiverMoves.length),
      tradePct:  pct(posTrades, tradeSides.length),
      waiverN:   waiverMoves.length,
      tradeN:    tradeSides.length,
    };
  }, [filt, ownerFiltered]);

  // Chart data
  const chartData = useMemo(() => {
    const base = ownerFiltered ? vtx.filter(r => r.team_name === owner) : vtx;
    const count = (rows: VTxRow[]) => {
      const waiver = rows.filter(r => r.transaction_type !== "trade").length;
      const sides  = rows.filter(r => r.transaction_type === "trade").length;
      const trades = ownerFiltered ? sides : Math.round(sides / 2);
      return { transactions: waiver + trades, trades };
    };
    if (seasonFiltered) {
      const rows = base.filter(r => r.season_year === season);
      const maxWeek = Math.max(...rows.map(r => r.transaction_week), 0);
      return Array.from({ length: maxWeek }, (_, i) => ({
        label: String(i + 1), name: `Woche ${i + 1}`, ...count(rows.filter(r => r.transaction_week === i + 1)),
      }));
    }
    return SEASONS.map(yr => ({
      label: String(yr).slice(2), name: String(yr), season: yr, ...count(base.filter(r => r.season_year === yr)),
    }));
  }, [vtx, owner, season, ownerFiltered, seasonFiltered]);

  return (
    <div className="space-y-10 sm:space-y-14">
      <div>
        <PageHeader title="Transactions" description="Jeder Waiver-Move und jeder Trade seit 2015, gemessen daran, was er gebracht hat.">
          <label className="flex flex-col gap-1 text-sm text-muted">
            Saison
            <select value={season} onChange={e => setSeason(e.target.value === "all" ? "all" : Number(e.target.value))}>
              <option value="all">Alle Saisons</option>
              {SEASONS.slice().reverse().map(s => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
          <label className="flex flex-col gap-1 text-sm text-muted">
            Manager
            <select value={owner} onChange={e => setOwner(e.target.value)}>
              <option value="all">Alle Manager</option>
              {MANAGERS.map(m => <option key={m} value={m}>{m}</option>)}
            </select>
          </label>
          {isFiltered && <button type="button" className="btn self-end" onClick={resetFilters}>Filter zurücksetzen</button>}
        </PageHeader>
        {seasonFiltered && (
          <Link href={`/transactions/${season}`} className="more -mt-4 mb-3">Saison {season} Woche für Woche</Link>
        )}
      </div>

      <Suspense fallback={null}><UrlStart onStart={startList} /></Suspense>
      <div id="transaktions-bereiche" className="scroll-mt-20">
        <Tabs tabs={tabs} value={activeTab} onChange={setTab} label="Transaktions-Bereiche" />
        <div className="mt-8">
          {activeTab === "overview" && (
            <div className="space-y-10 sm:space-y-14">
            <MoveDuel best={lead.best[0]} worst={lead.worst[0]} faces={faces} />
            <OverviewTab
              waiverCount={waiverRows.length}
              tradeCount={uniqueTrades}
              totalCount={totalTx}
              ownerStats={ownerStats}
              chartData={chartData}
              chartTitle={seasonFiltered ? `Wann ${season} gehandelt wurde` : "Wie viel pro Saison gehandelt wurde"}
              onSeason={setSeason}
            />
            </div>
          )}
          {activeTab === "rankings" && <RankingsTab vtx={vtx} filt={filt} seasonFiltered={seasonFiltered} />}
          {activeTab === "moves" && <MovesTab filt={filt} faces={faces} />}
          {activeTab === "positions" && <PositionsTab filtFatx={filtFatx} faces={faces} />}
          {activeTab === "players" && <PlayersTeamsTab vtx={vtx} filt={filt} filtFatx={filtFatx} isFiltered={isFiltered} faces={faces} />}
          {activeTab === "log" && <LogTab key={`${season}-${owner}`} rows={filt} faces={faces} onReset={resetFilters} />}
        </div>
      </div>
    </div>
  );
}
