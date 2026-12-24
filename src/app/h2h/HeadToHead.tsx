"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { MANAGERS, type ManagerId } from "@/lib/constants";
import PageHeader from "@/components/ui/PageHeader";
import Tabs from "@/components/ui/Tabs";
import Field from "@/components/field/Field";
import Helmet from "@/components/manager/Helmet";
import Stars from "@/components/manager/Stars";
import { fmtInt, fmtNum, fmtPct } from "@/lib/format";
import { loadPair, loadPairs } from "./data";
import { record, resultOf, type PairRecord } from "./stats";
import { Matrix, Overview, Players, Seasons, type PairData } from "./views";

const TABS = [
  { key: "overview", label: "Übersicht" },
  { key: "seasons", label: "Saisons" },
  { key: "players", label: "Spieler" },
  { key: "matrix", label: "Liga-Matrix" },
] as const;
type Tab = (typeof TABS)[number]["key"];

export type InitialH2H = Omit<PairData, "m1" | "m2"> & { m1: ManagerId; m2: ManagerId; pairs: PairRecord[] };
type Pair = [ManagerId, ManagerId];

const isManager = (v: string | null): v is ManagerId => !!v && (MANAGERS as readonly string[]).includes(v);

/** Reads ?a=&b= without keeping the rest of the page out of the static HTML */
function UrlPair({ fallback, onPair }: { fallback: Pair; onPair: (p: Pair) => void }) {
  const params = useSearchParams();
  const a = params.get("a"), b = params.get("b");
  useEffect(() => {
    let pair = fallback;
    if (isManager(a) || isManager(b)) {
      const first = isManager(a) ? a : fallback.find((m) => m !== b)!;
      const second = isManager(b) && b !== first ? b : [...fallback].reverse().find((m) => m !== first)!;
      pair = [first, second];
    }
    onPair(pair);
    // an address that names something else than what is shown is corrected
    if ((a !== null || b !== null) && (a !== pair[0] || b !== pair[1])) {
      window.history.replaceState(null, "", `?a=${pair[0]}&b=${pair[1]}`);
    }
  }, [a, b, fallback, onPair]);
  return null;
}

