"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Helmet from "@/components/manager/Helmet";
import ManagerName from "@/components/ui/ManagerName";
import { MANAGERS, MANAGER_COLORS, type ManagerId } from "@/lib/constants";
import { fmtNum, fmtSigned } from "@/lib/format";
import {
  benchStats, overallAverage, record, recordGames, resultOf, rivalryKillers, scoring,
  sideSwitchers, streaks, topPerformances,
  type H2HMatchup, type LineupRow, type PairRecord,
} from "./stats";
import { loadPlayerKeys } from "./data";

export type PairData = { m1: ManagerId; m2: ManagerId; matchups: H2HMatchup[]; lineups: LineupRow[] };

const fmt = (n: number) => fmtNum(n);
const when = (m: { season_year: number; week: number }) => `${m.season_year}, Woche ${m.week}`;
const gameHref = (m: H2HMatchup, a: string, b: string) => `/gamecenter/${m.season_year}/${m.week}?a=${a}&b=${b}`;

/* ---------- Übersicht: the drive chart and the facts ---------- */

const SHOWN = 10;

/** One bar per meeting, from the middle to the winner's side; its length is the margin. */
function DriveChart({ data: { m1, m2, matchups } }: { data: PairData }) {
  const [all, setAll] = useState(false);
  const max = Math.max(...matchups.map((m) => Math.abs(m.myScore - m.theirScore)), 1);
  const games = [...matchups].reverse();
  return (
    <section>
      <h2 className="section-title">Jedes Duell</h2>
      <p className="mt-2 max-w-[62ch] text-muted">Der Balken läuft zur Seite des Siegers, je länger, desto deutlicher. Neuestes zuerst, jedes Spiel führt ins Gamecenter.</p>
      <div className="mt-4 grid grid-cols-2 border-b-2 border-ink pb-2 md:grid-cols-[11rem_1fr_11rem] md:gap-4">
        <span className="hidden md:block" />
        <div className="col-span-2 grid grid-cols-2 md:col-span-1">
          <ManagerName id={m1} size={26} className="justify-self-start font-bold" />
          <ManagerName id={m2} size={26} flip className="justify-self-end font-bold" />
        </div>
      </div>
      <ol>
        {games.slice(0, all ? games.length : SHOWN).map((m) => {
          const r = resultOf(m);
          const margin = Math.abs(m.myScore - m.theirScore);
          const width = `${(margin / max) * 50}%`;
          const winner = r === "me" ? m1 : m2;
          return (
            <li key={`${m.season_year}-${m.week}`} className="border-b border-rule">
              <Link href={gameHref(m, m1, m2)} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 py-2 hover:bg-surface-2 md:grid-cols-[11rem_1fr_11rem]"
                aria-label={`${when(m)}${m.is_playoff ? ", Playoffs" : ""}: ${m1} ${fmt(m.myScore)}, ${m2} ${fmt(m.theirScore)}`}>
                <span className="text-sm">
                  <span className="tabular-nums">{when(m)}</span>
                  {m.is_playoff && <span className="chip ml-2 bg-ink text-paper">Playoffs</span>}
                </span>
                <span className="text-right text-sm tabular-nums md:order-3">
                  <span className={r === "me" ? "font-bold" : "text-muted"}>{fmt(m.myScore)}</span>
                  <span className="text-muted"> zu </span>
                  <span className={r === "them" ? "font-bold" : "text-muted"}>{fmt(m.theirScore)}</span>
                </span>
                <span aria-hidden className="relative col-span-2 block h-6 md:order-2 md:col-span-1">
                  <span className="absolute inset-y-[-0.25rem] left-1/2 w-0.5 -translate-x-1/2 bg-rule-2" />
                  {r === "tie" ? (
                    <span className="absolute left-1/2 top-1/2 size-4 -translate-x-1/2 -translate-y-1/2 rotate-45 bg-ink" />
                  ) : (
                    <>
                      <span className={`absolute inset-y-0.5 ${m.is_playoff ? "border-2 border-ink" : ""}`}
                        style={{ width, background: MANAGER_COLORS[winner], ...(r === "me" ? { right: "50%" } : { left: "50%" }) }} />
                      <span className="absolute top-1/2 -translate-y-1/2 px-1.5 text-xs tabular-nums text-muted" style={r === "me" ? { left: "50%" } : { right: "50%" }}>{fmtSigned(margin)}</span>
                    </>
                  )}
                </span>
              </Link>
            </li>
          );
        })}
      </ol>
      {games.length > SHOWN && (
        <div className="mt-4 flex justify-center">
          <button type="button" className="btn" aria-expanded={all} onClick={() => setAll(!all)}>{all ? "Weniger zeigen" : `Alle ${games.length} Duelle zeigen`}</button>
        </div>
      )}
    </section>
  );
}

