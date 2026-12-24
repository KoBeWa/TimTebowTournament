"use client";

import { useEffect, useId, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { fmtNum } from "@/lib/format";
import type { TrendRow } from "@/lib/playoffs";
import RaceField, { type Lane } from "./RaceField";

export type WeekRow = TrendRow & { wins: number; losses: number; ties: number };

const STEP_MS = 1100;
const record = (r: WeekRow) => `${r.wins}-${r.losses}${r.ties ? `-${r.ties}` : ""}`;

// One sentence on what the chosen week changed
function story(now: WeekRow[], before: Map<string, number>, week: number, last: boolean) {
  if (!before.size) {
    const best = [...now].sort((a, b) => b.playoff_pct - a.playoff_pct)[0];
    return `Nach Woche ${week} liegt ${best.manager_id} vorn.`;
  }
  const moves = now.map((r) => ({ id: r.manager_id, d: (r.playoff_pct - (before.get(r.manager_id) ?? r.playoff_pct)) * 100 })).sort((a, b) => b.d - a.d);
  const up = moves[0], down = moves[moves.length - 1];
  const parts: string[] = [];
  if (up.d >= 1) parts.push(`${up.id} gewinnt ${fmtNum(up.d, 0)} Yards`);
  if (down.d <= -1) parts.push(`${down.id} verliert ${fmtNum(-down.d, 0)}`);
  if (!parts.length) return last ? "Am letzten Spieltag hat sich nichts mehr bewegt." : "In dieser Woche bewegt sich kaum etwas.";
  return `Größter Sprung in Woche ${week}: ${parts.join(", ")}.`;
}

// The race week by week. `order` fixes the lanes (best chance today on top), so the helmets only run sideways.
export default function SeasonRace({ rows, order, over }: { rows: WeekRow[]; order: string[]; over: boolean }) {
  const sliderId = useId();
  const weeks = useMemo(() => [...new Set(rows.map((r) => r.week))].sort((a, b) => a - b), [rows]);
  const last = weeks.length - 1;
  const [i, setI] = useState(last);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    if (!playing) return;
    const t = setTimeout(() => {
      setI((v) => Math.min(last, v + 1));
      if (i + 1 >= last) setPlaying(false);
    }, STEP_MS);
    return () => clearTimeout(t);
  }, [playing, i, last]);

  const week = weeks[i];
  const now = rows.filter((r) => r.week === week);
  const before = new Map(rows.filter((r) => r.week === weeks[i - 1]).map((r) => [r.manager_id, r.playoff_pct]));
  const lanes: Lane[] = order.flatMap((id) => {
    const r = now.find((x) => x.manager_id === id);
    if (!r) return [];
    const prev = before.get(id);
    return [{ id, pct: r.playoff_pct, sub: record(r), delta: prev == null ? null : r.playoff_pct - prev, ghost: prev ?? null }];
  });

  const go = (v: number) => { setPlaying(false); setI(Math.max(0, Math.min(last, v))); };
  const toggle = () => {
    if (playing) return setPlaying(false);
    if (i >= last) setI(0);
    setPlaying(true);
  };

  return (
    <div className="turf -mx-4 overflow-hidden sm:mx-0">
      <div className="space-y-4 px-4 pb-4 pt-5 sm:px-5 sm:pt-6">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <p className="display-title text-3xl sm:text-4xl">{over && i === last ? "Endstand nach" : "Nach"} Woche {week}</p>
          {last > 0 && (
            <button type="button" className="btn-primary min-w-44" onClick={toggle}>
              {playing ? <Pause size={16} aria-hidden /> : <Play size={16} aria-hidden />}
              {playing ? "Anhalten" : "Saison abspielen"}
            </button>
          )}
        </div>
        {last > 0 && (
          <div className="flex items-center gap-2">
            <button type="button" className="btn !min-h-11 !min-w-11 !px-0" onClick={() => go(i - 1)} disabled={i === 0} aria-label="Eine Woche zurück"><ChevronLeft size={18} aria-hidden /></button>
            <label htmlFor={sliderId} className="sr-only">Woche wählen</label>
            <input id={sliderId} type="range" min={0} max={last} step={1} value={i} onChange={(e) => go(Number(e.target.value))}
              aria-valuetext={`Nach Woche ${week}`} className="h-11 min-w-0 flex-1 cursor-pointer accent-[var(--color-accent)]" />
            <button type="button" className="btn !min-h-11 !min-w-11 !px-0" onClick={() => go(i + 1)} disabled={i === last} aria-label="Eine Woche weiter"><ChevronRight size={18} aria-hidden /></button>
          </div>
        )}
        <p className="min-h-12 max-w-[62ch] text-sm sm:min-h-6 sm:text-base" aria-live={playing ? "off" : "polite"}>{story(now, before, week, over && i === last)}</p>
      </div>
      <RaceField lanes={lanes} label={`Playoff-Chancen nach Woche ${week}`} />
      <p className="px-4 py-3 text-sm text-muted sm:px-5">
        Jede Yardlinie steht für 10 Prozent. Wer in der Endzone steht, ist sicher in den Playoffs. Der weiße Strich zeigt die Vorwoche.
      </p>
    </div>
  );
}
