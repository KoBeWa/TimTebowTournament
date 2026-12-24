"use client";

import { useState } from "react";
import Tabs from "@/components/ui/Tabs";
import type { GameRow, OddsRow, TrendRow } from "@/lib/playoffs";
import PathToPlayoffs from "./PathToPlayoffs";
import OddsTrend from "./OddsTrend";
import ScheduleMatrix from "./ScheduleMatrix";
import ScenarioView from "./ScenarioView";

type Key = "path" | "scenarios" | "trend" | "schedule";

// `odds` is sorted by playoff odds, best first. Used while the regular season runs; tabs with nothing to show are left out.
export default function PlayoffTabs({ odds, trend, games, season }: {
  odds: OddsRow[]; trend: TrendRow[]; games: GameRow[]; season: number;
}) {
  const hasScenarios = odds.some((o) => o.scenarios && o.scenarios.games > 0);
  const tabs: { key: Key; label: string }[] = [
    { key: "path", label: "Weg in die Playoffs" },
    ...(hasScenarios ? [{ key: "scenarios" as const, label: "Szenarien" }] : []),
    { key: "trend", label: "Verlauf" },
    ...(games.length ? [{ key: "schedule" as const, label: "Restprogramm" }] : []),
  ];
  const [tab, setTab] = useState<Key>("path");
  return (
    <section aria-label="Wege in die Playoffs">
      <div className="mb-8">
        <Tabs tabs={tabs} value={tab} onChange={setTab} label="Ansicht" />
        {!hasScenarios && <p className="mt-3 text-sm text-muted">Die genauen Szenarien kommen in den letzten drei Wochen der Regular Season dazu.</p>}
      </div>
      {tab === "path" && <PathToPlayoffs odds={odds} games={games} />}
      {tab === "scenarios" && <ScenarioView odds={odds} />}
      {tab === "trend" && <OddsTrend trend={trend} season={season} />}
      {tab === "schedule" && <ScheduleMatrix odds={odds} games={games} />}
    </section>
  );
}
