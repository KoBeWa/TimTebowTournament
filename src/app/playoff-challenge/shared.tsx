import { ROUNDS, type PcGame, type Slot } from "@/lib/playoffChallenge";

export const SLOT_LABELS: Record<Slot, string> = { QB: "QB", RB1: "RB 1", RB2: "RB 2", WR1: "WR 1", WR2: "WR 2", TE: "TE", K: "K", DEF: "DEF" };
export const ROUND_SHORT: Record<number, string> = { 1: "WC", 2: "DIV", 3: "CONF", 4: "SB" };

// The multiplier a player carries; filled from ×4 on. Not orange: orange marks the selection.
export function MultChip({ mult }: { mult: number }) {
  if (mult <= 1) return null;
  return (
    <span className={`score shrink-0 rounded-[var(--radius-pill)] px-1.5 py-0.5 text-sm ${mult >= 4 ? "bg-ink text-paper" : "border border-rule-2 text-ink"}`}>
      <span className="sr-only">Multiplikator </span>×{mult}
    </span>
  );
}

const WEEKDAY = new Intl.DateTimeFormat("de-DE", { timeZone: "Europe/Berlin", weekday: "short" });
const CLOCK = new Intl.DateTimeFormat("de-DE", { timeZone: "Europe/Berlin", hour: "2-digit", minute: "2-digit" });
const DAY = new Intl.DateTimeFormat("de-DE", { timeZone: "Europe/Berlin", day: "2-digit", month: "2-digit" });

/** "So 22:30" */
export const shortKickoff = (iso: string) => `${WEEKDAY.format(new Date(iso)).replace(".", "")} ${CLOCK.format(new Date(iso))}`;
/** "So 22:30": the weekday in the sans face, only the clock measured */
export function Kickoff({ iso }: { iso: string }) {
  return <>{WEEKDAY.format(new Date(iso)).replace(".", "")} <span className="measured">{CLOCK.format(new Date(iso))}</span></>;
}
/** "25.01. 22:30" */
export const dateKickoff = (iso: string) => `${DAY.format(new Date(iso))} ${CLOCK.format(new Date(iso))}`;

/** "2 Std. 14 Min." */
export function countdown(ms: number): string {
  const mins = Math.max(1, Math.ceil(ms / 60000));
  const d = Math.floor(mins / 1440), h = Math.floor((mins % 1440) / 60), m = mins % 60;
  if (d > 0) return `${d} ${d === 1 ? "Tag" : "Tage"} ${h} Std.`;
  if (h > 0) return `${h} Std. ${m} Min.`;
  return `${m} Min.`;
}

export function nextKickoff(games: readonly PcGame[], round: number, now: number): number | null {
  const ks = games.filter((g) => g.round === round).map((g) => Date.parse(g.kickoff)).filter((k) => k > now);
  return ks.length ? Math.min(...ks) : null;
}

const ENGLISH = /\b(the|error|violates|constraint|function|permission|relation|column|invalid|failed|null|syntax|policy|jwt|row|fetch|network|timeout|duplicate|key|exception|denied|not found|unauthorized)\b|_|pgrst/i;
export const GENERIC_ERROR = "Das hat nicht geklappt. Bitte versuche es noch einmal.";
/** The RPC messages are German already; anything that looks English or like Postgres becomes a plain sentence. */
export const friendlyError = (msg: string | undefined | null) => (!msg || ENGLISH.test(msg) ? GENERIC_ERROR : msg);

export const roundsWithGames = (games: readonly PcGame[]) => ROUNDS.filter((r) => games.some((g) => g.round === r));

// "Patrick Mahomes II" -> "Mahomes", "Amon-Ra St. Brown" -> "St. Brown"
export function lastName(name: string) {
  const parts = name.split(" ").filter((w) => !/^(jr\.?|sr\.?|ii|iii|iv|v)$/i.test(w));
  return parts.length > 1 ? parts.slice(1).join(" ") : name;
}
