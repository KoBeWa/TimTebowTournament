"use client";

import { useState } from "react";
import Tabs from "@/components/ui/Tabs";
import type { PcEntry, PcGame, PcLineupRow, PcPlayer, PcTeam, PointsMap } from "@/lib/playoffChallenge";
import MyTeam from "./MyTeam";
import Leaderboard from "./Leaderboard";
import Rules from "./Rules";

export type ChallengeData = {
  season: number;
  serverNow: number;
  games: PcGame[];
  teams: PcTeam[];
  players: PcPlayer[];
  entries: PcEntry[];
  publicRows: PcLineupRow[];
  points: PointsMap;
  pointsFailed: boolean;
};

const TABS = [
  { key: "team", label: "Mein Team" },
  { key: "board", label: "Rangliste", },
  { key: "rules", label: "Regeln" },
] as const;
type TabKey = (typeof TABS)[number]["key"];

export default function ChallengeApp(data: ChallengeData) {
  const [tab, setTab] = useState<TabKey>("team");
  const [ownEntryId, setOwnEntryId] = useState<string | null>(null);
  return (
    <div className="space-y-6">
      <Tabs tabs={TABS.map((t) => ({ key: t.key, label: t.label }))} value={tab} onChange={setTab} label="Bereich" />
      {/* All panels stay mounted so an unsaved lineup survives a tab change */}
      <div hidden={tab !== "team"}><MyTeam data={data} onEntry={setOwnEntryId} /></div>
      <div hidden={tab !== "board"}><Leaderboard data={data} ownEntryId={ownEntryId} /></div>
      <div hidden={tab !== "rules"}><Rules /></div>
    </div>
  );
}
