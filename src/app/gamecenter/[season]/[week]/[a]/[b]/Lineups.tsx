import Link from "next/link";
import ManagerName from "@/components/ui/ManagerName";
import { MANAGER_COLORS } from "@/lib/constants";
import { fmtNum, fmtSigned } from "@/lib/format";
import { playerHref } from "@/lib/players";
import type { LineupPlayer } from "@/lib/matchup";
import PlayerFace from "./PlayerFace";

const SLOTS = ["QB", "RB1", "RB2", "WR1", "WR2", "TE", "FLEX", "K", "DST"];
const slotName = (slot: string) => (slot === "DST" ? "DEF" : slot === "FLEX" ? "FLX" : slot);
const GROUPS: [string, string[]][] = [
  ["QB", ["QB"]], ["RB", ["RB1", "RB2"]], ["WR", ["WR1", "WR2"]], ["TE", ["TE"]], ["FLX", ["FLEX"]], ["K", ["K"]], ["DEF", ["DST"]],
];

function statLine({ stats: s, position, slot }: LineupPlayer) {
  if (!s) return null;
  const pos = position ?? (slot === "FLEX" ? "RB" : slot.replace(/\d/, ""));
  const n = (v: number | undefined) => v ?? 0;
  const list = (...parts: (string | false)[]) => parts.filter(Boolean).join(", ");
  if (pos === "QB") return list(`${n(s.completions)}/${n(s.attempts)}`, `${n(s.passing_yards)} YDS`, `${n(s.passing_tds)} TD`,
    n(s.passing_interceptions) > 0 && `${s.passing_interceptions} INT`,
    n(s.carries) > 0 && `${s.carries} CAR`, n(s.carries) > 0 && `${n(s.rushing_yards)} YDS`, n(s.rushing_tds) > 0 && `${s.rushing_tds} TD`);
  if (pos === "RB") return list(`${n(s.carries)} CAR`, `${n(s.rushing_yards)} YDS`, n(s.rushing_tds) > 0 && `${s.rushing_tds} TD`,
    n(s.receptions) > 0 && `${s.receptions} REC`, n(s.receptions) > 0 && `${n(s.receiving_yards)} YDS`, n(s.receiving_tds) > 0 && `${s.receiving_tds} TD`);
  if (pos === "WR" || pos === "TE") return list(`${n(s.receptions)}/${n(s.targets)} REC`, `${n(s.receiving_yards)} YDS`,
    n(s.receiving_tds) > 0 && `${s.receiving_tds} TD`, n(s.carries) > 0 && `${s.carries} CAR`, n(s.carries) > 0 && `${n(s.rushing_yards)} YDS`);
  if (pos === "K") return list(`FG ${n(s.fg_made)}/${n(s.fg_att)}`, `PAT ${n(s.pat_made)}/${n(s.pat_att)}`);
  return null;
}

function Player({ p, right, children }: { p: LineupPlayer | undefined; right?: boolean; children?: React.ReactNode }) {
  if (!p) return <div className={`text-muted ${right ? "text-right" : ""}`}>Nicht besetzt</div>;
  const line = statLine(p);
  return (
    <div className={`flex min-w-0 items-center gap-2 sm:gap-3 ${right ? "flex-row-reverse text-right" : ""}`}>
      <PlayerFace name={p.player_name} headshot={p.headshot} dst={p.position === "DST"} />
      <div className="min-w-0">
        <Link href={playerHref(p.player_key)} className="flex min-h-11 items-center font-semibold leading-tight underline-offset-4 [overflow-wrap:anywhere] hover:underline sm:min-h-0"
          style={{ justifyContent: right ? "flex-end" : "flex-start" }}>{p.player_name}</Link>
        {line && <p className="text-xs text-muted">{line}</p>}
        {children}
      </div>
    </div>
  );
}

function Bar({ points, max, color, left }: { points: number; max: number; color: string; left?: boolean }) {
  return (
    <div className={`flex h-4 bg-paper-3 ${left ? "justify-end" : ""}`} aria-hidden>
      <span style={{ width: `${Math.max(0, (points / max) * 100)}%`, background: color }} />
    </div>
  );
}

// One duel: both players, below them their points as bars running out from the middle
function Duel({ label, pa, pb, max, a, b }: { label: string; pa?: LineupPlayer; pb?: LineupPlayer; max: number; a: string; b: string }) {
  const va = pa?.points ?? 0, vb = pb?.points ?? 0;
  return (
    <li className="border-b border-rule py-3">
      <div className="grid grid-cols-2 gap-4 sm:gap-16">
        <Player p={pa} />
        <Player p={pb} right />
      </div>
      <div className="mt-2 grid grid-cols-[3.25rem_1fr_2.5rem_1fr_3.25rem] items-center gap-1 sm:grid-cols-[4.5rem_1fr_3rem_1fr_4.5rem] sm:gap-2">
        <span className={`score text-xl sm:text-2xl ${va >= vb ? "" : "text-muted"}`}>{fmtNum(va)}</span>
        <Bar points={va} max={max} color={MANAGER_COLORS[a]} left />
        <span className="text-center text-xs font-semibold text-muted">{label}</span>
        <Bar points={vb} max={max} color={MANAGER_COLORS[b]} />
        <span className={`score text-right text-xl sm:text-2xl ${vb >= va ? "" : "text-muted"}`}>{fmtNum(vb)}</span>
      </div>
    </li>
  );
}

function Heads({ a, b }: { a: string; b: string }) {
  return (
    <div className="flex justify-between gap-3 border-b-2 border-ink pb-2 font-bold">
      <ManagerName id={a} size={26} />
      <ManagerName id={b} size={26} flip />
    </div>
  );
}

