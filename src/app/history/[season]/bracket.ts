import { playoffTitle, type Game, type SeasonState } from "@/lib/season";

// The two playoff brackets of a season, built from the games played and what is scheduled next

export type Side = { id: string | null; label: string; score: number | null; seed: number | null };
export type Match = {
  title: string;
  sides: [Side, Side];
  week: number;
  /** decided games only; a tie has neither */
  winner: string | null;
  loser: string | null;
  played: boolean;
  /** win chance of the first side, for a game still to come */
  probA: number | null;
};
export type Bracket = { semis: Match[]; last: Match; other: Match };

export function brackets(state: SeasonState): { title: Bracket; consolation: Bracket } | null {
  const { games, next, standings, regWeeks, playoffTeams } = state;
  if (standings.length < 8) return null;
  const seed = new Map(standings.map((s) => [s.manager_id, s.reg_rank]));
  const top = new Set(standings.filter((s) => s.reg_rank <= playoffTeams).map((s) => s.manager_id));
  const semiWeek = regWeeks + 1, lastWeek = regWeeks + 2;

  const side = (id: string | null, score: number | null, label = ""): Side =>
    ({ id, score, label, seed: id ? seed.get(id) ?? null : null });
  const played = (g: Game, title: string): Match => {
    const a = side(g.manager_a, g.score_a), b = side(g.manager_b, g.score_b);
    // the better seed on top
    const sides: [Side, Side] = (a.seed ?? 9) <= (b.seed ?? 9) ? [a, b] : [b, a];
    const winner = g.score_a === g.score_b ? null : g.score_a > g.score_b ? g.manager_a : g.manager_b;
    return { title, sides, week: g.week, winner, loser: winner ? (winner === g.manager_a ? g.manager_b : g.manager_a) : null, played: true, probA: null };
  };
  const open = (title: string, week: number, a: Side, b: Side, probA: number | null = null): Match =>
    ({ title, sides: [a, b], week, winner: null, loser: null, played: false, probA });

  const all = games.filter((g) => g.week >= semiWeek).map((g) => ({
    g, ...playoffTitle(g.manager_a, g.manager_b, g.week, semiWeek, top, games.filter((o) => o.week === g.week - 1)),
  }));
  const scheduled = (title: string) => next.find((f) => f.title === title);
  const fromFixture = (title: string): Match | null => {
    const f = scheduled(title);
    return f ? open(title, f.week, side(f.a, null), side(f.b, null), f.probA) : null;
  };

  const build = (inTitle: boolean, semiName: string, lastName: string, otherName: string): Bracket => {
    let semis = all.filter((x) => x.g.week === semiWeek && x.title === semiName).map((x) => played(x.g, semiName));
    if (semis.length === 0) {
      semis = next.filter((f) => f.week === semiWeek && f.title === semiName)
        .map((f) => open(semiName, semiWeek, side(f.a, null), side(f.b, null), f.probA));
    }
    if (semis.length === 0) {
      // Regular season still running: the pairings if it ended today
      const rank = (r: number) => standings.find((s) => s.reg_rank === r)?.manager_id ?? null;
      const pairs = inTitle ? [[1, 4], [2, 3]] : [[5, 8], [6, 7]];
      semis = pairs.map(([x, y]) => open(semiName, semiWeek, side(rank(x), null), side(rank(y), null)));
    }
    semis.sort((x, y) => (x.sides[0].seed ?? 9) - (y.sides[0].seed ?? 9));

    const later = (name: string, placeholder: (m: Match, i: number) => string): Match => {
      const g = all.find((x) => x.g.week === lastWeek && x.title === name);
      if (g) return played(g.g, name);
      return fromFixture(name)
        ?? open(name, lastWeek, side(null, null, placeholder(semis[0], 1)), side(null, null, placeholder(semis[1], 2)));
    };
    const what = inTitle ? "Halbfinale" : "Trostrunde";
    // The title bracket's last game takes the winners, the Sacko game takes the losers
    const winners = later(inTitle ? lastName : otherName, (_, i) => `Sieger ${what} ${i}`);
    const losers = later(inTitle ? otherName : lastName, (_, i) => `Verlierer ${what} ${i}`);
    return inTitle ? { semis, last: winners, other: losers } : { semis, last: losers, other: winners };
  };

  return {
    title: build(true, "Halbfinale", "Finale", "Spiel um Platz 3"),
    consolation: build(false, "Trostrunde", "Spiel um Platz 7", "Spiel um Platz 5"),
  };
}
