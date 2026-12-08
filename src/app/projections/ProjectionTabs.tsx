"use client";

import { useMemo, useState } from "react";
import Tabs from "@/components/ui/Tabs";
import ManagerName from "@/components/ui/ManagerName";
import { fmtInt, fmtNum, fmtPct, fmtSigned } from "@/lib/format";

export type ProjRow = {
  season: number; week: number; playoff: boolean; manager: string; opponent: string;
  score: number; oppScore: number; proj: number; oppProj: number;
};

type Main = "manager" | "games" | "seasons";
type Filter = "all" | number;

const TH = "px-4 py-2.5 text-xs font-medium text-text-muted";
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const tone = (v: number) => (Number(v.toFixed(1)) > 0 ? "text-positive" : Number(v.toFixed(1)) < 0 ? "text-negative" : "text-text-secondary");

function PlayoffChip() {
  return <span className="ml-2 rounded-[var(--radius-pill)] border border-border px-1.5 py-0.5 text-xs text-ink">Playoffs</span>;
}

function SeasonFilter({ seasons, value, onChange }: { seasons: number[]; value: Filter; onChange: (v: Filter) => void }) {
  const tabs = [{ key: "all" as Filter, label: "Alle Saisons" }, ...seasons.map((s) => ({ key: s as Filter, label: String(s) }))];
  return <Tabs size="sm" label="Saison" tabs={tabs} value={value} onChange={onChange} />;
}

