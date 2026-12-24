import { supabase } from "./supabase";
import { playoffTitle, type Game } from "./season";

export interface Matchup {
  season_year: number;
  week: number;
  manager_a: string;
  score_a: number;
  manager_b: string;
  score_b: number;
  is_playoff: boolean;
}

export interface ManagerWeekStats {
  pts_vs_team_avg_pct: number;
  pts_vs_league_avg_pct: number;
  pts_share_pct: number;
  pts_rank: number;
  coach_score: number | null;
  coach_rank: number | null;
  luck: number | null;
}

export interface MatchupWithStats extends Matchup {
  statsA: ManagerWeekStats;
  statsB: ManagerWeekStats;
  /** "Finale", "Spiel um Platz 3" …; null in the regular season */
  title: string | null;
  stake: number;
}

/** A game of the coming week, from the projections */
export interface PreviewGame {
  manager_a: string;
  manager_b: string;
  proj_a: number;
  proj_b: number;
  win_prob_a: number;
  title: string | null;
  stake: number;
}

export interface SeasonWeeks {
  season: number;
  /** Latest week with matchups (0 when the season has none) */
  latest: number;
  /** The week after the latest one, when projections exist for it */
  upcoming: number | null;
  regWeeks: number;
}

export interface WeekView {
  weeks: SeasonWeeks;
  week: number;
  matchups: MatchupWithStats[];
  preview: PreviewGame[];
}

/** Where the ball lies for a result: the middle plus the margin, one point a yard */
export const marginSpot = (a: number, b: number) => Math.min(100, Math.max(0, 50 + a - b));

/** What a whole week is called: "Woche 7", "Halbfinale", "Finale" */
export const weekName = (week: number, regWeeks: number) =>
  week <= regWeeks ? `Woche ${week}` : week === regWeeks + 1 ? "Halbfinale" : "Finale";

/** The latest week of a season and whether the next one can be previewed. Throws when a query fails. */
export async function loadSeasonWeeks(season: number): Promise<SeasonWeeks> {
  const [games, seasonRow, proj] = await Promise.all([
    supabase.from("weekly_matchups").select("week").eq("season_year", season).order("week", { ascending: false }).limit(1),
    supabase.from("seasons").select("reg_season_weeks").eq("year", season).maybeSingle(),
    supabase.from("matchup_projections").select("week").eq("season_year", season).order("week", { ascending: false }).limit(1),
  ]);
  const failed = games.error ?? seasonRow.error ?? proj.error;
  if (failed) throw new Error(failed.message);
  const latest = games.data?.[0]?.week ?? 0;
  return {
    season,
    latest,
    upcoming: (proj.data?.[0]?.week ?? 0) > latest ? latest + 1 : null,
    regWeeks: seasonRow.data?.reg_season_weeks ?? 14,
  };
}

/** Names the playoff games of one week. Needs the final table and the games of the week before. Throws when a query fails. */
export async function loadTitles(season: number, week: number, regWeeks: number) {
  if (week <= regWeeks) return () => ({ title: null as string | null, stake: 1 });
  const [table, seasonRow, previous] = await Promise.all([
    supabase.from("season_results").select("manager_id, reg_rank").eq("season_year", season),
    supabase.from("seasons").select("playoff_teams").eq("year", season).maybeSingle(),
    supabase.from("weekly_matchups").select("week, manager_a, score_a, manager_b, score_b, is_playoff").eq("season_year", season).eq("week", week - 1),
  ]);
  const failed = table.error ?? seasonRow.error ?? previous.error;
  if (failed) throw new Error(failed.message);
  const spots = seasonRow.data?.playoff_teams ?? 4;
  const seeds = new Map((table.data ?? []).map((r) => [r.manager_id as string, r.reg_rank as number]));
  const prev = (previous.data ?? []).map((g) => ({ ...g, score_a: Number(g.score_a), score_b: Number(g.score_b) })) as Game[];
  return (a: string, b: string): { title: string | null; stake: number } => playoffTitle(a, b, week, regWeeks + 1, seeds, spots, prev);
}

