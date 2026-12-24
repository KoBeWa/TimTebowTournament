"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Achievement, RecordHolder } from "@/lib/trophies";
import { MANAGERS } from "@/lib/constants";
import { isBlunder, isNegativeRecord, achievementLabel } from "@/lib/classifications";
import PageHeader from "@/components/ui/PageHeader";
import Tabs from "@/components/ui/Tabs";
import Helmet from "@/components/manager/Helmet";
import Stars from "@/components/manager/Stars";
import { ChampionCup, Icon, PlaceMedal } from "./icons";

type Tab = "vitrine" | "schrott" | "records";
type Sort = "titles" | "badges" | "junk";

// The last entry leaves for the records browser so the pages feel like one place
const TABS = [
  { key: "vitrine", label: "Vitrine" },
  { key: "schrott", label: "Schrottregal" },
  { key: "records", label: "Rekorde je Manager" },
  { key: "browse", label: "Alle Rekorde" },
] as const;

const SORTS = [
  { key: "titles", label: "Nach Titeln" },
  { key: "badges", label: "Nach Achievements" },
  { key: "junk", label: "Nach Blunders" },
] as const;

const years = (list: Achievement[], key: string) => list.filter((a) => a.achievement_key === key).map((a) => a.season_year).sort();
const kinds = (list: Achievement[]) => new Set(list.map((a) => a.achievement_key)).size;

function summarise(achievements: Achievement[]) {
  return MANAGERS.map((manager) => {
    const own = achievements.filter((a) => a.manager_id === manager);
    const good = own.filter((a) => !isBlunder(a.achievement_key));
    const bad = own.filter((a) => isBlunder(a.achievement_key));
    const top = Object.entries(bad.reduce<Record<string, number>>((m, a) => ({ ...m, [a.achievement_key]: (m[a.achievement_key] ?? 0) + 1 }), {}))
      .filter(([k]) => k !== "the_worst")
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 3);
    return {
      manager, good: good.length, goodKinds: kinds(good), bad: bad.length, badKinds: kinds(bad), total: own.length, top,
      gold: years(own, "champion"), silver: years(own, "runner_up"), bronze: years(own, "third_place"), last: years(own, "the_worst"),
    };
  });
}
type Row = ReturnType<typeof summarise>[number];

const SORTERS: Record<Sort, (a: Row, b: Row) => number> = {
  titles: (a, b) => b.gold.length - a.gold.length || b.silver.length - a.silver.length || b.bronze.length - a.bronze.length || b.good - a.good,
  badges: (a, b) => b.good - a.good,
  junk: (a, b) => b.bad - a.bad,
};

function ShelfName({ row }: { row: Row }) {
  return (
    <Link href={`/trophies/${row.manager}`} className="group flex min-h-11 items-center gap-3">
      <Helmet id={row.manager} size={40} className="[--helmet-mask:var(--color-ink)]" />
      <span className="min-w-0">
        <span className="section-title block underline-offset-4 group-hover:underline">{row.manager}</span>
        <span className="flex h-3.5"><Stars n={row.gold.length} size={12} /></span>
      </span>
    </Link>
  );
}

// The glass cabinet: one shelf per manager, everything that was won standing on it
function Cabinet({ rows }: { rows: Row[] }) {
  return (
    <ul className="turf -mx-4 px-4 py-2 [--bronze-metal:color-mix(in_oklab,var(--color-bronze)_45%,#ffb27a)] [--detail:var(--color-turf)] [--silver-metal:var(--color-chalk-2)] sm:mx-0 sm:px-8 sm:py-4">
      {rows.map((r) => (
        <li key={r.manager} className="grid gap-x-8 gap-y-2 py-4 lg:grid-cols-[11rem_1fr_17rem] lg:items-end">
          <div className="lg:pb-1"><ShelfName row={r} /></div>
          <div className="flex min-h-[4.75rem] flex-wrap items-end gap-x-2 gap-y-2 border-b-[5px] border-chalk px-1">
            {r.gold.map((y) => <ChampionCup key={y} year={y} size={48} />)}
            {r.silver.map((y) => <PlaceMedal key={`s${y}`} place={2} year={y} />)}
            {r.bronze.map((y) => <PlaceMedal key={`b${y}`} place={3} year={y} />)}
            {r.gold.length + r.silver.length + r.bronze.length === 0 && <p className="pb-3 text-sm text-muted">Noch nichts im Regal.</p>}
          </div>
          <dl className="grid grid-cols-3 gap-x-4 text-sm lg:pb-0.5">
            {([["Achievements", r.good, `in ${r.goodKinds} Arten`], ["Blunders", r.bad, `in ${r.badKinds} Arten`], ["Gesamt", r.total, "Badges"]] as const).map(([label, n, sub]) => (
              <div key={label}>
                <dt className="text-xs text-muted">{label}</dt>
                <dd className="score text-2xl">{n}</dd>
                <dd className="text-xs text-muted">{sub}</dd>
              </div>
            ))}
          </dl>
        </li>
      ))}
    </ul>
  );
}

