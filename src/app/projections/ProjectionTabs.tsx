"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Tabs from "@/components/ui/Tabs";
import ManagerName from "@/components/ui/ManagerName";
import { MANAGER_COLORS } from "@/lib/constants";
import { fmtInt, fmtNum, fmtPct, fmtSigned } from "@/lib/format";

export type ProjRow = {
  season: number; week: number; playoff: boolean; manager: string; opponent: string;
  score: number; oppScore: number; proj: number; oppProj: number;
};

type Main = "manager" | "games" | "seasons";
type Filter = "all" | number;

const TH = "px-3 py-2.5 text-xs font-medium whitespace-nowrap";
const TD = "px-3 py-2.5 text-right tabular-nums whitespace-nowrap";
const STICKY = "sticky left-0 z-[1] bg-paper-2";
const mean = (xs: number[]) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0);
const tone = (v: number) => (Number(v.toFixed(1)) > 0 ? "text-ok" : Number(v.toFixed(1)) < 0 ? "text-bad" : "text-muted");

function SeasonFilter({ seasons, value, onChange }: { seasons: number[]; value: Filter; onChange: (v: Filter) => void }) {
  const tabs = [{ key: "all" as Filter, label: "Alle Saisons" }, ...seasons.map((s) => ({ key: s as Filter, label: String(s) }))];
  return <Tabs size="sm" label="Saison" tabs={tabs} value={value} onChange={onChange} />;
}

// A share on a short field: 100 yards are 100 %, the orange line is the middle
function Lane({ share, color, className = "h-3" }: { share: number | null; color: string; className?: string }) {
  return (
    <span aria-hidden className={`relative block bg-paper-3 ${className}`}>
      <span className="yardlines absolute inset-0 [--yard-line:var(--color-rule-2)]" />
      {share !== null && <span className="absolute inset-y-0 left-0" style={{ width: `${share * 100}%`, background: color }} />}
      <span className="absolute -inset-y-0.5 left-1/2 w-0.5 -translate-x-1/2 bg-accent" />
    </span>
  );
}

type Rec = { w: number; l: number; t: number };
const fmtRec = (r: Rec) => `${r.w}-${r.l}${r.t ? `-${r.t}` : ""}`;
const share = (r: Rec) => (r.w + r.l + r.t ? (r.w + r.t / 2) / (r.w + r.l + r.t) : null);

// How often the side with the higher projection won; games with equal projections or a tie do not count
function favourite(g: ProjRow[]) {
  const decided = g.filter((r) => r.proj !== r.oppProj && r.score !== r.oppScore);
  const hit = decided.filter((r) => (r.proj > r.oppProj) === (r.score > r.oppScore)).length;
  return decided.length ? hit / decided.length : null;
}

