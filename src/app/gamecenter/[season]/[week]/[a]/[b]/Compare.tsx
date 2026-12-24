import Link from "next/link";
import ManagerName from "@/components/ui/ManagerName";
import StatTile from "@/components/ui/StatTile";
import { fmtNum, fmtPctPoints, fmtSigned, fmtSignedPctPoints } from "@/lib/format";
import type { H2HData, TeamWeekStats } from "@/lib/matchup";

type Row = { label: string; value: (s: TeamWeekStats) => string };

const WEEK: Row[] = [
  { label: "Punkteanteil der Woche", value: (s) => fmtPctPoints(s.pts_share_pct) },
  { label: "Wochenrang", value: (s) => `${s.pts_rank}.` },
  { label: "Zum eigenen Schnitt", value: (s) => fmtSignedPctPoints(s.pts_vs_team_avg_pct) },
  { label: "Zum Ligaschnitt", value: (s) => fmtSignedPctPoints(s.pts_vs_league_avg_pct) },
];
const SEASON: Row[] = [
  { label: "Luck", value: (s) => (s.luck !== null ? fmtSigned(s.luck, 2) : "offen") },
  { label: "Coach-Rang", value: (s) => (s.coach_rank !== null ? `${s.coach_rank}.` : "offen") },
  { label: "Coach-Score", value: (s) => (s.coach_score !== null ? fmtNum(s.coach_score) : "offen") },
];

export default function Compare({ season, a, b, statsA, statsB, h2h }: {
  season: number; a: string; b: string; statsA: TeamWeekStats; statsB: TeamWeekStats; h2h: H2HData;
}) {
  const margin = h2h.avgNetMarginForA;
  const prev = h2h.prevMatchup;
  const group = (head: string, rows: Row[]) => (
    <tbody>
      <tr><th colSpan={3} scope="colgroup" className="px-3 pb-1 pt-4 text-center text-sm">{head}</th></tr>
      {rows.map((r) => (
        <tr key={r.label} className="border-t border-rule">
          <td className="measured w-[28%] px-3 py-2.5 text-lg">{r.value(statsA)}</td>
          <th scope="row" className="py-2.5 text-center text-sm">{r.label}</th>
          <td className="measured w-[28%] px-3 py-2.5 text-right text-lg">{r.value(statsB)}</td>
        </tr>
      ))}
    </tbody>
  );
  return (
    <div className="space-y-14 sm:space-y-20">
      <section>
        <h2 className="section-title">Die Woche in Zahlen</h2>
        <div className="cell mt-5 max-w-3xl overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr>
                <th scope="col" className="px-3 pt-3 text-left"><ManagerName id={a} size={26} className="font-bold text-ink" /></th>
                <th aria-hidden />
                <th scope="col" className="px-3 pt-3 text-right"><ManagerName id={b} size={26} flip className="font-bold text-ink" /></th>
              </tr>
            </thead>
            {group("Dieses Spiel", WEEK)}
            {group(`Saison ${season}`, SEASON)}
          </table>
        </div>
      </section>
      <section>
        <h2 className="section-title">Direkter Vergleich</h2>
        <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-4">
          <StatTile label="Bilanz bis heute" value={h2h.record} hint={`aus Sicht von ${a}`} />
          <StatTile label="Serie nach diesem Spiel" value={h2h.winnerStreak}
            hint={h2h.winner ? `${h2h.winnerStreak === 1 ? "Sieg" : "Siege in Folge"} für ${h2h.winner}` : "unentschieden"} />
          <StatTile label="Punkte Abstand im Schnitt" value={fmtNum(Math.abs(margin))} hint={`mehr für ${margin >= 0 ? a : b}`} />
          {prev && (
            <StatTile label="Duell davor"
              value={`${fmtNum(prev.scoreA)} zu ${fmtNum(prev.scoreB)}`}
              hint={<Link href={`/gamecenter/${prev.season}/${prev.week}?a=${a}&b=${b}`} className="more">Saison {prev.season}, Woche {prev.week}</Link>} />
          )}
        </div>
        <Link href={`/h2h?a=${a}&b=${b}`} className="btn-primary mt-8">Alle Duelle der beiden</Link>
      </section>
    </div>
  );
}
