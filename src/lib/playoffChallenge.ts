// Playoff-Challenge: types and pure scoring. No I/O here.

export const SLOTS = ["QB", "RB1", "RB2", "WR1", "WR2", "TE", "K", "DEF"] as const;
export type Slot = (typeof SLOTS)[number];
export type Position = "QB" | "RB" | "WR" | "TE" | "K" | "DEF";

export const ROUNDS = [1, 2, 3, 4] as const;
export const ROUND_LABELS: Record<number, string> = { 1: "Wild Card", 2: "Divisional", 3: "Conference", 4: "Super Bowl" };

export const slotPosition = (slot: Slot): Position => slot.replace(/\d/, "") as Position;

export type PcGame = {
  game_id: string; season: number; round: number; kickoff: string;
  home: string; away: string; home_score: number | null; away_score: number | null; final: boolean;
};
export type PcTeam = { season: number; team: string; conf: string; seed: number };
export type PcPlayer = { season: number; player_id: string; name: string; position: Position; team: string };
export type PcEntry = { id: string; name: string };
export type PcLineupRow = { entry_id: string; round: number; slot: string; player_id: string };

export type Lineup = Partial<Record<Slot, string>>;
export type RoundLineups = Record<number, Lineup>;
/** { round: { player_id: points } }. A missing round means the points are not known (yet). */
export type PointsMap = Record<number, Record<string, number>>;

export const isSlot = (s: string): s is Slot => (SLOTS as readonly string[]).includes(s);

/** Group flat rows into { entry_id: { round: { slot: player_id } } } */
export function groupLineups(rows: readonly PcLineupRow[]): Record<string, RoundLineups> {
  const out: Record<string, RoundLineups> = {};
  for (const r of rows) {
    if (!isSlot(r.slot)) continue;
    ((out[r.entry_id] ??= {})[r.round] ??= {})[r.slot] = r.player_id;
  }
  return out;
}

const inLineup = (l: Lineup | undefined, pid: string) => !!l && Object.values(l).includes(pid);

/** Consecutive rounds ending at `round` in which the player stands in the lineup (counts `round` itself as given). */
export function streakAt(rounds: RoundLineups, round: number, pid: string): number {
  let n = 1;
  for (let r = round - 1; r >= 1 && inLineup(rounds[r], pid); r--) n++;
  return n;
}

export const multiplierFor = (streak: number) => 2 ** Math.max(0, streak - 1);

export type ScoredSlot = {
  slot: Slot; playerId: string; streak: number; mult: number;
  /** raw half-PPR points, null when not known */
  base: number | null;
  /** base times multiplier, 0 when unknown */
  total: number;
};
export type ScoredRound = { slots: ScoredSlot[]; total: number };
export type ScoredEntry = { perRound: Record<number, ScoredRound>; total: number };

/** Points of one player in one round: null when the round's points are unknown, 0 when the round is known but he has none (bye). */
export function basePoints(points: PointsMap, round: number, pid: string): number | null {
  const m = points[round];
  if (!m) return null;
  return m[pid] ?? 0;
}

export function scoreEntry(rounds: RoundLineups, points: PointsMap): ScoredEntry {
  const perRound: Record<number, ScoredRound> = {};
  let total = 0;
  for (const r of ROUNDS) {
    const lineup = rounds[r];
    if (!lineup) continue;
    const slots: ScoredSlot[] = [];
    for (const slot of SLOTS) {
      const pid = lineup[slot];
      if (!pid) continue;
      const streak = streakAt(rounds, r, pid);
      const mult = multiplierFor(streak);
      const base = basePoints(points, r, pid);
      slots.push({ slot, playerId: pid, streak, mult, base, total: (base ?? 0) * mult });
    }
    const sum = slots.reduce((a, s) => a + s.total, 0);
    perRound[r] = { slots, total: sum };
    total += sum;
  }
  return { perRound, total };
}

export const gameFor = (games: readonly PcGame[], round: number, team: string) =>
  games.find((g) => g.round === round && (g.home === team || g.away === team));

export const opponentOf = (g: PcGame, team: string) => (g.home === team ? g.away : g.home);

/** Competition ranking: equal points share a place */
export function rankEntries<T extends { total: number }>(items: readonly T[]): (T & { place: number })[] {
  const sorted = [...items].sort((a, b) => b.total - a.total);
  return sorted.map((it, i) => ({ ...it, place: i > 0 && sorted[i - 1].total === it.total ? 0 : i + 1 }))
    .map((it, i, arr) => ({ ...it, place: it.place || arr[i - 1].place }));
}

export const formatPts = (n: number) => n.toLocaleString("de-DE", { minimumFractionDigits: 0, maximumFractionDigits: 2 });

export const formatKickoff = (iso: string) =>
  new Date(iso).toLocaleString("de-DE", { timeZone: "Europe/Berlin", weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }) + " Uhr";
