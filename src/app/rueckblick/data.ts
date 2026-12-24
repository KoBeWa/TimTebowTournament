import { supabase } from "@/lib/supabase";
import { CURRENT_SEASON, MANAGERS } from "@/lib/constants";
import { fetchAll } from "@/lib/players";
import { getFinals, getSeasonState } from "@/lib/season";
import { achievementLabel, isBlunder } from "@/lib/classifications";
import { DST_TEAM } from "../manager/[name]/rows";

// Everything the season review tells about one manager. Built on the server, plain data for the client.

export type Pic = { name: string; headshot: string | null; sleeperId: string | null; team: string | null };
export type WeekGame = { week: number; opponent: string; score: number; other: number; playoff: boolean };
export type Review = {
  id: string;
  titles: number;
  wins: number; losses: number; ties: number;
  regRank: number;
  points: number;
  pointsRank: number;
  finalRank: number | null;
  /** the playoff game still to be played */
  pending: { title: string; opponent: string } | null;
  best: WeekGame; worst: WeekGame;
  bestOfLeague: boolean; worstOfLeague: boolean;
  star: (Pic & { points: number; starts: number; share: number; bestOfLeague: boolean }) | null;
  pick: (Pic & DraftInfo) | null;
  bust: (Pic & DraftInfo) | null;
  waiver: (Pic & { week: number; points: number; net: number; dropped: string | null }) | null;
  luck: { actual: number; expected: number; value: number; rank: number; apWins: number; apLosses: number };
  luckTable: { id: string; value: number }[];
  odds: { week: number; pct: number }[];
  /** index into odds of the week after which the odds moved the most */
  tip: { index: number; game: WeekGame | null } | null;
  victim: Rival | null;
  nemesis: Rival | null;
  badges: { key: string; label: string; description: string; count: number; bad: boolean }[];
};
type DraftInfo = { round: number; overall: number; points: number };
export type Rival = { id: string; wins: number; losses: number; margin: number; allWins: number; allLosses: number };

/** A jump smaller than this is no turning point */
const MIN_JUMP = 0.08;

const check = <T,>(res: { data: T[] | null; error: { message: string } | null }): T[] => {
  if (res.error) throw new Error(res.error.message);
  return res.data ?? [];
};

type Lineup = { manager_id: string; player_name: string; espn_id: string | null; sleeper_id: string | null; points: number; is_starter: boolean };
type Pick = { manager_id: string; round: number; overall_pick: number; player_name: string; position: string; grade4: number | null; actual_pts: number | null; sleeper_id: string | null; espn_id: string | null };
type Fa = { manager_id: string; gain_week: number; add_player: string; add_pos: string; add_pid: string | null; drop_player: string | null; add_pts: number; net_pts: number; transaction_score: number | null };

