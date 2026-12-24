import ManagerName from "@/components/ui/ManagerName";
import { MANAGER_COLORS } from "@/lib/constants";
import { fmtNum, fmtPct, type OddsRow } from "@/lib/playoffs";
import { Yards } from "./RaceField";

const record = (w: number, l: number, t: number) => `${w}-${l}${t ? `-${t}` : ""}`;

// Places 1 to 8 as one bar: the four playoff places in the manager's colour, the rest grey
function Seeds({ row }: { row: OddsRow }) {
  const top = row.seed_pct.reduce((best, p, k) => (p > row.seed_pct[best] ? k : best), 0);
  return (
    <div>
      <div className="flex h-3 w-44 overflow-hidden bg-paper-3" role="img"
        aria-label={`Platzverteilung: ${row.seed_pct.map((p, k) => `Platz ${k + 1} ${fmtPct(p)}`).join(", ")}`}>
        {row.seed_pct.map((p, k) => (
          <span key={k} title={`Platz ${k + 1}: ${fmtPct(p)}`} className="h-full border-r border-paper-2 last:border-r-0"
            style={{ width: `${p * 100}%`, background: k < 4 ? MANAGER_COLORS[row.manager_id] : "var(--color-rule-2)" }} />
        ))}
      </div>
      <span className="mt-1 block text-xs tabular-nums text-muted">meist Platz {top + 1} ({fmtPct(row.seed_pct[top] ?? 0)})</span>
    </div>
  );
}

// One row per manager, sorted by playoff odds. With no games left the projections are the results, so they give way to points.
export default function OddsTable({ rows, previous, over }: { rows: OddsRow[]; previous: Record<string, number>; over: boolean }) {
  const lastId = over ? rows.find((r) => r.last_pct >= 0.995)?.manager_id : undefined;
  return (
    <div>
      <div className="cell overflow-x-auto">
        <table className="w-full whitespace-nowrap text-sm">
          <thead>
            <tr className="text-xs">
              <th className="sticky left-0 z-10 bg-paper-2 py-3 pl-3 pr-3 text-left sm:pl-4">Platz und Manager</th>
              <th className="px-3 py-3 text-right">Bilanz</th>
              {over && <th className="px-3 py-3 text-right">Punkte</th>}
              <th className="px-3 py-3 text-right">Playoffs</th>
              <th className="px-3 py-3 text-right">{over ? "Letzte Woche" : "Trend"}</th>
              {over ? <th className="px-3 py-3 text-left">Ergebnis</th> : (
                <>
                  <th className="px-3 py-3 text-right">Bilanz am Ende</th>
                  <th className="px-3 py-3 text-right">Letzter Platz</th>
                  <th className="px-3 py-3 text-left">Platzverteilung</th>
                </>
              )}
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => {
              const prev = previous[r.manager_id];
              const projWins = Number(r.proj_wins);
              const projLosses = Math.max(0, r.wins + r.losses + r.ties + r.games_left - projWins);
              return (
                <tr key={r.manager_id} className={i === 4 ? "border-t-2 border-accent" : "border-t border-rule"}>
                  <td className="sticky left-0 z-10 bg-paper-2 py-1 pl-3 pr-3 sm:pl-4">
                    <span className="flex items-center gap-2">
                      <span className="w-4 text-right tabular-nums text-muted">{i + 1}</span>
                      <ManagerName id={r.manager_id} size={24} className="min-h-11 font-bold" />
                    </span>
                  </td>
                  <td className="px-3 py-3 text-right tabular-nums">{record(r.wins, r.losses, r.ties)}</td>
                  {over && <td className="px-3 py-3 text-right tabular-nums text-muted">{fmtNum(r.points_for)}</td>}
                  <td className="px-3 py-3 text-right"><span className="score text-xl">{fmtPct(r.playoff_pct)}</span></td>
                  <td className="px-3 py-3 text-right tabular-nums">
                    {prev == null ? <span className="text-muted">keine</span> : <Yards delta={r.playoff_pct - prev} />}
                  </td>
                  {over ? (
                    <td className="px-3 py-3">
                      {r.playoff_pct >= 0.5 ? <span className="font-bold text-ok">In den Playoffs</span>
                        : r.manager_id === lastId ? <span className="text-bad">Letzter der Regular Season</span>
                        : <span className="text-muted">Trostrunde</span>}
                    </td>
                  ) : (
                    <>
                      <td className="px-3 py-3 text-right tabular-nums">{fmtNum(projWins)}-{fmtNum(projLosses)}</td>
                      <td className="px-3 py-3 text-right tabular-nums">{fmtPct(r.last_pct)}</td>
                      <td className="px-3 py-3"><Seeds row={r} /></td>
                    </>
                  )}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-3 max-w-[70ch] text-sm text-muted">
        Unter der orangen Linie ist Schluss mit den Playoffs.
        {over ? " Letzte Woche zeigt, wie viele Prozentpunkte der letzte Spieltag gebracht oder gekostet hat."
          : " Trend in Prozentpunkten gegenüber der Vorwoche. In der Platzverteilung sind die Plätze 1 bis 4 farbig."}
      </p>
    </div>
  );
}
