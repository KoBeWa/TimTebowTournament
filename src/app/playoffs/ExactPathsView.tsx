import ManagerName from "@/components/ui/ManagerName";
import { fmtNum, fmtSigned } from "@/lib/format";
import { fmtPct, type ExactGame, type ExactPaths, type ExactRow } from "@/lib/playoffs";

// The exact paths of one manager: for every combination of the remaining results that matters to
// them, in, out, or the points they need against the rivals on the cut-off line.
// With `live` (this week's points per manager) every line also shows where things stand right now;
// only when the remaining games are all in this week.

function gameText(me: string, g: ExactGame, w: 0 | 1) {
  const win = w === 1 ? g.a : g.b;
  const lose = w === 1 ? g.b : g.a;
  if (win === me) return `${me} gewinnt gegen ${lose}`;
  if (lose === me) return `${me} verliert gegen ${win}`;
  return `${win} schlägt ${lose}`;
}

function marginText(rival: string, gap: number) {
  if (Math.abs(gap) < 0.005) return `mehr Punkte als ${rival}`;
  if (gap > 0) return `über ${fmtNum(gap, 2)} Punkte mehr als ${rival}`;
  return `höchstens ${fmtNum(-gap, 2)} Punkte weniger als ${rival}`;
}

function join(parts: string[], word: "und" | "oder") {
  return parts.length < 2 ? parts[0] : `${parts.slice(0, -1).join(", ")} ${word} ${parts[parts.length - 1]}`;
}

function when(e: ExactPaths) {
  if (e.weeks > 1) return `in den letzten ${e.weeks} Wochen zusammen`;
  return e.games.length ? `in Woche ${e.games[0].week}` : "in dieser Woche";
}

function PointsLine({ me, e, row, live }: { me: string; e: ExactPaths; row: ExactRow; live?: Record<string, number> }) {
  const beat = row.beat ?? [];
  const need = row.need ?? beat.length;
  const parts = beat.map((b) => marginText(b.rival, b.gap));
  const text = need >= beat.length
    ? join(parts, "und")
    : need === 1 ? join(parts, "oder") : `mindestens ${need} davon: ${parts.join("; ")}`;
  return (
    <div className="space-y-1">
      <p>Drin, wenn {me} {when(e)} {text} holt.</p>
      {live && (
        <ul className="space-y-0.5 text-xs text-text-muted">
          {beat.map((b) => {
            const diff = (live[me] ?? 0) - (live[b.rival] ?? 0);
            const ok = diff > b.gap;
            return (
              <li key={b.rival}>
                Gegen {b.rival} jetzt <span className={`measured ${ok ? "text-positive" : "text-negative"}`}>{fmtSigned(diff, 2)}</span>
                {" "}({ok ? "reicht gerade" : "reicht noch nicht"})
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function Row({ me, e, row, live }: { me: string; e: ExactPaths; row: ExactRow; live?: Record<string, number> }) {
  const conds = row.when
    .map((w, k) => (w == null ? null : { g: e.games[k], w }))
    .filter((c): c is { g: ExactGame; w: 0 | 1 } => c != null);
  // Where things stand: every result this line asks for is the one leading right now
  const leads = (g: ExactGame, w: 0 | 1) => {
    if (!live) return null;
    const d = (live[g.a] ?? 0) - (live[g.b] ?? 0);
    return d === 0 ? null : (d > 0) === (w === 1);
  };
  const now = live != null && conds.every((c) => leads(c.g, c.w) === true);

  const status =
    row.status === "in" ? <span className="text-positive">Drin</span>
    : row.status === "out" ? <span className="text-negative">Raus</span>
    : <span className="text-ink">Punkte entscheiden</span>;

  return (
    <li className="grid gap-x-6 gap-y-2 px-4 py-3.5 sm:grid-cols-[16rem_9rem_1fr] sm:items-baseline sm:px-5">
      <div className="space-y-0.5">
        {conds.length ? conds.map((c) => {
          const l = leads(c.g, c.w);
          return (
            <div key={`${c.g.a}-${c.g.b}`} className="text-sm font-medium text-ink">
              {gameText(me, c.g, c.w)}
              {l != null && <span className={`ml-2 text-xs font-normal ${l ? "text-positive" : "text-text-faint"}`}>{l ? "führt" : "liegt hinten"}</span>}
            </div>
          );
        }) : <div className="text-sm font-medium text-ink">Egal, wie die Spiele ausgehen</div>}
        <div className="text-xs text-text-faint">
          passiert in <span className="measured">{fmtPct(row.share)}</span> der Simulationen
        </div>
      </div>
      <div className="text-sm font-medium">
        {status}
        {now && <div className="mt-0.5 text-xs font-normal text-red">Stand jetzt</div>}
      </div>
      <div className="text-sm text-text-secondary">
        {row.status === "pts" ? (
          <>
            <PointsLine me={me} e={e} row={row} live={live} />
            {row.pct != null && (
              <p className="mt-1 text-xs text-text-muted">
                Klappt in <span className="measured">{fmtPct(row.pct)}</span> der Simulationen.
              </p>
            )}
          </>
        ) : row.status === "in" ? "Sicher in den Playoffs." : "Dann reicht es nicht."}
      </div>
    </li>
  );
}

export default function ExactPathsView({ me, exact, live: liveIn }: { me: string; exact: ExactPaths; live?: Record<string, number> }) {
  // Live points are this week's only: they say nothing about margins or games of later weeks
  const live = exact.weeks === 1 ? liveIn : undefined;
  return (
    <div className="space-y-3">
      <ul className="cell divide-y divide-border-light">
        {exact.rows.map((r, k) => <Row key={k} me={me} e={exact} row={r} live={live} />)}
      </ul>
      <p className="text-xs text-text-faint">
        Gerechnet wird mit Siegen zuerst, dann den Punkten der Saison. Nicht genannte Spiele ändern für <ManagerName id={me} plain /> nichts.
        Ein Rückstand von <span className="measured">{fmtNum(exact.reach, 0)}</span> Punkten oder mehr gilt als nicht aufholbar.
      </p>
    </div>
  );
}