function Roster({ label, value, onPick }: { label: string; value: ManagerId; onPick: (m: ManagerId) => void }) {
  return (
    <div role="group" aria-label={label} className="min-w-0">
      <div className="mb-1 text-sm text-muted">{label}</div>
      <div className="grid grid-cols-8 border-b border-rule-2">
        {MANAGERS.map((m) => (
          <button key={m} type="button" aria-pressed={value === m} onClick={() => onPick(m)}
            className={`flex min-h-14 min-w-0 flex-col items-center justify-center gap-0.5 border-b-4 hover:bg-surface-2 ${value === m ? "border-accent font-bold text-ink" : "border-transparent text-muted"}`}>
            <Helmet id={m} size={28} />
            <span className="text-2xs [font-stretch:75%] sm:text-xs sm:[font-stretch:100%]">{m}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

export default function HeadToHead({ initial, titles }: { initial: InitialH2H; titles: Record<string, number> }) {
  const fallback = useMemo<Pair>(() => [initial.m1, initial.m2], [initial]);
  const [choice, setChoice] = useState<Pair>(fallback);
  const [data, setData] = useState<PairData>(initial);
  const [pairs, setPairs] = useState(initial.pairs);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [tab, setTab] = useState<Tab>("overview");
  const cache = useRef(new Map<string, PairData>([[`${initial.m1}|${initial.m2}`, initial]]));
  const [m1, m2] = choice;
  const pending = data.m1 !== m1 || data.m2 !== m2;

  const onPair = useCallback((p: Pair) => {
    setError(false);
    setChoice((old) => (old[0] === p[0] && old[1] === p[1] ? old : p));
  }, []);

  useEffect(() => {
    const key = `${m1}|${m2}`;
    let cancelled = false;
    const hit = cache.current.get(key);
    (hit ? Promise.resolve(hit) : loadPair(m1, m2).then((d) => ({ m1, m2, ...d })))
      .then((d) => {
        if (cancelled) return;
        cache.current.set(key, d);
        setData(d);
      })
      .catch(() => { if (!cancelled) setError(true); });
    return () => { cancelled = true; };
  }, [m1, m2, attempt]);

  // The league matrix came with the page; it is only reloaded after a failure
  const retry = () => {
    setError(false);
    setAttempt((n) => n + 1);
    loadPairs().then(setPairs).catch(() => setError(true));
  };

  // Choosing the manager who already stands on the other side swaps the two
  const select = (a: ManagerId, b: ManagerId) => {
    onPair([a, b]);
    window.history.replaceState(null, "", `?a=${a}&b=${b}`);
  };
  const pickLeft = (m: ManagerId) => select(m, m === m2 ? m1 : m2);
  const pickRight = (m: ManagerId) => select(m === m1 ? m2 : m1, m);

  const { matchups } = data;
  const a = data.m1, b = data.m2;
  const all = record(matchups);
  const reg = record(matchups.filter((m) => !m.is_playoff));
  const po = record(matchups.filter((m) => m.is_playoff));
  const share = matchups.length ? (all.wins + all.ties / 2) / matchups.length : null;
  const text = (r: { wins: number; losses: number; ties: number }) => `${r.wins}-${r.losses}${r.ties ? `-${r.ties}` : ""}`;
  const verdict = !matchups.length ? `${a} und ${b} haben noch nie gegeneinander gespielt.`
    : all.wins === all.losses ? `Ausgeglichen: ${all.wins} Siege für jeden.`
    : `${all.wins > all.losses ? a : b} führt mit ${Math.max(all.wins, all.losses)} zu ${Math.min(all.wins, all.losses)}.`;

  const side = (id: ManagerId, right?: boolean) => (
    <div className={`flex min-w-0 flex-col gap-1 ${right ? "items-end text-right" : "items-start"}`}>
      <Helmet id={id} flip={right} size={96} className="h-auto w-16 sm:w-24" />
      <span className="h-4"><Stars n={titles[id] ?? 0} size={14} /></span>
      <span className="display-title whitespace-nowrap text-lg sm:text-5xl">{id}</span>
    </div>
  );

  return (
    <div className="space-y-8">
      <Suspense fallback={null}><UrlPair fallback={fallback} onPair={onPair} /></Suspense>
      <PageHeader title="Head to Head" description="Tippe auf zwei Helme und sieh, wem das Feld gehört." />

      <div className="grid gap-x-10 gap-y-3 lg:grid-cols-2">
        <Roster label="Links" value={m1} onPick={pickLeft} />
        <Roster label="Rechts" value={m2} onPick={pickRight} />
      </div>

      {error && (
        <div role="alert" className="cell flex flex-col items-start gap-3 p-4 sm:p-5">
          <p>Der Vergleich {m1} gegen {m2} konnte nicht geladen werden.</p>
          <button type="button" onClick={retry} className="btn">Erneut versuchen</button>
        </div>
      )}

      <div aria-busy={pending && !error} className={`space-y-12 transition-opacity ${pending ? "opacity-50" : ""}`}>
        <section aria-label={`${a} gegen ${b}`}>
          <div className="turf">
            <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-end gap-2 px-3 pb-4 pt-5 sm:gap-6 sm:px-8">
              {side(a)}
              <div className="pb-1 text-center">
                <div className="score whitespace-nowrap text-3xl sm:text-6xl">{matchups.length ? text(all) : "0-0"}</div>
                <div className="mt-2 whitespace-nowrap text-sm text-muted">{fmtInt(matchups.length)} Duelle</div>
              </div>
              {side(b, true)}
            </div>
            <Field key={`${a}|${b}`} a={a} b={b} pos={share === null ? null : share * 100} className="aspect-[9/4] sm:aspect-[3/1]"
              label={share === null ? verdict : `Anteil am direkten Vergleich: ${a} ${fmtNum(share * 100, 0)} Prozent, ${b} ${fmtNum(100 - share * 100, 0)} Prozent. ${verdict}`} />
            <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-3 px-3 py-4 sm:px-8">
              <p className="max-w-[62ch]">
                <span className="font-bold">{verdict}</span>
                {share !== null && <span className="text-muted"> Der Ball zeigt den Anteil: {fmtPct(share, 0)} für {a}.</span>}
              </p>
              <button type="button" className="btn" onClick={() => select(m2, m1)}>Seiten tauschen</button>
            </div>
          </div>
          {matchups.length > 0 && (
            <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-3">
              <div className="border-t-2 border-ink pt-2"><dt className="text-sm text-muted">Regular Season</dt><dd className="score mt-1 text-2xl">{text(reg)}</dd></div>
              <div className="border-t-2 border-ink pt-2"><dt className="text-sm text-muted">Playoffs</dt><dd className="score mt-1 text-2xl">{text(po)}</dd></div>
              <div className="col-span-2 border-t-2 border-ink pt-2 sm:col-span-1">
                <dt className="text-sm text-muted">Die letzten fünf, neuestes zuerst</dt>
                <dd className="mt-1 flex min-h-8 items-center gap-2">
                  {matchups.slice(-5).reverse().map((m) => {
                    const r = resultOf(m);
                    const who = r === "tie" ? "Unentschieden" : r === "me" ? a : b;
                    return (
                      <span key={`${m.season_year}-${m.week}`} title={`${m.season_year}, Woche ${m.week}: ${who}`}>
                        {r === "tie" ? <span aria-label={who} className="score text-lg">U</span> : <Helmet id={who} size={28} title={who} />}
                      </span>
                    );
                  })}
                </dd>
              </div>
            </dl>
          )}
        </section>

        <div>
          <Tabs tabs={TABS} value={tab} onChange={setTab} label="Bereich" />
          <div className="mt-8">
            {tab === "matrix" ? (
              <Matrix pairs={pairs} m1={a} m2={b} onSelect={(x, y) => { select(x, y); setTab("overview"); }} />
            ) : !matchups.length ? (
              <p className="cell p-5">{a} und {b} haben noch nie gegeneinander gespielt. Tippe oben auf einen anderen Helm.</p>
            ) : tab === "overview" ? <Overview key={`${a}|${b}`} data={data} pairs={pairs} />
              : tab === "seasons" ? <Seasons data={data} />
              : <Players data={data} />}
          </div>
        </div>
      </div>
    </div>
  );
}