function ManagerTable({ rows }: { rows: ProjRow[] }) {
  const stats = useMemo(() => {
    const by = new Map<string, ProjRow[]>();
    for (const r of rows) by.set(r.manager, [...(by.get(r.manager) ?? []), r]);
    return [...by.entries()].map(([id, g]) => {
      const rec = (fav: boolean) => {
        const sub = g.filter((r) => (r.proj > r.oppProj) === fav && r.proj !== r.oppProj);
        return { w: sub.filter((r) => r.score > r.oppScore).length, l: sub.filter((r) => r.score < r.oppScore).length, t: sub.filter((r) => r.score === r.oppScore).length };
      };
      const avgScore = mean(g.map((r) => r.score)), avgProj = mean(g.map((r) => r.proj));
      return { id, n: g.length, avgScore, avgProj, diff: avgScore - avgProj, fav: rec(true), dog: rec(false) };
    }).sort((a, b) => b.diff - a.diff);
  }, [rows]);
  const fmtRec = (r: { w: number; l: number; t: number }) => `${r.w}-${r.l}${r.t ? `-${r.t}` : ""}`;
  return (
    <div className="cell overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border text-left">
            <th scope="col" className={TH}>Manager</th>
            <th scope="col" className={`${TH} text-right`}>Spiele</th>
            <th scope="col" className={`${TH} hidden text-right md:table-cell`}>Punkte</th>
            <th scope="col" className={`${TH} hidden text-right md:table-cell`}>Projektion</th>
            <th scope="col" className={`${TH} text-right`}>Differenz</th>
            <th scope="col" className={`${TH} hidden text-right sm:table-cell`}>Als Favorit</th>
            <th scope="col" className={`${TH} hidden text-right sm:table-cell`}>Als Außenseiter</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border-light">
          {stats.map((s) => (
            <tr key={s.id}>
              <th scope="row" className="px-4 py-2.5 text-left font-medium text-ink"><ManagerName id={s.id} /></th>
              <td className="measured px-4 py-2.5 text-right">{fmtInt(s.n)}</td>
              <td className="measured hidden px-4 py-2.5 text-right md:table-cell">{fmtNum(s.avgScore)}</td>
              <td className="measured hidden px-4 py-2.5 text-right md:table-cell">{fmtNum(s.avgProj)}</td>
              <td className={`measured px-4 py-2.5 text-right ${tone(s.diff)}`}>{fmtSigned(s.diff)}</td>
              <td className="measured hidden px-4 py-2.5 text-right sm:table-cell">{fmtRec(s.fav)}</td>
              <td className="measured hidden px-4 py-2.5 text-right sm:table-cell">{fmtRec(s.dog)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function GameList({ title, note, items }: {
  title: string; note: string;
  items: { r: ProjRow; extra: string; tone?: string }[];
}) {
  return (
    <section className="space-y-3">
      <div>
        <h2 className="section-title text-ink">{title}</h2>
        <p className="text-sm text-text-muted">{note}</p>
      </div>
      <div className="cell overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border text-left">
              <th scope="col" className={TH}>Spiel</th>
              <th scope="col" className={`${TH} text-right`}>Projektion</th>
              <th scope="col" className={`${TH} text-right`}>Ergebnis</th>
              <th scope="col" className={`${TH} text-right`}>Differenz</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-light">
            {items.map(({ r, extra, tone: t }) => (
              <tr key={`${r.season}-${r.week}-${r.manager}`}>
                <th scope="row" className="px-4 py-2.5 text-left font-normal text-text-secondary">
                  <span className="measured text-xs text-text-muted">{r.season} W{r.week}</span>
                  <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-ink">
                    <ManagerName id={r.manager} /><span className="text-text-muted">gegen</span><ManagerName id={r.opponent} />
                    {r.playoff && <PlayoffChip />}
                  </span>
                </th>
                <td className="measured whitespace-nowrap px-4 py-2.5 text-right">{fmtNum(r.proj)} : {fmtNum(r.oppProj)}</td>
                <td className="measured whitespace-nowrap px-4 py-2.5 text-right">{fmtNum(r.score)} : {fmtNum(r.oppScore)}</td>
                <td className={`measured px-4 py-2.5 text-right ${t ?? ""}`}>{extra}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function Games({ rows }: { rows: ProjRow[] }) {
  const upsets = useMemo(() => rows.filter((r) => r.score > r.oppScore && r.proj < r.oppProj)
    .sort((a, b) => (b.oppProj - b.proj) - (a.oppProj - a.proj)).slice(0, 10), [rows]);
  const sorted = useMemo(() => [...rows].sort((a, b) => (b.score - b.proj) - (a.score - a.proj)), [rows]);
  const over = sorted.slice(0, 10);
  const under = sorted.slice(-10).reverse();
  if (rows.length === 0) return <div className="cell p-6 text-sm text-text-secondary">Keine Spiele in dieser Auswahl.</div>;
  return (
    <div className="space-y-8">
      <GameList title="Größte Überraschungen" note="Der Sieger galt laut Projektion als Außenseiter. Die Differenz ist der Rückstand in der Projektion."
        items={upsets.map((r) => ({ r, extra: fmtNum(r.oppProj - r.proj) }))} />
      <GameList title="Über der Projektion" note="Die meisten Punkte über dem Erwartungswert."
        items={over.map((r) => ({ r, extra: fmtSigned(r.score - r.proj), tone: "text-positive" }))} />
      <GameList title="Unter der Projektion" note="Die meisten Punkte unter dem Erwartungswert."
        items={under.map((r) => ({ r, extra: fmtSigned(r.score - r.proj), tone: "text-negative" }))} />
    </div>
  );
}

function SeasonTable({ rows }: { rows: ProjRow[] }) {
  const stats = useMemo(() => {
    const by = new Map<number, ProjRow[]>();
    for (const r of rows) by.set(r.season, [...(by.get(r.season) ?? []), r]);
    return [...by.entries()].sort((a, b) => b[0] - a[0]).map(([season, g]) => {
      const decided = g.filter((r) => r.proj !== r.oppProj && r.score !== r.oppScore);
      const hit = decided.filter((r) => (r.proj > r.oppProj) === (r.score > r.oppScore)).length;
      const avgScore = mean(g.map((r) => r.score)), avgProj = mean(g.map((r) => r.proj));
      // One row per manager and game: count each pairing once.
      const games = new Set(g.map((r) => `${r.week}:${[r.manager, r.opponent].sort().join("|")}`)).size;
      return { season, n: games, share: decided.length ? hit / decided.length : null, avgScore, avgProj, diff: avgScore - avgProj };
    });
  }, [rows]);
  return (
    <div className="cell overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b border-border text-left">
            <th scope="col" className={TH}>Saison</th>
            <th scope="col" className={`${TH} text-right`}>Spiele</th>
            <th scope="col" className={`${TH} text-right`}>Favorit gewinnt</th>
            <th scope="col" className={`${TH} hidden text-right md:table-cell`}>Projektion</th>
            <th scope="col" className={`${TH} hidden text-right md:table-cell`}>Punkte</th>
            <th scope="col" className={`${TH} text-right`}>Differenz</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border-light">
          {stats.map((s) => (
            <tr key={s.season}>
              <th scope="row" className="measured px-4 py-2.5 text-left font-medium text-ink">{s.season}</th>
              <td className="measured px-4 py-2.5 text-right">{fmtInt(s.n)}</td>
              <td className="measured px-4 py-2.5 text-right">{s.share == null ? "" : fmtPct(s.share)}</td>
              <td className="measured hidden px-4 py-2.5 text-right md:table-cell">{fmtNum(s.avgProj)}</td>
              <td className="measured hidden px-4 py-2.5 text-right md:table-cell">{fmtNum(s.avgScore)}</td>
              <td className={`measured px-4 py-2.5 text-right ${tone(s.diff)}`}>{fmtSigned(s.diff)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function ProjectionTabs({ rows }: { rows: ProjRow[] }) {
  const [tab, setTab] = useState<Main>("manager");
  const [filter, setFilter] = useState<Filter>("all");
  const seasons = useMemo(() => [...new Set(rows.map((r) => r.season))].sort((a, b) => b - a), [rows]);
  const filtered = useMemo(() => (filter === "all" ? rows : rows.filter((r) => r.season === filter)), [rows, filter]);

  return (
    <div className="space-y-6">
      <Tabs label="Ansicht" value={tab} onChange={setTab} tabs={[
        { key: "manager", label: "Manager" }, { key: "games", label: "Spiele" }, { key: "seasons", label: "Saisons" },
      ]} />
      {tab !== "seasons" && <div><SeasonFilter seasons={seasons} value={filter} onChange={setFilter} /></div>}
      {tab === "manager" && (
        <>
          <ManagerTable rows={filtered} />
          <p className="text-xs text-text-faint">
            Projektionen von Sleeper ab 2018. Von NFL.com gibt es für 2015 bis 2017 nur einen Teil der Spiele. Bis 2025 gilt Standard-Scoring, ab 2026 Half PPR.
          </p>
        </>
      )}
      {tab === "games" && <Games rows={filtered} />}
      {tab === "seasons" && <SeasonTable rows={rows} />}
    </div>
  );
}