export async function loadReviews(): Promise<Record<string, Review>> {
  const year = CURRENT_SEASON;
  const [state, finals, luckRes, apRes, oddsRes, achRes, draftRes, h2hRes, lineups, fa] = await Promise.all([
    getSeasonState(year),
    getFinals(),
    supabase.from("v_luck").select("manager_id, actual_wins, expected_wins, luck").eq("season_year", year),
    supabase.from("v_all_play").select("manager_id, ap_wins, ap_losses").eq("season_year", year),
    supabase.from("playoff_odds").select("manager_id, week, playoff_pct").eq("season_year", year).order("week"),
    supabase.from("achievements").select("manager_id, achievement_key, description").eq("season_year", year).order("id"),
    supabase.from("draft_picks").select("manager_id, round, overall_pick, player_name, position, grade4, actual_pts, sleeper_id, espn_id").eq("season_year", year).order("overall_pick"),
    supabase.from("v_head_to_head").select("manager_id, opponent_id, wins, losses"),
    fetchAll<Lineup>((from, to) => supabase.from("weekly_lineups").select("manager_id, player_name, espn_id, sleeper_id, points, is_starter").eq("season_year", year).order("id").range(from, to)),
    fetchAll<Fa>((from, to) => supabase.from("fa_transaction_scores").select("manager_id, gain_week, add_player, add_pos, add_pid, drop_player, add_pts, net_pts, transaction_score").eq("season_year", year).order("transaction_id").order("add_player").range(from, to)),
  ]);
  const luck = check(luckRes).map((l) => ({ id: l.manager_id as string, actual: Number(l.actual_wins), expected: Number(l.expected_wins), value: Number(l.luck) }))
    .sort((a, b) => b.value - a.value);
  const ap = check(apRes);
  const odds = check(oddsRes);
  const ach = check(achRes);
  const draft = check(draftRes) as unknown as Pick[];
  const h2h = check(h2hRes);

  // Season totals of every player in every starting lineup
  const starters = new Map<string, { manager: string; name: string; espn: string | null; points: number; starts: number }>();
  const idsByName = new Map<string, { espn: string | null; sleeper: string | null }>();
  for (const l of lineups) {
    if (l.espn_id || l.sleeper_id) idsByName.set(l.player_name, { espn: l.espn_id, sleeper: l.sleeper_id });
    if (!l.is_starter) continue;
    const key = `${l.manager_id}|${l.espn_id || l.player_name}`;
    const s = starters.get(key) ?? { manager: l.manager_id, name: l.player_name, espn: l.espn_id, points: 0, starts: 0 };
    s.points += Number(l.points ?? 0);
    s.starts += 1;
    starters.set(key, s);
  }
  const allStars = [...starters.values()].sort((a, b) => b.points - a.points);

  const chosen = MANAGERS.map((id) => {
    const mine = draft.filter((d) => d.manager_id === id && d.grade4 != null).sort((a, b) => Number(b.grade4) - Number(a.grade4));
    const moves = fa.filter((f) => f.manager_id === id && f.add_player && f.transaction_score != null)
      .sort((a, b) => Number(b.transaction_score) - Number(a.transaction_score));
    return { id, star: allStars.find((s) => s.manager === id), pick: mine[0], bust: mine.length > 1 ? mine.at(-1) : undefined, move: moves[0] };
  });

  // Headshots of just the players the story shows
  const espnIds = chosen.flatMap((c) => [c.star?.espn, c.pick?.espn_id, c.bust?.espn_id, c.move && idsByName.get(c.move.add_player)?.espn]).filter((v): v is string => !!v);
  const gsisIds = chosen.map((c) => c.move?.add_pid).filter((v): v is string => !!v);
  const [byEspn, byKey] = await Promise.all([
    supabase.from("mv_player_summary").select("espn_id, headshot").in("espn_id", [...new Set(espnIds)]),
    supabase.from("mv_player_summary").select("player_key, headshot").in("player_key", [...new Set(gsisIds)]),
  ]);
  const headshots = new Map<string, string>();
  for (const r of byEspn.data ?? []) if (r.headshot) headshots.set(r.espn_id, r.headshot);
  for (const r of byKey.data ?? []) if (r.headshot) headshots.set(r.player_key, r.headshot);

  const pic = (name: string, espn?: string | null, sleeper?: string | null, gsis?: string | null): Pic => ({
    name,
    headshot: (espn && headshots.get(espn)) || (gsis && headshots.get(gsis)) || null,
    sleeperId: sleeper || idsByName.get(name)?.sleeper || null,
    team: DST_TEAM[name] ?? null,
  });
  const draftPic = (d: Pick | undefined) => d
    ? { ...pic(d.player_name, d.espn_id, d.sleeper_id), round: d.round, overall: d.overall_pick, points: Number(d.actual_pts ?? 0) }
    : null;

  const games = state.games;
  const gamesOf = (id: string): WeekGame[] => games.filter((g) => g.manager_a === id || g.manager_b === id).map((g) => {
    const home = g.manager_a === id;
    return { week: g.week, opponent: home ? g.manager_b : g.manager_a, score: home ? g.score_a : g.score_b, other: home ? g.score_b : g.score_a, playoff: g.is_playoff };
  });
  const scores = games.flatMap((g) => [g.score_a, g.score_b]);
  const high = Math.max(...scores), low = Math.min(...scores);
  const byPoints = [...state.standings].sort((a, b) => b.points_for - a.points_for);

  const reviews: Record<string, Review> = {};
  for (const c of chosen) {
    const id = c.id;
    const table = state.standings.find((s) => s.manager_id === id);
    const mine = gamesOf(id);
    if (!table || mine.length === 0) continue;
    const ranked = [...mine].sort((a, b) => b.score - a.score);

    const series = odds.filter((o) => o.manager_id === id && o.playoff_pct != null).map((o) => ({ week: o.week as number, pct: Number(o.playoff_pct) }));
    let index = -1;
    for (let i = 1; i < series.length; i++) {
      const jump = Math.abs(series[i].pct - series[i - 1].pct);
      if (jump >= MIN_JUMP && (index < 0 || jump > Math.abs(series[index].pct - series[index - 1].pct))) index = i;
    }

    const rivals = new Map<string, Rival>();
    for (const g of mine) {
      const all = h2h.find((h) => h.manager_id === id && h.opponent_id === g.opponent);
      const r = rivals.get(g.opponent) ?? { id: g.opponent, wins: 0, losses: 0, margin: 0, allWins: Number(all?.wins ?? 0), allLosses: Number(all?.losses ?? 0) };
      r.wins += g.score > g.other ? 1 : 0;
      r.losses += g.score < g.other ? 1 : 0;
      r.margin += g.score - g.other;
      rivals.set(g.opponent, r);
    }
    const list = [...rivals.values()];
    const victim = [...list].sort((a, b) => b.wins - a.wins || b.margin - a.margin).find((r) => r.wins > 0) ?? null;
    const nemesis = [...list].sort((a, b) => b.losses - a.losses || a.margin - b.margin).find((r) => r.losses > r.wins && r.id !== victim?.id) ?? null;

    const badges = new Map<string, Review["badges"][number]>();
    for (const a of ach.filter((a) => a.manager_id === id)) {
      const b = badges.get(a.achievement_key) ?? { key: a.achievement_key, label: achievementLabel(a.achievement_key), description: a.description ?? "", count: 0, bad: isBlunder(a.achievement_key) };
      b.count += 1;
      badges.set(a.achievement_key, b);
    }

    const l = luck.find((x) => x.id === id);
    const playoff = state.finalRanks.find((f) => f.manager_id === id);
    const next = state.next.find((f) => f.is_playoff && (f.a === id || f.b === id));
    const starterTotal = allStars.filter((s) => s.manager === id).reduce((sum, s) => sum + s.points, 0);

    reviews[id] = {
      id,
      titles: finals.filter((f) => f.winner === id).length,
      wins: table.wins, losses: table.losses, ties: table.ties,
      regRank: table.reg_rank,
      points: table.points_for,
      pointsRank: byPoints.findIndex((s) => s.manager_id === id) + 1,
      finalRank: playoff?.final_rank ?? null,
      pending: !playoff && next?.title ? { title: next.title, opponent: next.a === id ? next.b : next.a } : null,
      best: ranked[0], worst: ranked.at(-1)!,
      bestOfLeague: ranked[0].score === high, worstOfLeague: ranked.at(-1)!.score === low,
      star: c.star ? {
        ...pic(c.star.name, c.star.espn), points: c.star.points, starts: c.star.starts,
        share: c.star.points / starterTotal, bestOfLeague: c.star === allStars[0],
      } : null,
      pick: draftPic(c.pick),
      bust: draftPic(c.bust),
      waiver: c.move ? {
        ...pic(c.move.add_player, idsByName.get(c.move.add_player)?.espn, null, c.move.add_pid),
        week: c.move.gain_week, points: Number(c.move.add_pts), net: Number(c.move.net_pts), dropped: c.move.drop_player,
      } : null,
      luck: {
        actual: l?.actual ?? table.wins, expected: l?.expected ?? table.wins, value: l?.value ?? 0,
        rank: l ? luck.indexOf(l) + 1 : 0,
        apWins: Number(ap.find((a) => a.manager_id === id)?.ap_wins ?? 0),
        apLosses: Number(ap.find((a) => a.manager_id === id)?.ap_losses ?? 0),
      },
      luckTable: luck.map((x) => ({ id: x.id, value: x.value })),
      odds: series,
      tip: index > 0 ? { index, game: mine.find((g) => g.week === series[index].week) ?? null } : null,
      victim, nemesis,
      badges: [...badges.values()].sort((a, b) => Number(a.bad) - Number(b.bad) || b.count - a.count),
    };
  }
  return reviews;
}
