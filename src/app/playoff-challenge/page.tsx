import type { Metadata } from "next";
import { supabase } from "@/lib/supabase";
import PageHeader from "@/components/ui/PageHeader";
import { CURRENT_SEASON } from "@/lib/constants";
import type { PcEntry, PcGame, PcLineupRow, PcPlayer, PcTeam, PointsMap } from "@/lib/playoffChallenge";
import ChallengeApp from "./ChallengeApp";

export const metadata: Metadata = { title: "Playoff-Challenge" };
export const revalidate = 60;

async function all<T>(table: string, columns: string, season: number, order: string): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from(table).select(columns).eq("season", season)
      .order(order).range(from, from + 999);
    if (error) throw new Error(error.message);
    rows.push(...((data ?? []) as T[]));
    if (!data || data.length < 1000) break;
  }
  return rows;
}

// Request time (kept out of the component body: it differs on every request on purpose)
const requestTime = () => Date.now();

const STATS_QUERY = "season_type=post&position[]=QB&position[]=RB&position[]=WR&position[]=TE&position[]=K&position[]=DEF";

async function loadPoints(season: number, games: PcGame[], now: number) {
  const points: PointsMap = {};
  let failed = false;
  const rounds = [1, 2, 3, 4].filter((r) => {
    const ks = games.filter((g) => g.round === r).map((g) => Date.parse(g.kickoff));
    return ks.length > 0 && Math.min(...ks) <= now;
  });
  await Promise.all(rounds.map(async (r) => {
    try {
      const res = await fetch(`https://api.sleeper.com/stats/nfl/${season}/${r}?season=${season}&${STATS_QUERY}`, { next: { revalidate: 60 } });
      if (!res.ok) throw new Error(String(res.status));
      const json = (await res.json()) as { player_id: string; stats?: { pts_half_ppr?: number } }[];
      if (!Array.isArray(json)) throw new Error("format");
      const m: Record<string, number> = {};
      for (const row of json) {
        const p = row.stats?.pts_half_ppr;
        if (typeof p === "number") m[String(row.player_id)] = p;
      }
      points[r] = m;
    } catch {
      failed = true;
    }
  }));
  return { points, failed };
}

/** The current season, or an older one that has games; anything else shows the current one */
async function pickSeason(raw: string | undefined) {
  if (!raw || !/^\d{4}$/.test(raw) || Number(raw) === CURRENT_SEASON) return CURRENT_SEASON;
  const { count, error } = await supabase.from("pc_games").select("game_id", { count: "exact", head: true }).eq("season", Number(raw));
  if (error) throw new Error(error.message);
  return count ? Number(raw) : CURRENT_SEASON;
}

export default async function PlayoffChallengePage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams;
  const raw = Array.isArray(sp.season) ? sp.season[0] : sp.season;
  const season = await pickSeason(raw);
  const now = requestTime();

  const [games, teams, players, entries, pub] = await Promise.all([
    all<PcGame>("pc_games", "game_id, season, round, kickoff, home, away, home_score, away_score, final", season, "kickoff"),
    all<PcTeam>("pc_teams", "season, team, conf, seed", season, "team"),
    all<PcPlayer>("pc_players", "season, player_id, name, position, team", season, "player_id"),
    all<PcEntry>("pc_entries", "id, name", season, "created_at"),
    supabase.rpc("pc_public_lineups", { p_season: season }),
  ]);
  if (pub.error) throw new Error(pub.error.message);
  const publicRows = (pub.data ?? []) as PcLineupRow[];
  const { points, failed } = await loadPoints(season, games, now);

  return (
    <div className="space-y-6">
      <PageHeader title="Playoff-Challenge"
        description={season === CURRENT_SEASON ? "Acht Spieler pro Runde, live gewertet während der Spiele." : `Du siehst die Playoffs der Saison ${season}.`} />
      <ChallengeApp season={season} serverNow={now} games={games} teams={teams} players={players}
        entries={entries} publicRows={publicRows} points={points} pointsFailed={failed} />
    </div>
  );
}