/** Every matchup of one week with the stats of both managers. Throws when a query fails. */
export async function loadWeek(season: number, week: number, regWeeks = 14): Promise<MatchupWithStats[]> {
  const [
    { data: rawMatchups, error: e1 },
    { data: weekScores, error: e2 },
    { data: seasonResults, error: e3 },
    { data: coachData, error: e4 },
    { data: luckData, error: e5 },
    titleOf,
  ] = await Promise.all([
    supabase.from("weekly_matchups").select("season_year, week, manager_a, score_a, manager_b, score_b, is_playoff")
      .eq("season_year", season).eq("week", week).order("id"),
    supabase.from("v_weekly_scores").select("manager_id, score, week_rank").eq("season_year", season).eq("week", week),
    supabase.from("season_results").select("manager_id, wins, losses, ties, points_for").eq("season_year", season),
    supabase.from("v_coach_rank").select("manager_id, coach_score").eq("season_year", season).order("coach_score", { ascending: false }),
    supabase.from("v_luck").select("manager_id, luck").eq("season_year", season),
    loadTitles(season, week, regWeeks),
  ]);

  const failed = e1 ?? e2 ?? e3 ?? e4 ?? e5;
  if (failed) throw new Error(failed.message);

  // Week-level aggregates
  const scores = (weekScores ?? []).map((r) => Number(r.score));
  const weekTotal = scores.reduce((a, b) => a + b, 0);
  const weekAvg = scores.length > 0 ? weekTotal / scores.length : 0;

  // Maps
  const weekScoreMap = new Map((weekScores ?? []).map((r) => [r.manager_id, r]));
  const seasonAvgMap = new Map(
    (seasonResults ?? []).map((r) => {
      const games = (r.wins ?? 0) + (r.losses ?? 0) + (r.ties ?? 0);
      return [r.manager_id, games > 0 ? Number(r.points_for) / games : 0];
    })
  );
  const coachRankMap = new Map(
    (coachData ?? []).map((r, i) => [r.manager_id, { score: Number(r.coach_score), rank: i + 1 }])
  );
  const luckMap = new Map((luckData ?? []).map((r) => [r.manager_id, Number(r.luck)]));

  function buildStats(managerId: string): ManagerWeekStats {
    const ws = weekScoreMap.get(managerId);
    const score = ws ? Number(ws.score) : 0;
    const teamAvg = seasonAvgMap.get(managerId) ?? 0;
    const coach = coachRankMap.get(managerId) ?? null;
    return {
      pts_vs_team_avg_pct: teamAvg > 0 ? ((score - teamAvg) / teamAvg) * 100 : 0,
      pts_vs_league_avg_pct: weekAvg > 0 ? ((score - weekAvg) / weekAvg) * 100 : 0,
      pts_share_pct: weekTotal > 0 ? (score / weekTotal) * 100 : 0,
      pts_rank: ws ? Number(ws.week_rank) : 0,
      coach_score: coach?.score ?? null,
      coach_rank: coach?.rank ?? null,
      luck: luckMap.has(managerId) ? luckMap.get(managerId)! : null,
    };
  }

  return (rawMatchups ?? [])
    .map((m) => ({
      ...m,
      score_a: Number(m.score_a),
      score_b: Number(m.score_b),
      statsA: buildStats(m.manager_a),
      statsB: buildStats(m.manager_b),
      ...titleOf(m.manager_a, m.manager_b),
    }))
    .sort((x, y) => x.stake - y.stake);
}

async function loadPreview(season: number, week: number, regWeeks: number): Promise<PreviewGame[]> {
  const [proj, titleOf] = await Promise.all([
    supabase.from("matchup_projections").select("manager_a, manager_b, proj_a, proj_b, win_prob_a").eq("season_year", season).eq("week", week),
    loadTitles(season, week, regWeeks),
  ]);
  if (proj.error) throw new Error(proj.error.message);
  return (proj.data ?? [])
    .map((p) => ({
      manager_a: p.manager_a, manager_b: p.manager_b,
      proj_a: Number(p.proj_a), proj_b: Number(p.proj_b), win_prob_a: Number(p.win_prob_a),
      ...titleOf(p.manager_a, p.manager_b),
    }))
    .sort((x, y) => x.stake - y.stake);
}

/** One week as the overview shows it: results, or the preview for the coming week. Throws when a query fails. */
export async function loadWeekView(weeks: SeasonWeeks, wanted: number | null): Promise<WeekView> {
  const last = weeks.upcoming ?? weeks.latest;
  const week = Math.min(Math.max(1, wanted ?? (weeks.latest || last || 1)), Math.max(1, last));
  if (week === weeks.upcoming) return { weeks, week, matchups: [], preview: await loadPreview(weeks.season, week, weeks.regWeeks) };
  return { weeks, week, matchups: await loadWeek(weeks.season, week, weeks.regWeeks), preview: [] };
}
