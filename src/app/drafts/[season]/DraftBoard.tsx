"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import Tabs from "@/components/ui/Tabs";
import Helmet from "@/components/manager/Helmet";
import ManagerName from "@/components/ui/ManagerName";
import PlayerAvatar from "@/components/PlayerAvatar";
import { MANAGERS } from "@/lib/constants";
import { fmtNum, fmtSigned } from "@/lib/format";
import { nameParts, pickLabel, sign, toneOf, TONE_TEXT, TONE_TILE } from "../shared";

export type BoardPick = {
  round: number; overall_pick: number; player_name: string; position: string; manager_id: string;
  vorp: number | null; grade4: number | null; actual_pts: number | null;
  /** the grade points this pick slot promises (`projected_pts`), the grade is measured against it */
  expected: number | null;
  playerKey: string | null; headshot: string | null;
};

type View = "board" | "round" | "manager";
const VIEWS: { key: View; label: string }[] = [
  { key: "board", label: "Ganzes Brett" },
  { key: "round", label: "Nach Runde" },
  { key: "manager", label: "Nach Manager" },
];

/** Columns in pick order: the managers of round 1. A manager missing there takes the place of a second appearance. */
function columnOrder(picks: BoardPick[]) {
  const first = picks.filter((p) => p.round === 1).map((p) => p.manager_id);
  const missing = [...new Set(picks.map((p) => p.manager_id))].filter((m) => !first.includes(m));
  return first.map((m, i) => (first.indexOf(m) === i ? m : missing.shift() ?? m)).filter((m, i, all) => all.indexOf(m) === i).concat(missing);
}

const grade = (p: BoardPick) => (p.grade4 === null ? "–" : sign(p.grade4));

