import type { Game } from "@/lib/season";
import type { RaceLine } from "./RaceChart";

/** Table place of every manager after each week of the regular season: wins (a tie counts half), then points */
export function raceLines(games: Game[], regWeeks: number): { weeks: number[]; lines: RaceLine[] } {
  const reg = games.filter((g) => !g.is_playoff && g.week <= regWeeks);
  const weeks = [...new Set(reg.map((g) => g.week))].sort((a, b) => a - b);
  const table = new Map<string, { w: number; l: number; t: number; pf: number; ranks: number[] }>();
  const row = (id: string) => table.get(id) ?? table.set(id, { w: 0, l: 0, t: 0, pf: 0, ranks: [] }).get(id)!;
  for (const week of weeks) {
    for (const g of reg.filter((m) => m.week === week)) {
      const a = row(g.manager_a), b = row(g.manager_b);
      a.pf += g.score_a; b.pf += g.score_b;
      if (g.score_a === g.score_b) { a.t++; b.t++; } else if (g.score_a > g.score_b) { a.w++; b.l++; } else { b.w++; a.l++; }
    }
    [...table.values()].sort((a, b) => (b.w + b.t / 2) - (a.w + a.t / 2) || b.pf - a.pf).forEach((r, i) => r.ranks.push(i + 1));
  }
  return { weeks, lines: [...table].map(([id, r]) => ({ id, ranks: r.ranks, value: `${r.w}-${r.l}${r.t ? `-${r.t}` : ""}` })) };
}