// Where the game was won: the lead of each position group, pointing to the side that had more
function Groups({ a, b, sa, sb }: { a: string; b: string; sa: LineupPlayer[]; sb: LineupPlayer[] }) {
  const sum = (l: LineupPlayer[], slots: string[]) => l.filter((p) => slots.includes(p.slot)).reduce((s, p) => s + p.points, 0);
  const rows = GROUPS.map(([label, slots]) => ({ label, va: sum(sa, slots), vb: sum(sb, slots) }));
  const max = Math.max(1, ...rows.map((r) => Math.abs(r.va - r.vb)));
  const totalA = sum(sa, SLOTS), totalB = sum(sb, SLOTS);
  return (
    <section>
      <h2 className="section-title">Wo das Spiel entschieden wurde</h2>
      <p className="mt-2 max-w-[62ch] text-muted">Vorsprung je Position. Der Balken zeigt zu der Seite, die dort mehr geholt hat.</p>
      <div className="mt-5 max-w-3xl">
        <Heads a={a} b={b} />
        <ul>
          {rows.map((r) => {
            const d = r.va - r.vb;
            const width = `${(Math.abs(d) / max) * 100}%`;
            return (
              <li key={r.label} className="grid grid-cols-[3rem_1fr_3rem] items-center gap-2 border-b border-rule py-1.5 sm:grid-cols-[4rem_1fr_4rem]">
                <span className={`measured ${d > 0 ? "font-bold" : "text-muted"}`}>{fmtNum(r.va)}</span>
                <div className="relative h-9" role="img"
                  aria-label={d === 0 ? `${r.label}: gleich viele Punkte` : `${r.label}: ${d > 0 ? a : b} ${fmtSigned(Math.abs(d))}`}>
                  <span className="absolute inset-y-0 left-0 right-1/2 flex justify-end">
                    {d > 0 && <span className="my-1" style={{ width, background: MANAGER_COLORS[a] }} />}
                  </span>
                  <span className="absolute inset-y-0 left-1/2 right-0 flex">
                    {d < 0 && <span className="my-1" style={{ width, background: MANAGER_COLORS[b] }} />}
                  </span>
                  <span className="absolute inset-y-0 left-1/2 w-0.5 -translate-x-1/2 bg-ink" />
                  <span className={`absolute inset-y-0 flex items-center text-sm font-semibold ${d >= 0 ? "left-1/2 pl-2" : "right-1/2 pr-2"}`}>{r.label}</span>
                </div>
                <span className={`measured text-right ${d < 0 ? "font-bold" : "text-muted"}`}>{fmtNum(r.vb)}</span>
              </li>
            );
          })}
          <li className="flex items-center justify-between gap-2 py-2">
            <span className="score text-2xl">{fmtNum(totalA)}</span>
            <span className="text-sm text-muted">Summe der Starter</span>
            <span className="score text-2xl">{fmtNum(totalB)}</span>
          </li>
        </ul>
      </div>
    </section>
  );
}

function Bench({ id, players }: { id: string; players: LineupPlayer[] }) {
  const missed = players.filter((p) => p.shouldHaveStarted).length;
  return (
    <div className="min-w-0">
      <div className="border-b-2 border-ink pb-2">
        <ManagerName id={id} size={26} className="font-bold" />
        <p className="text-sm text-muted">
          {missed === 0 ? "Niemand auf der Bank war besser als ein Starter." : missed === 1 ? "Einer hätte spielen müssen." : `${missed} hätten spielen müssen.`}
        </p>
      </div>
      <ul>
        {players.map((p) => (
          <li key={p.slot} className="flex items-center justify-between gap-3 border-b border-rule py-2">
            <Player p={p}>
              {p.shouldHaveStarted && <p className="text-xs font-bold text-bad">Hätte starten sollen</p>}
            </Player>
            <span className={`score shrink-0 text-xl ${p.shouldHaveStarted ? "" : "text-muted"}`}>{fmtNum(p.points)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function Lineups({ a, b, lineupA, lineupB }: { a: string; b: string; lineupA: LineupPlayer[]; lineupB: LineupPlayer[] }) {
  if (lineupA.length === 0 && lineupB.length === 0) return <p className="text-muted">Für dieses Spiel sind keine Aufstellungen gespeichert.</p>;
  const starters = (l: LineupPlayer[]) => l.filter((p) => p.is_starter);
  const bench = (l: LineupPlayer[]) => l.filter((p) => !p.is_starter).sort((x, y) => y.points - x.points);
  const sa = starters(lineupA), sb = starters(lineupB);
  const max = Math.max(1, ...[...sa, ...sb].map((p) => p.points));
  return (
    <div className="space-y-14 sm:space-y-20">
      <Groups a={a} b={b} sa={sa} sb={sb} />
      <section>
        <h2 className="section-title">Position gegen Position</h2>
        <div className="mt-5">
          <Heads a={a} b={b} />
          <ul>
            {SLOTS.map((slot) => (
              <Duel key={slot} label={slotName(slot)} a={a} b={b} max={max}
                pa={sa.find((p) => p.slot === slot)} pb={sb.find((p) => p.slot === slot)} />
            ))}
          </ul>
        </div>
      </section>
      <section>
        <h2 className="section-title">Auf der Bank</h2>
        <div className="mt-5 grid gap-x-12 gap-y-10 md:grid-cols-2">
          <Bench id={a} players={bench(lineupA)} />
          <Bench id={b} players={bench(lineupB)} />
        </div>
      </section>
    </div>
  );
}
