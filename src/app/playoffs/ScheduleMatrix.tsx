import ManagerName from "@/components/ui/ManagerName";
import { MANAGER_COLORS } from "@/lib/constants";
import { fmtPct, type GameRow, type OddsRow } from "@/lib/playoffs";

// Remaining games per manager with win chance; the last column is the strength of schedule
export default function ScheduleMatrix({ odds, games }: { odds: OddsRow[]; games: GameRow[] }) {
  const weeks = [...new Set(games.map((g) => g.week))].sort((a, b) => a - b);
  const by = new Map(games.map((g) => [`${g.manager_id}:${g.week}`, g]));
  return (
    <div>
      <div className="cell overflow-x-auto">
        <table className="w-full whitespace-nowrap text-sm">
          <thead>
            <tr className="text-left text-xs">
              <th className="sticky left-0 z-10 bg-paper-2 px-3 py-3">Manager</th>
              {weeks.map((w) => <th key={w} className="px-2 py-3 text-center">Woche {w}</th>)}
              <th className="px-3 py-3 text-right">Siegchance im Schnitt</th>
            </tr>
          </thead>
          <tbody>
            {odds.map((o) => {
              const mine = games.filter((g) => g.manager_id === o.manager_id);
              const avg = mine.length ? mine.reduce((n, g) => n + g.win_prob, 0) / mine.length : null;
              return (
                <tr key={o.manager_id} className="border-t border-rule">
                  <td className="sticky left-0 z-10 bg-paper-2 px-3 py-1"><ManagerName id={o.manager_id} className="min-h-11 font-bold" /></td>
                  {weeks.map((w) => {
                    const g = by.get(`${o.manager_id}:${w}`);
                    return (
                      <td key={w} className="px-1.5 py-2">
                        {g ? (
                          <div className="min-w-24">
                            <ManagerName id={g.opponent_id} plain size={18} />
                            <div className="mt-1 flex items-center gap-2">
                              <span aria-hidden className="h-1.5 flex-1 bg-paper-3"><span className="block h-full" style={{ width: `${g.win_prob * 100}%`, background: MANAGER_COLORS[o.manager_id] }} /></span>
                              <span className="text-xs tabular-nums">{fmtPct(g.win_prob)}</span>
                            </div>
                          </div>
                        ) : <span className="block text-center text-muted">frei</span>}
                      </td>
                    );
                  })}
                  <td className="px-3 py-2 text-right"><span className="score text-lg">{avg == null ? "–" : fmtPct(avg)}</span></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-sm text-muted">Unter jedem Gegner steht die Chance auf einen Sieg.</p>
    </div>
  );
}