export default function DraftBoard({ picks, season }: { picks: BoardPick[]; season: number }) {
  // Until someone chooses, phones show a round and wider screens the whole board
  const [view, setView] = useState<View | null>(null);
  const [round, setRound] = useState(1);
  const order = columnOrder(picks);
  const [manager, setManager] = useState(order[0] ?? MANAGERS[0]);
  const [open, setOpen] = useState<BoardPick | null>(null);
  const rounds = [...new Set(picks.map((p) => p.round))].sort((a, b) => a - b);
  const average = (m: string) => {
    const g = picks.filter((p) => p.manager_id === m && p.grade4 !== null).map((p) => p.grade4!);
    return g.length ? g.reduce((a, b) => a + b, 0) / g.length : 0;
  };
  const bestAverage = Math.max(...order.map(average));

  const board = (
    <div className="cell overflow-x-auto xl:overflow-visible">
      <table className="w-full min-w-[68rem] table-fixed border-separate border-spacing-0 xl:min-w-0">
        <caption className="sr-only">Draftboard {season}: eine Spalte je Manager in Pickreihenfolge, eine Zeile je Runde</caption>
        <thead>
          <tr>
            <th scope="col" className="sticky left-0 z-20 w-11 border-b-2 border-ink bg-paper-2 text-xs xl:top-16">Rd.</th>
            {order.map((m) => (
              <th key={m} scope="col" className="border-b-2 border-ink bg-paper-2 px-1 py-2 xl:sticky xl:top-16 xl:z-10">
                <Link href={`/manager/${m}`} className="flex flex-col items-center gap-1 text-ink hover:underline">
                  <Helmet id={m} size={36} />
                  <span className="text-base font-extrabold">{m}</span>
                </Link>
                <span className={`block text-sm font-bold tabular-nums ${average(m) >= 0 ? "text-ok" : "text-bad"}`}>Ø {sign(average(m))}</span>
                <span className="block h-4 text-xs font-medium text-muted">{average(m) === bestAverage ? "Bester Draft" : ""}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rounds.map((r) => (
            <tr key={r} className="hover:!bg-transparent">
              <th scope="row" className="sticky left-0 z-[5] border-t border-rule bg-paper-2 text-center align-middle">
                <span className="score block text-xl text-ink">{r}</span>
                <span className="mt-1 flex justify-center text-muted" title={r % 2 ? "von links nach rechts" : "von rechts nach links"}>
                  {r % 2 ? <ArrowRight size={14} aria-label="von links nach rechts" /> : <ArrowLeft size={14} aria-label="von rechts nach links" />}
                </span>
              </th>
              {order.map((m) => {
                const own = picks.filter((p) => p.round === r && p.manager_id === m);
                return (
                  <td key={m} className="h-px !p-0.5 align-top">
                    <div className="flex h-full flex-col gap-0.5">
                      {own.map((p) => {
                        const [first, last] = nameParts(p.player_name, p.position);
                        return (
                          <button key={p.overall_pick} type="button" onClick={() => setOpen(p)} aria-haspopup="dialog"
                            className={`flex w-full flex-1 flex-col border-t-4 px-1.5 pb-1 pt-1 text-left text-ink outline-offset-[-3px] hover:outline-2 hover:outline-ink ${TONE_TILE[toneOf(p.grade4)]}`}>
                            <span className="text-xs leading-tight text-muted">{first}</span>
                            <span className="text-sm font-bold leading-tight [font-stretch:85%] [overflow-wrap:anywhere]">{last}</span>
                            <span className="mt-auto flex items-baseline justify-between gap-1 pt-1.5 text-xs tabular-nums">
                              <span className="text-muted">{p.position} {pickLabel(p.round, p.overall_pick)}</span>
                              <span className={`font-bold ${TONE_TEXT[toneOf(p.grade4)]}`}>{grade(p)}</span>
                            </span>
                          </button>
                        );
                      })}
                      {!own.length && <span className="flex flex-1 items-center justify-center text-xs text-muted">kein Pick</span>}
                    </div>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  const list = (rows: BoardPick[], lead: "manager" | "round") => (
    <ol className="border-t-2 border-ink">
      {rows.map((p) => (
        <li key={p.overall_pick} className="border-b border-rule">
          <button type="button" onClick={() => setOpen(p)} aria-haspopup="dialog" className="flex min-h-16 w-full items-center gap-3 py-2 text-left hover:bg-surface-2">
            <span className="w-9 shrink-0 text-sm tabular-nums text-muted">{pickLabel(p.round, p.overall_pick)}</span>
            {lead === "manager" && <Helmet id={p.manager_id} size={28} />}
            <span className="min-w-0 flex-1">
              <span className="block font-bold">{p.player_name}</span>
              <span className="block text-sm text-muted">{lead === "manager" ? `${p.manager_id}, ` : ""}{p.position}{p.vorp !== null ? `, VORP ${fmtSigned(p.vorp)}` : ""}</span>
            </span>
            <span className={`flex min-h-9 w-[4.75rem] shrink-0 items-center justify-center border-t-4 text-sm font-bold tabular-nums ${TONE_TILE[toneOf(p.grade4)]} ${TONE_TEXT[toneOf(p.grade4)]}`}>{grade(p)}</span>
          </button>
        </li>
      ))}
    </ol>
  );

  const roundView = (
    <div className="space-y-4">
      <Tabs size="sm" label="Runde" value={round} onChange={setRound} tabs={rounds.map((r) => ({ key: r, label: <span className="inline-block min-w-6 tabular-nums">{r}</span> }))} />
      <h3 className="section-title">Runde {round}</h3>
      {list(picks.filter((p) => p.round === round), "manager")}
      <div className="flex justify-between gap-3">
        <button type="button" className="btn" disabled={round === rounds[0]} onClick={() => setRound(round - 1)}>Runde davor</button>
        <button type="button" className="btn" disabled={round === rounds.at(-1)} onClick={() => setRound(round + 1)}>Nächste Runde</button>
      </div>
    </div>
  );

  const managerView = (
    <div className="space-y-4">
      <div role="group" aria-label="Manager" className="grid grid-cols-8 gap-1 sm:max-w-xl">
        {order.map((m) => (
          <button key={m} type="button" aria-pressed={manager === m} onClick={() => setManager(m)}
            className={`flex min-h-14 flex-col items-center justify-center gap-0.5 border-b-4 ${manager === m ? "border-accent font-bold" : "border-transparent text-muted hover:text-ink"}`}>
            <Helmet id={m} size={28} />
            <span className="text-2xs [font-stretch:75%] sm:text-xs sm:[font-stretch:100%]">{m}</span>
          </button>
        ))}
      </div>
      <h3 className="section-title flex flex-wrap items-baseline justify-between gap-x-4">
        <ManagerName id={manager} size={28} />
        <span className={`text-xl tabular-nums ${average(manager) >= 0 ? "text-ok" : "text-bad"}`}>Ø {sign(average(manager))}</span>
      </h3>
      {list(picks.filter((p) => p.manager_id === manager), "round")}
    </div>
  );

  return (
    <section>
      <h2 className="section-title">Das Draftboard</h2>
      <p className="mt-2 max-w-[62ch] text-muted">
        Die Note sagt, wie weit ein Pick über oder unter dem lag, was man an seiner Stelle erwarten durfte. Grün ab +5, rot ab −5, dazwischen im Rahmen. Antippen zeigt die Details.
      </p>
      <p className="mt-2 max-w-[62ch] text-sm text-muted">VORP: Punkte mehr als ein frei verfügbarer Ersatz auf der Position.</p>
      <div className="my-4">
        <span className="md:hidden"><Tabs size="sm" label="Ansicht" tabs={VIEWS} value={view ?? "round"} onChange={setView} /></span>
        <span className="hidden md:inline"><Tabs label="Ansicht" tabs={VIEWS} value={view ?? "board"} onChange={setView} /></span>
      </div>
      {view === null && <><div className="md:hidden">{roundView}</div><div className="hidden md:block">{board}</div></>}
      {view === "board" && board}
      {view === "round" && <div className="max-w-3xl">{roundView}</div>}
      {view === "manager" && <div className="max-w-3xl">{managerView}</div>}
      <PickDialog pick={open} season={season} onClose={() => setOpen(null)} />
    </section>
  );
}

function PickDialog({ pick, season, onClose }: { pick: BoardPick | null; season: number; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (pick && d && !d.open) d.showModal();
  }, [pick]);

  const facts: [string, string, string?][] = pick ? [
    ["Note", grade(pick), TONE_TEXT[toneOf(pick.grade4)]],
    ["Erwartung am Pick", pick.expected === null ? "–" : fmtNum(pick.expected, 2)],
    ["Punkte in der Saison", pick.actual_pts === null ? "–" : fmtNum(pick.actual_pts)],
    ["VORP", pick.vorp === null ? "–" : fmtSigned(pick.vorp)],
  ] : [];

  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => e.target === e.currentTarget && ref.current?.close()} aria-labelledby="pick-name"
      className="mx-auto mb-0 mt-auto w-full max-w-full border-0 border-t-4 border-turf bg-paper-2 p-0 text-ink backdrop:bg-[color-mix(in_oklab,var(--color-turf-deep)_70%,transparent)] sm:my-auto sm:max-w-md">
      {pick && (
        <div className="p-4 pb-6 sm:p-6">
          <div className="flex items-start gap-3">
            <PlayerAvatar key={pick.overall_pick} p={pick} size={64} />
            <div className="min-w-0 flex-1">
              <h3 id="pick-name" className="display-title text-2xl">{pick.player_name}</h3>
              <p className="mt-1 text-sm text-muted">{pick.position}, Draft {season}, Pick {pickLabel(pick.round, pick.overall_pick)} (insgesamt {pick.overall_pick})</p>
              <ManagerName id={pick.manager_id} className="mt-2 font-bold" />
            </div>
            <button type="button" onClick={() => ref.current?.close()} aria-label="Schließen" className="-mr-2 -mt-2 flex size-11 shrink-0 items-center justify-center hover:bg-surface-2"><X size={20} aria-hidden /></button>
          </div>
          <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-4">
            {facts.map(([label, value, tone]) => (
              <div key={label} className="border-t-2 border-ink pt-2">
                <dt className="text-sm text-muted">{label}</dt>
                <dd className={`score mt-1 text-2xl ${tone ?? ""}`}>{value}</dd>
              </div>
            ))}
          </dl>
          {pick.playerKey && <Link href={`/players/${encodeURIComponent(pick.playerKey)}`} className="more mt-4">Spielerseite von {pick.player_name}</Link>}
        </div>
      )}
    </dialog>
  );
}
