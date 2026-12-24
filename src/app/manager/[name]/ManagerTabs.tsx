"use client";

import { useState } from "react";
import Link from "next/link";
import { Trophy } from "lucide-react";
import Tabs from "@/components/ui/Tabs";
import ManagerName from "@/components/ui/ManagerName";
import StatTile from "@/components/ui/StatTile";
import ManagerPlayers from "./ManagerPlayers";
import type { Row } from "./rows";
import { fmtNum } from "@/lib/format";

type SeasonRow = { season_year: number; reg_rank: number; wins: number; losses: number; ties: number; points_for: number | string };
type PlayoffRow = { season_year: number; final_rank: number };
type MatchupRow = { season: number; week: number; opponent: string; myScore: number; theirScore: number; is_playoff: boolean };

const TABS = [
  { key: "seasons", label: "Saisons" },
  { key: "players", label: "Spieler" },
  { key: "matchups", label: "Letzte Spiele" },
] as const;
type Tab = (typeof TABS)[number]["key"];

export default function ManagerTabs({ manager, results, playoffs, matchups, secondary, players }: {
  manager: string;
  results: SeasonRow[];
  playoffs: PlayoffRow[];
  matchups: MatchupRow[];
  secondary: { label: string; value: string }[];
  players: Row[] | null;
}) {
  const [tab, setTab] = useState<Tab>("seasons");

  return (
    <div className="space-y-6">
      <Tabs tabs={TABS} value={tab} onChange={setTab} label="Bereich" />

      {tab === "seasons" && (
        <section className="space-y-8">
          <div className="grid grid-cols-2 gap-x-6 gap-y-5 sm:grid-cols-4">
            {secondary.map((s) => <StatTile key={s.label} label={s.label} value={s.value} />)}
          </div>
          <div className="cell overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-xs">
                  <th className="py-3 pl-4 text-left sm:pl-5">Saison</th>
                  <th className="px-3 py-3 text-right">Regular Season</th>
                  <th className="px-3 py-3 text-right">Bilanz</th>
                  <th className="px-3 py-3 text-right">Punkte</th>
                  <th className="hidden py-3 pl-3 pr-4 text-right sm:table-cell sm:pr-5">Endplatz</th>
                </tr>
              </thead>
              <tbody>
                {results.map((s) => {
                  const po = playoffs.find((p) => p.season_year === s.season_year);
                  return (
                    <tr key={s.season_year} className="border-t border-rule">
                      <td className="py-1.5 pl-4 sm:pl-5">
                        <Link href={`/history/${s.season_year}`} className="inline-flex min-h-11 items-center gap-2 font-bold underline-offset-4 hover:underline">
                          <span className="measured">{s.season_year}</span>
                          {po?.final_rank === 1 && <Trophy size={15} aria-label="Champion" className="text-gold" />}
                        </Link>
                      </td>
                      <td className="measured px-3 py-1.5 text-right">{s.reg_rank}.</td>
                      <td className="measured px-3 py-1.5 text-right">{s.wins}-{s.losses}{s.ties > 0 && `-${s.ties}`}</td>
                      <td className="measured px-3 py-1.5 text-right">{fmtNum(Number(s.points_for))}</td>
                      <td className={`measured hidden py-1.5 pl-3 pr-4 text-right sm:table-cell sm:pr-5 ${po?.final_rank === 1 ? "font-bold text-gold" : ""}`}>
                        {po ? `${po.final_rank}.` : <span className="text-muted">offen</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Stays mounted so the player data is loaded only once */}
      <div className={tab === "players" ? "" : "hidden"}>
        <ManagerPlayers manager={manager} initialRows={players} />
      </div>

      {tab === "matchups" && (
        <ul className="grid gap-x-10 border-t-2 border-ink md:grid-cols-2">
          {matchups.map((m) => {
            const won = m.myScore > m.theirScore;
            return (
              <li key={`${m.season}-${m.week}`} className="border-b border-rule">
                <Link href={`/gamecenter/${m.season}/${m.week}?a=${manager}&b=${m.opponent}`} className="flex min-h-16 items-center gap-3 py-2 hover:bg-surface-2">
                  <span className={`score flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-card)] border-2 text-xl ${won ? "border-ok text-ok" : "border-bad text-bad"}`}>
                    <span aria-hidden>{won ? "S" : "N"}</span><span className="sr-only">{won ? "Sieg" : "Niederlage"}</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <ManagerName plain id={m.opponent} className="font-bold" />
                    <span className="block text-sm text-muted">{m.season}, Woche {m.week}{m.is_playoff && ", Playoffs"}</span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className={`score text-2xl ${won ? "" : "text-muted"}`}>{fmtNum(m.myScore)}</span>
                    <span className="text-sm text-muted"> zu </span>
                    <span className={`score text-2xl ${won ? "text-muted" : ""}`}>{fmtNum(m.theirScore)}</span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
