"use client";

import { useState } from "react";
import Tabs from "@/components/ui/Tabs";
import ManagerName from "@/components/ui/ManagerName";
import Stars from "@/components/manager/Stars";
import { MANAGER_COLORS } from "@/lib/constants";
import { fmtNum, fmtPct } from "@/lib/format";

type Rec = { w: number; l: number; t: number };

export type AllTimeRow = {
  manager_id: string;
  total: Rec;      // regular season + all postseason games
  regular: Rec;
  playoffs: Rec;   // all postseason games (championship bracket + consolation)
  bracket: Rec;    // championship bracket only
  allPlay: Rec;
  pf: number;
  ppg: number;
  elo: number | null;
  playoffAppearances: number;
  gold: number;
  silver: number;
  bronze: number;
  medalScore: number;
};

type Tab = "total" | "regular" | "playoffs";

const TABS: { key: Tab; label: string }[] = [
  { key: "total", label: "Gesamt" },
  { key: "regular", label: "Regular Season" },
  { key: "playoffs", label: "Playoffs" },
];

const games = (r: Rec) => r.w + r.l + r.t;
const pct = (r: Rec) => (games(r) ? (r.w + r.t / 2) / games(r) : 0);
const fmtRec = (r: Rec) => `${r.w}-${r.l}${r.t > 0 ? `-${r.t}` : ""}`;
const fmtWinPct = (r: Rec) => (games(r) ? fmtPct(pct(r)) : "–");

/** Sorted by the record of the tab: win share, then wins. */
function byRecord(rows: AllTimeRow[], key: "total" | "regular" | "playoffs") {
  return [...rows].sort((a, b) => pct(b[key]) - pct(a[key]) || b[key].w - a[key].w || b.medalScore - a.medalScore);
}

const TH = "px-3 py-2.5 text-xs font-medium whitespace-nowrap";
const TD = "px-3 py-2.5 text-right tabular-nums whitespace-nowrap";
const STICKY = "sticky left-0 z-[1] bg-paper-2";

export default function AllTimeRankings({ rows }: { rows: AllTimeRow[] }) {
  const [tab, setTab] = useState<Tab>("total");
  const sorted = byRecord(rows, tab);
  // One scale for both sides of the middle line, so bar lengths compare across managers
  const most = Math.max(1, ...rows.flatMap((r) => [r[tab].w, r[tab].l]));

  return (
    <section>
      <h2 className="section-title">Die ewige Tabelle</h2>
      <p className="mb-4 mt-2 max-w-[62ch] text-muted">
        <span className="max-sm:hidden">Links vom Strich die Niederlagen, rechts die Siege. </span>Sortiert nach der Bilanz {tab === "total" ? "aller Spiele" : tab === "regular" ? "der Regular Season" : "in den Playoffs mit Platzierungsspielen"}.
      </p>
      <Tabs tabs={TABS} value={tab} onChange={setTab} label="Zeitraum" />
      <div className="cell mt-4 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr>
              <th scope="col" className={`${TH} ${STICKY} text-left`}>Manager</th>
              <th scope="col" className={`${TH} w-[34%] min-w-[9rem] max-sm:hidden`}>
                <span className="flex justify-between"><span>Niederlagen</span><span>Siege</span></span>
              </th>
              <th scope="col" className={`${TH} text-right`}>Bilanz</th>
              <th scope="col" className={`${TH} text-right`}>Quote</th>
              {tab === "total" && (
                <>
                  <th scope="col" className={`${TH} text-right`}>Regular</th>
                  <th scope="col" className={`${TH} text-right`}>Playoffs</th>
                  <th scope="col" className={`${TH} text-right`} title="Punkte pro Spiel">Punkte je Spiel</th>
                  <th scope="col" className={`${TH} text-left`}>Titel</th>
                  <th scope="col" className={`${TH} text-right`}>Elo</th>
                </>
              )}
              {tab === "regular" && (
                <>
                  <th scope="col" className={`${TH} text-right`} title="Bilanz, wenn man jede Woche gegen alle spielen würde">All Play</th>
                  <th scope="col" className={`${TH} text-right`}>All Play Quote</th>
                  <th scope="col" className={`${TH} text-right`}>Elo</th>
                </>
              )}
              {tab === "playoffs" && (
                <>
                  <th scope="col" className={`${TH} text-right`} title="Nur Spiele um den Titel">Titelrunde</th>
                  <th scope="col" className={`${TH} text-right`}>Teilnahmen</th>
                  <th scope="col" className={`${TH} text-right`} title="Gold 8, Silber 5, Bronze 2">Medaillenwert</th>
                  <th scope="col" className={`${TH} text-left`}>Trophäen</th>
                </>
              )}
            </tr>
          </thead>
          <tbody>
            {sorted.map((row, i) => (
              <tr key={row.manager_id} className="border-t border-rule">
                <th scope="row" className={`${STICKY} px-3 py-2.5 text-left`}>
                  <span className="flex items-center gap-2">
                    <span className="w-3 text-xs font-normal tabular-nums text-muted">{i + 1}</span>
                    <ManagerName id={row.manager_id} size={24} className="min-h-9 font-bold text-ink" />
                  </span>
                </th>
                <td className="px-3 py-2.5 max-sm:hidden">
                  <span aria-hidden className="grid h-5 grid-cols-2">
                    <span className="flex justify-end border-r-2 border-ink"><span className="bg-rule-2" style={{ width: `${(row[tab].l / most) * 100}%` }} /></span>
                    <span className="flex"><span style={{ width: `${(row[tab].w / most) * 100}%`, background: MANAGER_COLORS[row.manager_id] }} /></span>
                  </span>
                </td>
                <td className={`${TD} score text-lg`}>{fmtRec(row[tab])}</td>
                <td className={TD}>{fmtWinPct(row[tab])}</td>
                {tab === "total" && (
                  <>
                    <td className={TD}>{fmtRec(row.regular)}</td>
                    <td className={TD}>{fmtRec(row.playoffs)}</td>
                    <td className={TD}>{fmtNum(row.ppg)}</td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      {row.gold > 0 ? <Stars n={row.gold} size={14} /> : <span className="text-muted">keiner</span>}
                    </td>
                    <td className={TD}>{row.elo ?? "–"}</td>
                  </>
                )}
                {tab === "regular" && (
                  <>
                    <td className={TD}>{fmtRec(row.allPlay)}</td>
                    <td className={TD}>{fmtWinPct(row.allPlay)}</td>
                    <td className={TD}>{row.elo ?? "–"}</td>
                  </>
                )}
                {tab === "playoffs" && (
                  <>
                    <td className={TD}>{fmtRec(row.bracket)}</td>
                    <td className={TD}>{row.playoffAppearances}</td>
                    <td className={TD}>{row.medalScore}</td>
                    <td className="whitespace-nowrap px-3 py-2.5">
                      {[
                        row.gold > 0 ? `${row.gold} Gold` : null,
                        row.silver > 0 ? `${row.silver} Silber` : null,
                        row.bronze > 0 ? `${row.bronze} Bronze` : null,
                      ].filter(Boolean).join(", ") || <span className="text-muted">keine</span>}
                    </td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 max-w-[62ch] text-sm text-muted">
        All Play: die Bilanz, wenn du jede Woche gegen alle gespielt hättest. Elo: Stärkewert, der nach jedem Spiel steigt oder fällt. Alle starten bei 1500.
      </p>
    </section>
  );
}
