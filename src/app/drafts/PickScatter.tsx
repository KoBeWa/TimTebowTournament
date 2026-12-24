"use client";

import { useState } from "react";
import Helmet from "@/components/manager/Helmet";
import { MANAGERS, MANAGER_COLORS } from "@/lib/constants";
import type { DraftPick } from "./DraftBrowser";
import { sign } from "./shared";

/*
 * Steals and busts: every pick ever, left to right by draft position, up and down by grade.
 * High on the right are the steals, low on the left the busts.
 */
export default function PickScatter({ picks, best, worst }: { picks: DraftPick[]; best: { season_year: number; overall_pick: number }[]; worst: { season_year: number; overall_pick: number }[] }) {
  const [who, setWho] = useState<string | null>(null);
  const grades = picks.map((p) => p.grade4 ?? 0);
  const lo = Math.floor(Math.min(...grades) / 10) * 10, hi = Math.ceil((Math.max(...grades) + 8) / 10) * 10;
  const last = Math.max(...picks.map((p) => p.overall_pick));
  const x = (pick: number) => `${1 + ((pick - 1) / (last - 1)) * 98}%`;
  const y = (g: number) => `${((hi - g) / (hi - lo)) * 100}%`;
  const key = (p: { season_year: number; overall_pick: number }) => `${p.season_year}-${p.overall_pick}`;
  const top = new Set(best.map(key)), flop = new Set(worst.map(key));
  const ticks = Array.from({ length: (hi - lo) / 20 + 1 }, (_, i) => Math.ceil(lo / 20) * 20 + i * 20).filter((t) => t <= hi);
  const bestPick = picks.find((p) => key(p) === key(best[0]));
  const worstPick = picks.find((p) => key(p) === key(worst[0]));
  const ordered = who ? [...picks].sort((a) => (a.manager_id === who ? 1 : -1)) : [...picks].sort((a) => (top.has(key(a)) || flop.has(key(a)) ? 1 : -1));

  return (
    <section>
      <h2 className="section-title">Steals und Busts</h2>
      <p className="mt-2 max-w-[62ch] text-muted">
        Alle {picks.length} Picks: links die frühen, rechts die späten, oben die starken Noten.
        {who ? ` Farbig die Picks von ${who}.` : " Grün gefüllt die zehn besten, rot umrandet die zehn schlechtesten."}
      </p>
      <div role="group" aria-label="Picks eines Managers hervorheben" className="mt-4 grid grid-cols-8 gap-1 sm:flex sm:flex-wrap">
        {MANAGERS.map((m) => (
          <button key={m} type="button" aria-pressed={who === m} onClick={() => setWho(who === m ? null : m)}
            className={`flex min-h-14 flex-col items-center justify-center gap-0.5 border-b-4 sm:min-h-11 sm:flex-row sm:gap-2 sm:px-3 ${who === m ? "border-accent font-bold" : "border-transparent text-muted hover:text-ink"}`}>
            <Helmet id={m} size={24} />
            <span className="text-2xs [font-stretch:75%] sm:text-sm sm:[font-stretch:100%]">{m}</span>
          </button>
        ))}
      </div>
      <div className="cell mt-3 p-3 sm:p-4">
        <div className="flex gap-2">
          <div aria-hidden className="relative w-8 shrink-0 text-right text-xs tabular-nums text-muted">
            {ticks.map((t) => <span key={t} className="absolute right-0 -translate-y-1/2" style={{ top: y(t) }}>{t > 0 ? `+${t}` : t === 0 ? "0" : `−${-t}`}</span>)}
          </div>
          <svg className="h-72 min-w-0 flex-1 overflow-visible sm:h-[26rem]" role="img"
            aria-label={`Punktwolke aller Picks. Bester Pick: ${bestPick?.player_name} ${sign(bestPick?.grade4 ?? 0)}. Schlechtester: ${worstPick?.player_name} ${sign(worstPick?.grade4 ?? 0)}. Die Listen darunter nennen die zehn besten und schlechtesten.`}>
            {ticks.map((t) => <line key={t} x1="0" x2="100%" y1={y(t)} y2={y(t)} stroke={t === 0 ? "var(--color-ink)" : "var(--color-rule)"} strokeWidth={t === 0 ? 2 : 1} />)}
            {ordered.map((p) => {
              const k = key(p), mine = who === p.manager_id;
              const isTop = !who && top.has(k), isFlop = !who && flop.has(k);
              return (
                <circle key={k} cx={x(p.overall_pick)} cy={y(p.grade4 ?? 0)} r={mine || isTop || isFlop ? 4.5 : 2.5}
                  fill={mine ? MANAGER_COLORS[p.manager_id] : isTop ? "var(--color-ok)" : isFlop ? "var(--color-paper-2)" : "var(--color-rule-2)"}
                  stroke={isFlop ? "var(--color-bad)" : "none"} strokeWidth="2.5">
                  <title>{`${p.player_name}, ${p.season_year}, Pick ${p.overall_pick}, ${p.manager_id}: ${sign(p.grade4 ?? 0)}`}</title>
                </circle>
              );
            })}
            {!who && bestPick && <text x={x(bestPick.overall_pick)} y={y(bestPick.grade4 ?? 0)} dy="-9" textAnchor={bestPick.overall_pick > last / 2 ? "end" : "start"} className="fill-ink text-xs font-bold">{bestPick.player_name} {bestPick.season_year}</text>}
            {!who && worstPick && <text x={x(worstPick.overall_pick)} y={y(worstPick.grade4 ?? 0)} dy="18" textAnchor={worstPick.overall_pick > last / 2 ? "end" : "start"} className="fill-ink text-xs font-bold">{worstPick.player_name} {worstPick.season_year}</text>}
          </svg>
        </div>
        <div aria-hidden className="ml-10 mt-6 flex justify-between text-xs tabular-nums text-muted"><span>Pick 1</span><span>Pick {Math.round(last / 2)}</span><span>Pick {last}</span></div>
      </div>
    </section>
  );
}