function ManagerView({ rows }: { rows: ProjRow[] }) {
  const stats = useMemo(() => {
    const by = new Map<string, ProjRow[]>();
    for (const r of rows) by.set(r.manager, [...(by.get(r.manager) ?? []), r]);
    return [...by.entries()].map(([id, g]) => {
      const rec = (fav: boolean): Rec => {
        const sub = g.filter((r) => (r.proj > r.oppProj) === fav && r.proj !== r.oppProj);
        return { w: sub.filter((r) => r.score > r.oppScore).length, l: sub.filter((r) => r.score < r.oppScore).length, t: sub.filter((r) => r.score === r.oppScore).length };
      };
      const avgScore = mean(g.map((r) => r.score)), avgProj = mean(g.map((r) => r.proj));
      return { id, n: g.length, avgScore, avgProj, diff: avgScore - avgProj, fav: rec(true), dog: rec(false) };
    }).sort((a, b) => b.diff - a.diff);
  }, [rows]);
  const most = Math.max(0.1, ...stats.map((s) => Math.abs(s.diff)));
  const fav = favourite(rows);
  if (rows.length === 0) return <p className="border-t-2 border-ink pt-3 text-muted">In dieser Auswahl gibt es noch keine Spiele.</p>;
  return (
    <div className="space-y-14 sm:space-y-20">
      <section>
        <h2 className="section-title">Wer seine Projektion schlägt</h2>
        <p className="mb-4 mt-2 max-w-[62ch] text-muted">Punkte je Spiel über oder unter der Projektion. Rechts vom Strich war es mehr als erwartet.</p>
        <ul className="border-t-2 border-ink">
          {stats.map((s) => {
            const w = `${(Math.abs(s.diff) / most) * 100}%`;
            return (
              <li key={s.id} className="grid grid-cols-[6.75rem_minmax(0,1fr)_3.5rem] items-center gap-3 border-b border-rule sm:grid-cols-[10rem_minmax(0,1fr)_5rem]">
                <ManagerName id={s.id} size={26} className="min-h-12 font-bold" />
                <span aria-hidden className="grid h-6 grid-cols-2">
                  <span className="flex justify-end border-r-2 border-ink">{s.diff < 0 && <span style={{ width: w, background: MANAGER_COLORS[s.id] }} />}</span>
                  <span className="flex">{s.diff > 0 && <span style={{ width: w, background: MANAGER_COLORS[s.id] }} />}</span>
                </span>
                <span className={`score text-right text-xl ${tone(s.diff)}`}>{fmtSigned(s.diff)}</span>
              </li>
            );
          })}
        </ul>
      </section>

      <section>
        <h2 className="section-title">Favoriten und Außenseiter</h2>
        <p className="mb-4 mt-2 max-w-[62ch] text-muted">
          {fav === null ? "Anteil der Siege, je nachdem wen die Projektion vorne sah." : <>Insgesamt gewinnt der Favorit <span className="font-bold text-ink">{fmtPct(fav)}</span> der Spiele. Darunter die Siege jedes Managers in beiden Rollen.</>}
        </p>
        <div className="grid gap-x-10 gap-y-8 md:grid-cols-2">
          {([["Als Favorit", "fav"], ["Als Außenseiter", "dog"]] as const).map(([title, key]) => (
            <div key={key}>
              <h3 className="border-b-2 border-ink pb-2 text-lg font-bold">{title}</h3>
              <ul>
                {[...stats].sort((a, b) => (share(b[key]) ?? -1) - (share(a[key]) ?? -1)).map((s) => {
                  const p = share(s[key]);
                  return (
                    <li key={s.id} className="grid min-h-12 grid-cols-[6.25rem_minmax(0,1fr)_3rem_3.5rem] items-center gap-3 border-b border-rule text-sm tabular-nums">
                      <ManagerName plain id={s.id} size={22} className="font-bold" />
                      <Lane share={p} color={MANAGER_COLORS[s.id]} />
                      <span className="text-right font-bold">{p === null ? "–" : fmtPct(p, 0)}</span>
                      <span className="text-right text-muted">{fmtRec(s[key])}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="section-title mb-4">Die genauen Werte</h2>
        <div className="cell overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr>
                <th scope="col" className={`${TH} ${STICKY} text-left`}>Manager</th>
                <th scope="col" className={`${TH} text-right`}>Differenz</th>
                <th scope="col" className={`${TH} text-right`}>Punkte</th>
                <th scope="col" className={`${TH} text-right`}>Projektion</th>
                <th scope="col" className={`${TH} text-right`}>Spiele</th>
              </tr>
            </thead>
            <tbody>
              {stats.map((s) => (
                <tr key={s.id} className="border-t border-rule">
                  <th scope="row" className={`${STICKY} px-3 py-2.5 text-left`}><ManagerName id={s.id} className="min-h-9 font-bold text-ink" /></th>
                  <td className={`${TD} ${tone(s.diff)}`}>{fmtSigned(s.diff)}</td>
                  <td className={TD}>{fmtNum(s.avgScore)}</td>
                  <td className={TD}>{fmtNum(s.avgProj)}</td>
                  <td className={TD}>{fmtInt(s.n)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 max-w-[70ch] text-sm text-muted">
          Projektionen von Sleeper ab 2018. Von NFL.com gibt es für 2015 bis 2017 nur einen Teil der Spiele. Bis 2025 gilt Standard-Scoring, ab 2026 Half PPR.
        </p>
      </section>
    </div>
  );
}

type GameKind = "upsets" | "over" | "under";
const KINDS: { key: GameKind; label: string; note: string }[] = [
  { key: "upsets", label: "Überraschungen", note: "Der Sieger galt laut Projektion als Außenseiter. Die große Zahl ist sein Rückstand in der Projektion." },
  { key: "over", label: "Über der Projektion", note: "Die meisten Punkte über dem Erwartungswert." },
  { key: "under", label: "Unter der Projektion", note: "Die meisten Punkte unter dem Erwartungswert." },
];

function Side({ id, score, proj, won }: { id: string; score: number; proj: number; won: boolean }) {
  return (
    <span className="grid grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-3">
      <ManagerName plain id={id} size={24} className={won ? "font-bold" : "text-muted"} />
      <span className="text-right text-sm tabular-nums text-muted"><span className="max-sm:sr-only">Projektion </span><span aria-hidden className="sm:hidden">Proj. </span>{fmtNum(proj)}</span>
      <span className={`score w-16 text-right text-xl ${won ? "" : "text-muted"}`}>{fmtNum(score)}</span>
    </span>
  );
}

function Games({ rows }: { rows: ProjRow[] }) {
  const [kind, setKind] = useState<GameKind>("upsets");
  const upsets = useMemo(() => rows.filter((r) => r.score > r.oppScore && r.proj < r.oppProj)
    .sort((a, b) => (b.oppProj - b.proj) - (a.oppProj - a.proj)).slice(0, 10), [rows]);
  const sorted = useMemo(() => [...rows].sort((a, b) => (b.score - b.proj) - (a.score - a.proj)), [rows]);
  const items = kind === "upsets" ? upsets : kind === "over" ? sorted.slice(0, 10) : sorted.slice(-10).reverse();
  const value = (r: ProjRow) => (kind === "upsets" ? r.oppProj - r.proj : r.score - r.proj);
  const most = Math.max(0.1, ...items.map((r) => Math.abs(value(r))));
  return (
    <section>
      <Tabs label="Art der Spiele" tabs={KINDS} value={kind} onChange={setKind} />
      <p className="mb-4 mt-3 max-w-[62ch] text-muted">{KINDS.find((k) => k.key === kind)!.note}</p>
      {items.length === 0
        ? <p className="border-t-2 border-ink pt-3 text-muted">In dieser Auswahl gibt es noch keine solchen Spiele.</p>
        : (
          <ol className="grid gap-x-10 border-t-2 border-ink lg:grid-cols-2">
            {items.map((r) => (
              <li key={`${r.season}-${r.week}-${r.manager}`} className="border-b border-rule">
                <Link href={`/gamecenter/${r.season}/${r.week}?a=${r.manager}&b=${r.opponent}`} className="block py-3 hover:bg-surface-2">
                  <span className="mb-2 flex items-end justify-between gap-3">
                    <span className="text-sm text-muted">{r.season}, Woche {r.week}{r.playoff ? ", Playoffs" : ""}</span>
                    <span className={`score text-2xl ${kind === "over" ? "text-ok" : kind === "under" ? "text-bad" : ""}`}>
                      {kind === "upsets" ? fmtNum(value(r)) : fmtSigned(value(r))}
                    </span>
                  </span>
                  <span aria-hidden className="mb-2 block h-1.5 bg-paper-3">
                    <span className="block h-full" style={{ width: `${(Math.abs(value(r)) / most) * 100}%`, background: MANAGER_COLORS[r.manager] }} />
                  </span>
                  <Side id={r.manager} score={r.score} proj={r.proj} won={r.score > r.oppScore} />
                  <Side id={r.opponent} score={r.oppScore} proj={r.oppProj} won={r.oppScore > r.score} />
                </Link>
              </li>
            ))}
          </ol>
        )}
    </section>
  );
}

function Seasons({ rows }: { rows: ProjRow[] }) {
  const stats = useMemo(() => {
    const by = new Map<number, ProjRow[]>();
    for (const r of rows) by.set(r.season, [...(by.get(r.season) ?? []), r]);
    return [...by.entries()].sort((a, b) => b[0] - a[0]).map(([season, g]) => {
      const avgScore = mean(g.map((r) => r.score)), avgProj = mean(g.map((r) => r.proj));
      // One row per manager and game: count each pairing once.
      const games = new Set(g.map((r) => `${r.week}:${[r.manager, r.opponent].sort().join("|")}`)).size;
      return { season, n: games, share: favourite(g), avgScore, avgProj, diff: avgScore - avgProj };
    });
  }, [rows]);
  return (
    <section>
      <h2 className="section-title">Wie oft der Favorit gewinnt</h2>
      <p className="mb-4 mt-2 max-w-[62ch] text-muted">Über die Mitte hinaus heißt: öfter als beim Münzwurf.</p>
      <div className="cell overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr>
              <th scope="col" className={`${TH} ${STICKY} text-left`}>Saison</th>
              <th scope="col" className={`${TH} w-[45%] min-w-[11rem] text-left`}>Favorit gewinnt</th>
              <th scope="col" className={`${TH} text-right`}>Spiele</th>
              <th scope="col" className={`${TH} text-right`}>Projektion</th>
              <th scope="col" className={`${TH} text-right`}>Punkte</th>
              <th scope="col" className={`${TH} text-right`}>Differenz</th>
            </tr>
          </thead>
          <tbody>
            {stats.map((s) => (
              <tr key={s.season} className="border-t border-rule">
                <th scope="row" className={`${STICKY} score px-3 py-3 text-left text-lg`}>{s.season}</th>
                <td className="px-3 py-3">
                  <span className="flex items-center gap-3">
                    <Lane share={s.share} color="var(--color-cool)" className="h-4 flex-1" />
                    <span className="w-14 text-right font-bold tabular-nums">{s.share === null ? "–" : fmtPct(s.share)}</span>
                  </span>
                </td>
                <td className={TD}>{fmtInt(s.n)}</td>
                <td className={TD}>{fmtNum(s.avgProj)}</td>
                <td className={TD}>{fmtNum(s.avgScore)}</td>
                <td className={`${TD} ${tone(s.diff)}`}>{fmtSigned(s.diff)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default function ProjectionTabs({ rows }: { rows: ProjRow[] }) {
  const [tab, setTab] = useState<Main>("manager");
  const [filter, setFilter] = useState<Filter>("all");
  const seasons = useMemo(() => [...new Set(rows.map((r) => r.season))].sort((a, b) => b - a), [rows]);
  const filtered = useMemo(() => (filter === "all" ? rows : rows.filter((r) => r.season === filter)), [rows, filter]);

  return (
    <div>
      <Tabs label="Ansicht" value={tab} onChange={setTab} tabs={[
        { key: "manager", label: "Manager" }, { key: "games", label: "Spiele" }, { key: "seasons", label: "Saisons" },
      ]} />
      {tab !== "seasons" && <div className="mt-3"><SeasonFilter seasons={seasons} value={filter} onChange={setFilter} /></div>}
      <div className="mt-8">
        {tab === "manager" && <ManagerView rows={filtered} />}
        {tab === "games" && <Games rows={filtered} />}
        {tab === "seasons" && <Seasons rows={rows} />}
      </div>
    </div>
  );
}