function CompareRow({ label, a, b, aWins, bWins, hint }: { label: string; a: string; b: string; aWins?: boolean; bWins?: boolean; hint?: string }) {
  return (
    <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 border-b border-rule py-3">
      <span className={`score text-2xl sm:text-3xl ${aWins === false && bWins ? "text-muted" : ""}`}>{a}</span>
      <span className="max-w-44 text-center text-sm text-muted sm:max-w-none">{label}{hint && <span className="block text-xs">{hint}</span>}</span>
      <span className={`score text-right text-2xl sm:text-3xl ${bWins === false && aWins ? "text-muted" : ""}`}>{b}</span>
    </div>
  );
}

export function Overview({ data, pairs }: { data: PairData; pairs: PairRecord[] }) {
  const { m1, m2, matchups, lineups } = data;
  const sc = scoring(matchups);
  const st = streaks(matchups);
  const games = recordGames(matchups)!;
  const bench1 = benchStats(lineups, m1), bench2 = benchStats(lineups, m2);
  const cmp = (x: number, y: number) => ({ aWins: x > y, bWins: y > x });
  const records: [string, H2HMatchup | null][] = [
    [`Höchster Sieg ${m1}`, games.biggestMe],
    [`Höchster Sieg ${m2}`, games.biggestThem],
    ["Knappstes Spiel", games.closest],
    ["Meiste Punkte zusammen", games.highest],
    ["Wenigste Punkte zusammen", games.lowest],
  ];

  return (
    <div className="space-y-14 sm:space-y-20">
      <DriveChart data={data} />

      <section>
        <h2 className="section-title mb-3">Die Zahlen der Rivalität</h2>
        <div className="border-t-2 border-ink">
          <CompareRow label="Ø Punkte" a={fmt(sc.avgMe)} b={fmt(sc.avgThem)} {...cmp(sc.avgMe, sc.avgThem)} />
          <CompareRow label="Ø gegen eigenen Schnitt" hint="Duell minus Karriere" a={fmtSigned(sc.avgMe - overallAverage(pairs, m1))} b={fmtSigned(sc.avgThem - overallAverage(pairs, m2))} />
          <CompareRow label="Höchster Score" a={fmt(sc.maxMe)} b={fmt(sc.maxThem)} {...cmp(sc.maxMe, sc.maxThem)} />
          <CompareRow label="Längste Siegesserie" a={`${st.longest.me}`} b={`${st.longest.them}`} {...cmp(st.longest.me, st.longest.them)} />
          <CompareRow label="Bankpunkte gesamt" hint="auf der Bank liegen geblieben" a={fmt(bench1.total)} b={fmt(bench2.total)} />
        </div>
        <p className="mt-3 text-muted">
          Im Schnitt trennen die beiden <b className="tabular-nums text-ink">{fmt(sc.avgMargin)}</b> Punkte.
          {st.current.side && st.current.side !== "tie" && (
            <> Aktuelle Serie: <b className="text-ink">{st.current.side === "me" ? m1 : m2}</b> mit {st.current.length} Sieg{st.current.length > 1 ? "en" : ""} in Folge.</>
          )}
        </p>
      </section>

      <section>
        <h2 className="section-title mb-3">Rekordspiele</h2>
        <ul className="border-t-2 border-ink">
          {records.map(([title, m]) => m && (
            <li key={title} className="border-b border-rule">
              <Link href={gameHref(m, m1, m2)} className="grid grid-cols-[1fr_auto] items-center gap-x-4 py-3 hover:bg-surface-2">
                <span>
                  <span className="block font-bold">{title}</span>
                  <span className="block text-sm text-muted">{when(m)}{m.is_playoff ? ", Playoffs" : ""}, Abstand {fmt(Math.abs(m.myScore - m.theirScore))}</span>
                </span>
                <span className="score whitespace-nowrap text-xl sm:text-2xl">
                  <span className={resultOf(m) === "me" ? "" : "text-muted"}>{fmt(m.myScore)}</span>
                  <span className="px-1.5 text-sm font-medium text-muted">zu</span>
                  <span className={resultOf(m) === "them" ? "" : "text-muted"}>{fmt(m.theirScore)}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}

/* ---------- Saisons ---------- */

export function Seasons({ data: { m1, m2, matchups } }: { data: PairData }) {
  const bySeason = matchups.reduce((acc, m) => {
    (acc[m.season_year] ??= []).push(m);
    return acc;
  }, {} as Record<number, H2HMatchup[]>);
  const seasons = Object.keys(bySeason).map(Number).sort((a, b) => b - a);
  const most = Math.max(...seasons.map((s) => Math.max(record(bySeason[s]).wins, record(bySeason[s]).losses)), 1);

  return (
    <section>
      <h2 className="section-title">Bilanz pro Saison</h2>
      <p className="mt-2 max-w-[62ch] text-muted">Jeder Block ist ein Sieg: {m1} nach links, {m2} nach rechts. Darunter die Ergebnisse, {m1} zuerst.</p>
      <ol className="mt-4 border-t-2 border-ink">
        {seasons.map((s) => {
          const r = record(bySeason[s]);
          const blocks = (n: number, id: string) => Array.from({ length: n }, (_, i) => <span key={i} className="h-6" style={{ width: `${100 / most}%`, background: MANAGER_COLORS[id] }} />);
          return (
            <li key={s} className="border-b border-rule py-3">
              <div className="flex items-center gap-3">
                <span className="score w-14 shrink-0 text-xl">{s}</span>
                <span aria-hidden className="flex flex-1 flex-row-reverse gap-0.5">{blocks(r.wins, m1)}</span>
                <span aria-hidden className="h-8 w-0.5 bg-ink" />
                <span aria-hidden className="flex flex-1 gap-0.5">{blocks(r.losses, m2)}</span>
                <span className="score w-16 shrink-0 text-right text-xl" aria-label={`${m1} ${r.wins} Siege, ${m2} ${r.losses} Siege${r.ties ? `, ${r.ties} unentschieden` : ""}`}>
                  {r.wins}-{r.losses}{r.ties ? `-${r.ties}` : ""}
                </span>
              </div>
              <ul className="mt-2 grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {bySeason[s].map((m) => {
                  const res = resultOf(m);
                  return (
                    <li key={m.week}>
                      <Link href={gameHref(m, m1, m2)} className="flex min-h-11 items-center gap-2 border border-rule bg-paper-2 px-2 py-1 hover:border-ink">
                        {res === "tie" ? <span className="score w-6 text-center">U</span> : <Helmet id={res === "me" ? m1 : m2} size={24} title={`Sieg ${res === "me" ? m1 : m2}`} />}
                        <span className="min-w-0 text-sm tabular-nums leading-tight">
                          <span className="block text-xs text-muted">Woche {m.week}{m.is_playoff ? ", Playoffs" : ""}</span>
                          <span className="whitespace-nowrap">{fmt(m.myScore)} zu {fmt(m.theirScore)}</span>
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

/* ---------- Spieler ---------- */

function PlayerLink({ name, keys }: { name: string; keys: Record<string, string> }) {
  return keys[name]
    ? <Link href={`/players/${encodeURIComponent(keys[name])}`} className="font-bold underline-offset-4 hover:underline">{name}</Link>
    : <span className="font-bold">{name}</span>;
}

function PlayerRows({ title, rows }: { title: string; rows: { key: string; lead?: React.ReactNode; name: React.ReactNode; sub: string; value: string }[] }) {
  return (
    <section>
      <h3 className="mb-2 text-base font-bold">{title}</h3>
      <ol className="border-t-2 border-ink">
        {rows.map((r, i) => (
          <li key={r.key} className="flex min-h-14 items-center gap-3 border-b border-rule py-2">
            {r.lead ?? <span className="w-4 shrink-0 text-sm tabular-nums text-muted">{i + 1}</span>}
            <span className="min-w-0 flex-1">
              <span className="block">{r.name}</span>
              <span className="block text-sm text-muted">{r.sub}</span>
            </span>
            <span className="score shrink-0 text-xl">{r.value}</span>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function Players({ data: { m1, m2, lineups } }: { data: PairData }) {
  // Links to the player pages arrive after the lists; without them the names are plain text
  const [keys, setKeys] = useState<Record<string, string>>({});
  useEffect(() => {
    let cancelled = false;
    loadPlayerKeys(lineups).then((k) => { if (!cancelled) setKeys(k); }).catch(() => {});
    return () => { cancelled = true; };
  }, [lineups]);
  const top = topPerformances(lineups);
  const switchers = sideSwitchers(lineups, m1, m2);
  const bench = [{ m: m1, b: benchStats(lineups, m1).best }, { m: m2, b: benchStats(lineups, m2).best }];
  const [allSwitchers, setAllSwitchers] = useState(false);

  return (
    <div className="space-y-12">
      <h2 className="section-title">Besondere Spieler</h2>
      <div className="grid gap-x-10 gap-y-10 lg:grid-cols-3">
        <PlayerRows title="Die besten Einzelleistungen" rows={top.map((p) => ({
          key: `${p.player}-${p.season_year}-${p.week}`, name: <PlayerLink name={p.player} keys={keys} />, sub: `${p.manager}, ${when(p)}`, value: fmt(p.points),
        }))} />
        {[m1, m2].map((m) => (
          <PlayerRows key={m} title={`Rivalen-Killer von ${m}`} rows={rivalryKillers(lineups, m).map((p) => ({
            key: p.player, name: <PlayerLink name={p.player} keys={keys} />, sub: `${p.games} Spiele, Ø ${fmt(p.points / p.games)}, bestes ${fmt(p.best)}`, value: fmt(p.points),
          }))} />
        ))}
      </div>
      <div className="grid gap-x-10 gap-y-10 lg:grid-cols-2">
        <PlayerRows title="Bester Bankdrücker" rows={bench.flatMap(({ m, b }) => b ? [{
          key: m, lead: <Helmet id={m} size={28} />, name: <PlayerLink name={b.player_name} keys={keys} />, sub: `auf der Bank von ${m}, ${when(b)}`, value: fmt(b.points),
        }] : [])} />
        <section>
          <h3 className="mb-2 text-base font-bold">Seitenwechsler</h3>
          <div className="border-t-2 border-ink pt-3">
            <p className="text-muted">
              {switchers.length === 0 ? "Kein Spieler hat in diesem Duell für beide Seiten gestartet."
                : switchers.length === 1 ? "Ein Spieler hat in diesem Duell schon für beide gestartet."
                : `${switchers.length} Spieler haben in diesem Duell schon für beide gestartet.`}
            </p>
            <ul className="mt-3 flex flex-wrap gap-x-4">
              {switchers.slice(0, allSwitchers ? switchers.length : 12).map((p) => <li key={p} className="flex min-h-11 items-center text-sm"><PlayerLink name={p} keys={keys} /></li>)}
            </ul>
            {switchers.length > 12 && (
              <button type="button" className="more" aria-expanded={allSwitchers} onClick={() => setAllSwitchers(!allSwitchers)}>
                {allSwitchers ? "Weniger zeigen" : `${switchers.length - 12} weitere zeigen`}
              </button>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

/* ---------- Liga-Matrix ---------- */

// Five steps from "owns them" to "is owned"; the record is written in the cell, colour only repeats it
function heat(pct: number) {
  if (pct >= 0.6) return "bg-ok text-paper";
  if (pct > 0.5) return "bg-ok-soft text-ink";
  if (pct === 0.5) return "bg-paper-3 text-ink";
  if (pct > 0.4) return "bg-bad-soft text-ink";
  return "bg-bad text-paper";
}

export function Matrix({ pairs, m1, m2, onSelect }: { pairs: PairRecord[]; m1: string; m2: string; onSelect: (a: ManagerId, b: ManagerId) => void }) {
  const get = (a: string, b: string) => pairs.find((p) => p.manager_id === a && p.opponent_id === b);
  return (
    <section>
      <h2 className="section-title">Liga-Matrix</h2>
      <p className="mt-2 max-w-[62ch] text-muted">Bilanz der Zeile gegen die Spalte, seit 2015. Grün führt, Rot liegt hinten. Ein Feld antippen öffnet das Duell.</p>
      <div className="cell mt-4 overflow-x-auto">
        <table className="w-full min-w-[29rem] table-fixed border-separate border-spacing-0.5">
          <thead>
            <tr>
              <th className="sticky left-0 z-10 w-11 bg-paper-2 sm:w-32"><span className="sr-only">Manager</span></th>
              {MANAGERS.map((c) => (
                <th key={c} scope="col" className="pb-1 pt-2 text-xs">
                  <Helmet id={c} size={24} className="mx-auto" />
                  <span className="mt-0.5 block font-semibold text-ink [font-stretch:75%] sm:[font-stretch:100%]">{c}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {MANAGERS.map((r) => (
              <tr key={r} className="hover:!bg-transparent">
                <th scope="row" className="sticky left-0 z-10 bg-paper-2 text-left">
                  <span className="flex items-center justify-center gap-2 sm:justify-start sm:pl-3">
                    <Helmet id={r} size={24} />
                    <span className="sr-only sm:not-sr-only sm:text-sm sm:font-bold sm:text-ink">{r}</span>
                  </span>
                </th>
                {MANAGERS.map((c) => {
                  const p = r === c ? undefined : get(r, c);
                  if (!p || !p.total_games) return <td key={c} className="!p-0 text-center text-muted">{r === c ? <span className="sr-only">selbst</span> : "nie"}</td>;
                  const selected = r === m1 && c === m2;
                  const value = `${p.wins}-${p.losses}${p.ties ? `-${p.ties}` : ""}`;
                  return (
                    <td key={c} className="!p-0">
                      <button type="button" onClick={() => onSelect(r, c)} aria-current={selected || undefined} aria-label={`${r} gegen ${c}: ${value}`}
                        className={`score flex h-12 w-full whitespace-nowrap items-center justify-center text-sm hover:outline-2 hover:outline-ink sm:h-16 sm:text-2xl ${heat((p.wins + p.ties / 2) / p.total_games)} ${selected ? "outline-4 -outline-offset-4 outline-accent" : ""}`}>
                        {value}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