// The other cabinet: a can for every last place, then the favourite mishaps
function JunkShelf({ rows }: { rows: Row[] }) {
  return (
    <ul className="grid gap-x-10 border-t-2 border-ink md:grid-cols-2">
      {rows.map((r) => (
        <li key={r.manager} className="border-b border-rule py-4">
          <div className="flex items-center justify-between gap-4">
            <ShelfName row={r} />
            <p className="text-right text-sm text-muted">
              <span className="score block text-2xl text-ink">{r.bad}</span>Blunders in {r.badKinds} Arten
            </p>
          </div>
          <div className="mt-2 flex min-h-14 flex-wrap items-end gap-3 border-b-[5px] border-rule-2 px-1">
            {r.last.map((y) => (
              <span key={y} className="flex flex-col items-center" role="img" aria-label={`Letzter Platz ${y}`}>
                <Icon name="trash" size={30} className="text-bad [--detail:var(--color-paper)]" />
                <span aria-hidden className="text-xs tabular-nums text-muted">{y}</span>
              </span>
            ))}
            {r.last.length === 0 && <p className="pb-2 text-sm text-muted">Nie Letzter gewesen.</p>}
          </div>
          <ul className="mt-2 text-sm">
            {r.top.map(([key, n]) => (
              <li key={key} className="flex justify-between gap-4 py-0.5"><span>{achievementLabel(key)}</span><span className="tabular-nums text-muted">{n}-mal</span></li>
            ))}
          </ul>
        </li>
      ))}
    </ul>
  );
}

// Who holds how many records: the good ones to the right of the line, the bad ones to the left
function RecordCount({ records }: { records: RecordHolder[] }) {
  const rows = MANAGERS.map((manager) => {
    const own = new Set(records.filter((r) => r.manager_id === manager).map((r) => r.record_key));
    const negative = [...own].filter(isNegativeRecord).length;
    return { manager, positive: own.size - negative, negative, total: own.size };
  }).sort((a, b) => b.positive - a.positive);
  const max = Math.max(1, ...rows.flatMap((r) => [r.positive, r.negative]));
  const total = new Set(records.map((r) => r.record_key)).size;

  return (
    <section>
      <div className="grid grid-cols-[6.5rem_1fr_3rem] items-end gap-x-3 border-b-2 border-ink pb-2 text-xs text-muted sm:grid-cols-[10rem_1fr_5rem]">
        <span>Manager</span>
        <span className="grid grid-cols-2"><span className="pr-2 text-right">Schlechte Rekorde</span><span className="pl-2">Gute Rekorde</span></span>
        <span className="text-right">Gesamt</span>
      </div>
      <ul>
        {rows.map((r) => (
          <li key={r.manager} className="border-b border-rule">
            <Link href={`/trophies/records?holder=${r.manager}`} className="grid min-h-14 grid-cols-[6.5rem_1fr_3rem] items-center gap-x-3 hover:bg-surface-2 sm:grid-cols-[10rem_1fr_5rem]"
              aria-label={`${r.manager}: ${r.positive} gute und ${r.negative} schlechte Rekorde, zur Liste`}>
              <span className="flex items-center gap-2 font-semibold"><Helmet id={r.manager} size={24} />{r.manager}</span>
              <span className="grid grid-cols-2 items-center">
                <span className="flex items-center justify-end gap-2 border-r-2 border-ink py-2">
                  <span className="text-sm tabular-nums text-bad">{r.negative}</span>
                  <span className="h-4 bg-bad" style={{ width: `${(r.negative / max) * 72}%` }} />
                </span>
                <span className="flex items-center gap-2 py-2">
                  <span className="h-4 bg-ok" style={{ width: `${(r.positive / max) * 72}%` }} />
                  <span className="text-sm tabular-nums text-ok">{r.positive}</span>
                </span>
              </span>
              <span className="score text-right text-xl">{r.total}</span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-muted">Ein Tipp auf einen Manager zeigt seine Rekorde.</p>
      <Link href="/trophies/records" className="more">Alle {total} Rekorde durchsuchen</Link>
    </section>
  );
}

export default function TrophyRoom({ achievements, records }: { achievements: Achievement[]; records: RecordHolder[] }) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("vitrine");
  const [sort, setSort] = useState<Sort>("titles");
  const rows = summarise(achievements);

  return (
    <div>
      <PageHeader title="Trophy Room" description={
        tab === "schrott" ? "Was niemand in seiner Vitrine haben will: letzte Plätze, Klatschen und verpatzte Drafts."
          : "Pokale für die Champions, Medaillen für Platz 2 und 3. Wer hat was im Regal?"} />

      <Tabs tabs={TABS} value={tab} label="Bereich"
        onChange={(k) => { if (k === "browse") router.push("/trophies/records"); else setTab(k); }} />

      <div className="mt-6 space-y-5">
        {tab === "vitrine" && (
          <>
            <Tabs size="sm" tabs={SORTS} value={sort} onChange={setSort} label="Reihenfolge" />
            <Cabinet rows={[...rows].sort(SORTERS[sort])} />
            <p className="max-w-[62ch] text-sm text-muted">Ein Tipp auf einen Namen öffnet sein Regal mit allen Badges, was sie bedeuten und wann sie kamen.</p>
          </>
        )}
        {tab === "schrott" && <JunkShelf rows={[...rows].sort(SORTERS.junk)} />}
        {tab === "records" && <RecordCount records={records} />}
      </div>
    </div>
  );
}
