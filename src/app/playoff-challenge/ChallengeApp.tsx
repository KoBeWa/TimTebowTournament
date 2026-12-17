"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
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

const LIVE_WINDOW = 5 * 60 * 60 * 1000;
const REFRESH_MS = 60 * 1000;

/** While a game is running, reload the server data (points, revealed lineups) every minute.
 *  router.refresh keeps client state, so an unsaved lineup stays as it is. */
function useLiveRefresh(games: PcGame[]) {
  const router = useRouter();
  useEffect(() => {
    const tick = () => {
      const now = Date.now();
      const live = games.some((g) => !g.final && Date.parse(g.kickoff) <= now && now - Date.parse(g.kickoff) < LIVE_WINDOW);
      if (live && document.visibilityState === "visible") router.refresh();
    };
    const t = setInterval(tick, REFRESH_MS);
    return () => clearInterval(t);
  }, [games, router]);
}

export default function ChallengeApp(data: ChallengeData) {
  const [tab, setTab] = useState<TabKey>("team");
  const [ownEntryId, setOwnEntryId] = useState<string | null>(null);
  useLiveRefresh(data.games);
  return (
    <div className="space-y-6">
      <Tabs tabs={TABS.map((t) => ({ key: t.key, label: t.label }))} value={tab} onChange={setTab} label="Bereich" />
      {/* All panels stay mounted so an unsaved lineup survives a tab change */}
      <div hidden={tab !== "team"}><MyTeam data={data} onEntry={setOwnEntryId} /></div>
      <div hidden={tab !== "board"}><Leaderboard data={data} ownEntryId={ownEntryId} onJoin={() => setTab("team")} /></div>
      <div hidden={tab !== "rules"}><Rules /></div>
    </div>
  );
}
