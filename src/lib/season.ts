import { supabase } from "./supabase";
import { CURRENT_SEASON } from "./constants";

// Where the current season stands and what is played next. Used by the home page and the gamecenter.

export type Standing = { manager_id: string; reg_rank: number; wins: number; losses: number; ties: number; points_for: number };
export type Game = { week: number; manager_a: string; score_a: number; manager_b: string; score_b: number; is_playoff: boolean };
/** `title` names a playoff game ("Finale", "Spiel um Platz 3"); null in the regular season */
export type Fixture = { week: number; a: string; b: string; projA: number; projB: number; probA: number; is_playoff: boolean; title: string | null; stake: number };

/** Place after the regular season by manager */
export type Seeds = Map<string, number>;

/** Who moves on: more points, and at equal points the better place in the table (the league's rule) */
export const advances = (g: Pick<Game, "manager_a" | "score_a" | "manager_b" | "score_b">, seeds: Seeds) =>
  g.score_a !== g.score_b ? (g.score_a > g.score_b ? g.manager_a : g.manager_b)
    : (seeds.get(g.manager_a) ?? 99) <= (seeds.get(g.manager_b) ?? 99) ? g.manager_a : g.manager_b;

/**
 * What a playoff pairing is about. Semi-finals: the top `playoffTeams` of the table; the week after, winners meet
 * winners and losers meet losers, in the title bracket and in the bracket for places 5 to 8.
 */
export function playoffTitle(a: string, b: string, week: number, firstPlayoffWeek: number, seeds: Seeds, playoffTeams: number, previous: Game[]): { title: string; stake: number } {
  const titleBracket = [a, b].every((id) => (seeds.get(id) ?? 99) <= playoffTeams);
  if (week <= firstPlayoffWeek) return titleBracket ? { title: "Halbfinale", stake: 1 } : { title: "Trostrunde", stake: 3 };
  const winners = new Set(previous.map((g) => advances(g, seeds)));
  const won = winners.has(a) && winners.has(b);
  if (titleBracket) return won ? { title: "Finale", stake: 1 } : { title: "Spiel um Platz 3", stake: 2 };
  return won ? { title: "Spiel um Platz 5", stake: 3 } : { title: "Spiel um Platz 7", stake: 4 };
}

export async function getSeasonState(year: number = CURRENT_SEASON) {
  const [standingsRes, gamesRes, projRes, seasonRes, finalRes] = await Promise.all([
    supabase.from("season_results").select("manager_id, reg_rank, wins, losses, ties, points_for").eq("season_year", year).order("reg_rank"),
    supabase.from("weekly_matchups").select("week, manager_a, score_a, manager_b, score_b, is_playoff").eq("season_year", year).order("week").order("id"),
    supabase.from("matchup_projections").select("week, manager_a, manager_b, proj_a, proj_b, win_prob_a, is_playoff").eq("season_year", year).order("week"),
    supabase.from("seasons").select("reg_season_weeks, playoff_teams").eq("year", year).maybeSingle(),
    supabase.from("playoff_results").select("manager_id, final_rank").eq("season_year", year).order("final_rank"),
  ]);
  const failed = standingsRes.error ?? gamesRes.error ?? projRes.error ?? seasonRes.error ?? finalRes.error;
  if (failed) throw new Error(failed.message);

  const standings = (standingsRes.data ?? []).map((s) => ({ ...s, points_for: Number(s.points_for) })) as Standing[];
  const games = (gamesRes.data ?? []).map((g) => ({ ...g, score_a: Number(g.score_a), score_b: Number(g.score_b) })) as Game[];
  const regWeeks = seasonRes.data?.reg_season_weeks ?? 14;
  const playoffTeams = seasonRes.data?.playoff_teams ?? 4;
  const week = games.at(-1)?.week ?? 0;
  const seeds: Seeds = new Map(standings.map((s) => [s.manager_id, s.reg_rank]));

  const next: Fixture[] = (projRes.data ?? []).filter((p) => p.week === week + 1).map((p) => ({
    week: p.week, a: p.manager_a, b: p.manager_b, projA: Number(p.proj_a), projB: Number(p.proj_b), probA: Number(p.win_prob_a), is_playoff: p.is_playoff,
    ...(p.is_playoff
      ? playoffTitle(p.manager_a, p.manager_b, p.week, regWeeks + 1, seeds, playoffTeams, games.filter((g) => g.week === p.week - 1))
      : { title: null, stake: 1 }),
  })).sort((x, y) => x.stake - y.stake);

  const lastGames = games.filter((g) => g.week === week).map((g) => ({
    ...g,
    ...(g.is_playoff
      ? playoffTitle(g.manager_a, g.manager_b, g.week, regWeeks + 1, seeds, playoffTeams, games.filter((o) => o.week === g.week - 1))
      : { title: null, stake: 1 }),
  })).sort((x, y) => x.stake - y.stake);

  const finalRanks = (finalRes.data ?? []) as { manager_id: string; final_rank: number }[];
  return {
    year, week, regWeeks, playoffTeams, standings, games, lastGames, next, finalRanks,
    champion: finalRanks.find((f) => f.final_rank === 1)?.manager_id ?? null,
  };
}
export type SeasonState = Awaited<ReturnType<typeof getSeasonState>>;

/** "Woche 9", "Playoffs, Woche 15" */
export const weekLabel = (week: number, regWeeks = 14) => (week > regWeeks ? `Playoffs, Woche ${week}` : `Woche ${week}`);

export type FinalGame = { year: number; winner: string; loser: string; winScore: number; loseScore: number };

/** Every final played so far, oldest first */
export async function getFinals(): Promise<FinalGame[]> {
  const [{ data: ranks }, { data: games }] = await Promise.all([
    supabase.from("playoff_results").select("season_year, manager_id, final_rank").in("final_rank", [1, 2]),
    supabase.from("weekly_matchups").select("season_year, week, manager_a, score_a, manager_b, score_b").eq("is_playoff", true).order("week", { ascending: false }),
  ]);
  const years = [...new Set((ranks ?? []).map((r) => r.season_year as number))].sort();
  return years.flatMap((year) => {
    const champ = ranks!.find((r) => r.season_year === year && r.final_rank === 1)?.manager_id;
    const second = ranks!.find((r) => r.season_year === year && r.final_rank === 2)?.manager_id;
    const g = (games ?? []).find((m) => m.season_year === year && [m.manager_a, m.manager_b].includes(champ) && [m.manager_a, m.manager_b].includes(second));
    if (!champ || !second || !g) return [];
    const [ca, cb] = [Number(g.score_a), Number(g.score_b)];
    return [{ year, winner: champ, loser: second, winScore: g.manager_a === champ ? ca : cb, loseScore: g.manager_a === champ ? cb : ca }];
  });
}
