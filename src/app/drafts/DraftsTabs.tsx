"use client";

import { useState } from "react";
import Link from "next/link";
import Helmet from "@/components/manager/Helmet";
import DraftRace from "./DraftRace";
import PickScatter from "./PickScatter";
import Tabs from "@/components/ui/Tabs";
import StatTile from "@/components/ui/StatTile";
import ManagerName from "@/components/ui/ManagerName";
import DraftBrowser, { type DraftPick } from "./DraftBrowser";
import PositionStats, { type PositionData } from "./PositionStats";
import { sign } from "./shared";
import { fmtPct } from "@/lib/format";

export interface PickRow {
  season_year: number;
  overall_pick: number;
  player_name: string;
  manager_id: string;
  grade4: number;
}
export interface OwnerRanking { id: string; avgGrade: number; picks: number; positive: number }
export interface DraftSummary { season_year: number; manager_id: string; avg: number; draftNo: number }

type TabKey = "overview" | "picks" | "positions" | "all";
const TABS: { key: TabKey; label: string }[] = [
  { key: "overview", label: "Übersicht" },
  { key: "picks", label: "Steals und Busts" },
  { key: "positions", label: "Positionen" },
  { key: "all", label: "Alle Picks" },
];

function PickList({ title, list, tone }: { title: string; list: PickRow[]; tone: "positive" | "negative" }) {
  return (
    <section>
      <h2 className="section-title mb-3">{title}</h2>
      <ol className="border-t-2 border-ink">
        {list.map((p, i) => (
          <li key={`${p.season_year}-${p.overall_pick}`} className="border-b border-rule">
            <Link href={`/drafts/${p.season_year}`} className="flex min-h-14 items-center gap-3 py-2 hover:bg-surface-2">
              <span className="w-5 shrink-0 text-sm tabular-nums text-muted">{i + 1}</span>
              <Helmet id={p.manager_id} size={26} />
              <span className="min-w-0 flex-1">
                <span className="block font-bold">{p.player_name}</span>
                <span className="block text-sm text-muted">{p.manager_id} {p.season_year}, Pick {p.overall_pick}</span>
              </span>
              <span className={`score shrink-0 text-2xl ${tone === "positive" ? "text-ok" : "text-bad"}`}>{sign(p.grade4)}</span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}

function DraftList({ title, list, tone }: { title: string; list: DraftSummary[]; tone: "positive" | "negative" }) {
  return (
    <section>
      <h2 className="section-title mb-3">{title}</h2>
      <ol className="border-t-2 border-ink">
        {list.map((d, i) => (
          <li key={`${d.season_year}-${d.manager_id}`} className="border-b border-rule">
            <Link href={`/drafts/${d.season_year}`} className="flex min-h-16 items-center gap-3 py-2 hover:bg-surface-2">
              <span className="w-5 shrink-0 text-sm tabular-nums text-muted">{i + 1}</span>
              <Helmet id={d.manager_id} size={32} />
              <span className="min-w-0 flex-1">
                <span className="block font-bold">{d.manager_id}</span>
                <span className="block text-sm text-muted">Draft {d.draftNo}, Saison {d.season_year}</span>
              </span>
              <span className={`score shrink-0 text-2xl ${tone === "positive" ? "text-ok" : "text-bad"}`}>{sign(d.avg)}</span>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}

export default function DraftsTabs({ avgPickValue, avgTeamValue, avgSeasonValue, top10, worst10, ownerRankings, bestDrafts, worstDrafts, positionData, picks, drafts }: {
  avgPickValue: number;
  avgTeamValue: number;
  avgSeasonValue: number;
  top10: PickRow[];
  worst10: PickRow[];
  ownerRankings: OwnerRanking[];
  bestDrafts: DraftSummary[];
  worstDrafts: DraftSummary[];
  positionData: PositionData[];
  picks: DraftPick[];
  drafts: { season_year: number; manager_id: string; avg: number }[];
}) {
  const [tab, setTab] = useState<TabKey>("overview");

  return (
    <div className="space-y-8">
      <Tabs tabs={TABS} value={tab} onChange={setTab} label="Draft-Bereiche" />

      {tab === "overview" && (
        <div className="space-y-14 sm:space-y-20">
          <DraftRace owners={ownerRankings} drafts={drafts} />

          <div className="grid grid-cols-1 gap-x-10 gap-y-12 md:grid-cols-2">
            <DraftList title="Beste Drafts aller Zeiten" list={bestDrafts} tone="positive" />
            <DraftList title="Schlechteste Drafts aller Zeiten" list={worstDrafts} tone="negative" />
          </div>

          <section>
            <h2 className="section-title mb-3">Ewige Draft-Rangliste</h2>
            <div className="cell overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-xs">
                    <th className="py-2.5 pl-3 pr-2 sm:pl-5">Platz</th>
                    <th className="px-2 py-2.5">Manager</th>
                    <th className="px-2 py-2.5 text-right">Ø Note</th>
                    <th className="hidden px-2 py-2.5 text-right md:table-cell">Gesamtwert</th>
                    <th className="hidden px-2 py-2.5 text-right md:table-cell">Picks</th>
                    <th className="py-2.5 pl-2 pr-3 text-right sm:pr-5">Positiv</th>
                  </tr>
                </thead>
                <tbody>
                  {ownerRankings.map((o, i) => (
                    <tr key={o.id} className="border-t border-rule">
                      <td className="py-2.5 pl-3 pr-2 tabular-nums text-muted sm:pl-5">{i + 1}</td>
                      <td className="px-2 py-2.5 font-bold"><ManagerName id={o.id} /></td>
                      <td className={`px-2 py-2.5 text-right font-bold tabular-nums ${o.avgGrade >= 0 ? "text-ok" : "text-bad"}`}>{sign(o.avgGrade)}</td>
                      <td className="hidden px-2 py-2.5 text-right tabular-nums md:table-cell">{sign(o.avgGrade * o.picks)}</td>
                      <td className="hidden px-2 py-2.5 text-right tabular-nums text-muted md:table-cell">{o.picks}</td>
                      <td className="py-2.5 pl-2 pr-3 text-right tabular-nums sm:pr-5">{fmtPct(o.positive / o.picks, 0)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <div className="grid grid-cols-2 gap-x-6 gap-y-6 sm:grid-cols-3">
            <StatTile label="Ø Pick-Wert" value={sign(avgPickValue)} hint="pro einzelnem Pick" />
            <StatTile label="Ø Team-Wert" value={sign(avgTeamValue)} hint="pro Draft und Manager" />
            <StatTile label="Ø Saison-Wert" value={sign(avgSeasonValue)} hint="pro Saison gesamt" />
          </div>
        </div>
      )}

      {tab === "picks" && (
        <div className="space-y-14">
          <PickScatter picks={picks} best={top10} worst={worst10} />
          <div className="grid grid-cols-1 gap-x-10 gap-y-12 lg:grid-cols-2">
            <PickList title="Die zehn besten Picks" list={top10} tone="positive" />
            <PickList title="Die zehn schlechtesten Picks" list={worst10} tone="negative" />
          </div>
        </div>
      )}

      {tab === "positions" && <PositionStats data={positionData} />}

      {tab === "all" && <DraftBrowser picks={picks} />}
    </div>
  );
}
