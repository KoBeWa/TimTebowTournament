"use client";

import { useState } from "react";
import Helmet from "@/components/manager/Helmet";
import ManagerName from "@/components/ui/ManagerName";
import StatTile from "@/components/ui/StatTile";
import { closestToHalf, fmtNum, fmtPct, type GameRow, type OddsRow } from "@/lib/playoffs";
import ManagerPicker from "./ManagerPicker";
import YardBar from "./YardBar";

const wins = (n: number) => `${n} ${n === 1 ? "Sieg" : "Siege"}`;

// One plain sentence about what the manager needs, computed from the odds by number of wins
function needSentence(name: string, games: number, odds: (number | null)[]) {
  const o = (k: number) => odds[k];
  const first = o(0);
  if (first != null && first >= 0.99) return `${name} ist schon sicher dabei, auch ohne weiteren Sieg liegen die Chancen bei ${fmtPct(first)}.`;
  const best = o(games);
  if (best != null && best < 0.5) return `${name} schafft es ohne fremde Hilfe nicht mehr: Selbst mit allen ${games} Siegen sind es nur ${fmtPct(best)}.`;
  const k = odds.findIndex((v) => v != null && v >= 0.9);
  if (k === -1) return `${name} braucht alle ${games} Siege, und selbst dann sind es nur ${best != null ? fmtPct(best) : "wenig"}.`;
  const lower = k > 0 ? o(k - 1) : null;
  return `${name} braucht wahrscheinlich ${wins(k)} aus ${games}: damit ${fmtPct(o(k)!)}${lower != null ? `, mit ${k - 1} nur ${fmtPct(lower)}` : ""}.`;
}

export default function PathToPlayoffs({ odds, games }: { odds: OddsRow[]; games: GameRow[] }) {
  const sorted = [...odds].sort((a, b) => a.manager_id.localeCompare(b.manager_id, "de"));
  const [id, setId] = useState(() => closestToHalf(odds)?.manager_id ?? sorted[0].manager_id);
  const row = odds.find((o) => o.manager_id === id)!;
  const mine = games.filter((g) => g.manager_id === id).sort((a, b) => a.week - b.week);
  const next = mine[0];
  const M = row.games_left;
  const byWins = Array.from({ length: M + 1 }, (_, k) => {
    const e = row.odds_by_wins?.[String(k)];
    return { k, prob: e ? Number(e[0]) : null, odds: e && e[1] != null ? Number(e[1]) : null };
  });

  return (
    <div className="space-y-10">
      <ManagerPicker ids={sorted.map((o) => o.manager_id)} value={id} onChange={setId} />

      <div className="flex items-center gap-4">
        <Helmet id={id} size={56} />
        <p className="text-lg">{id} steht bei <span className="score text-3xl">{fmtPct(row.playoff_pct)}</span></p>
      </div>

      {M === 0 || row.odds_if_win == null || row.odds_if_loss == null ? (
        <p className="max-w-[62ch] border-t-2 border-ink pt-4 text-muted">
          Für {id} stehen keine Spiele der Regular Season mehr an. Die Chance liegt bei {fmtPct(row.playoff_pct)}.
        </p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 sm:gap-10">
            <StatTile label={`Sieg in Woche ${next?.week ?? row.week + 1}`} value={fmtPct(row.odds_if_win)} tone="positive"
              hint={next ? `gegen ${next.opponent_id}, Siegchance ${fmtPct(next.win_prob)}` : undefined} />
            <StatTile label="Niederlage" value={fmtPct(row.odds_if_loss)} tone="negative"
              hint={next ? `gegen ${next.opponent_id}` : undefined} />
          </div>

          <section>
            <p className="max-w-[62ch] text-base">{needSentence(id, M, byWins.map((b) => b.odds))}</p>
            <h3 className="mb-1 mt-6 text-base font-bold">Chance nach Zahl der Siege aus den letzten {M} Spielen</h3>
            <ul className="border-t-2 border-ink">
              {byWins.map((b) => (
                <li key={b.k} className="grid grid-cols-[7.5rem_1fr] items-center gap-3 border-b border-rule py-3 sm:grid-cols-[11rem_1fr]">
                  <div>
                    <div className="text-sm font-bold">{b.k} von {M} {M === 1 ? "Sieg" : "Siegen"}</div>
                    <div className="text-xs text-muted">tritt zu <span className="tabular-nums">{b.prob != null ? fmtPct(b.prob) : "–"}</span> ein</div>
                  </div>
                  <div className="flex items-center gap-3">
                    <YardBar id={id} value={b.odds} className="flex-1" label={`Mit ${wins(b.k)}: ${b.odds != null ? fmtPct(b.odds) : "unmöglich"}`} />
                    <span className="score w-20 shrink-0 text-right text-xl">{b.odds != null ? fmtPct(b.odds) : "–"}</span>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section>
            <h3 className="mb-2 text-base font-bold">Die Gegner</h3>
            <div className="cell overflow-x-auto">
              <table className="w-full whitespace-nowrap text-sm">
                <thead>
                  <tr className="text-left text-xs">
                    <th className="px-3 py-3">Woche</th>
                    <th className="px-3 py-3">Gegner</th>
                    <th className="px-3 py-3 text-right max-sm:hidden">Erwartete Punkte</th>
                    <th className="px-3 py-3 text-right">Siegchance</th>
                  </tr>
                </thead>
                <tbody>
                  {mine.map((g) => (
                    <tr key={g.week} className="border-t border-rule">
                      <td className="px-3 py-2 tabular-nums">{g.week}</td>
                      <td className="px-3 py-1"><ManagerName id={g.opponent_id} className="min-h-11 font-bold" /></td>
                      <td className="px-3 py-2 text-right tabular-nums max-sm:hidden">{fmtNum(g.proj_points)} zu {fmtNum(g.opp_proj_points)}</td>
                      <td className="px-3 py-2 text-right tabular-nums">{fmtPct(g.win_prob)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
