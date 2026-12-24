"use client";

import { useState } from "react";
import { MANAGER_COLORS } from "@/lib/constants";
import Helmet from "@/components/manager/Helmet";

export type RaceLine = { id: string; ranks: number[]; value: string };

/*
 * The table week by week: one lane per place, one line per manager, helmets at the finish.
 * The drawing stretches with the page; the labels are HTML, so they stay readable on a phone.
 */
export default function RaceChart({ lines, cut, weeks }: { lines: RaceLine[]; cut: number; weeks: number[] }) {
  const [picked, setPicked] = useState<string | null>(null);
  const n = lines.length, last = weeks.length - 1;
  // Fourteen weeks do not fit a phone: it shows the last eight
  const phoneFrom = Math.max(0, weeks.length - 8);
  const x = (i: number, from: number) => (last > from ? (i / (last - from)) * 100 : 0);
  const y = (rank: number) => ((rank - 0.5) / n) * 100;
  const sorted = [...lines].sort((a, b) => a.ranks[last] - b.ranks[last]);
  const plot = (from: number, show: string) => (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className={`absolute inset-0 h-full w-full overflow-visible ${show}`} role="img"
      aria-label={`Tabellenplätze Woche für Woche. Stand nach Woche ${weeks[last]}: ${sorted.map((l, i) => `${i + 1}. ${l.id}`).join(", ")}`}>
      {[...lines].sort((a) => (a.id === picked ? 1 : -1)).map((l) => (
        <path key={l.id} fill="none" stroke={MANAGER_COLORS[l.id]} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke"
          strokeWidth={picked === l.id ? 7 : 4} opacity={picked && picked !== l.id ? 0.16 : 1} style={{ transition: "opacity 160ms" }}
          d={l.ranks.slice(from).map((r, i, ranks) => {
            if (i === 0) return `M0 ${y(r)}`;
            const px = x(i - 1, from), cx = x(i, from), m = (px + cx) / 2;
            return `C${m} ${y(ranks[i - 1])} ${m} ${y(r)} ${cx} ${y(r)}`;
          }).join("")} />
      ))}
    </svg>
  );
  return (
    <div>
      <div className="flex">
        <div className="relative min-w-0 flex-1" style={{ height: `${n * 2.75}rem` }}>
          {/* lanes: the playoff places sit on a lighter ground, the cut is a solid line */}
          <div aria-hidden className="absolute inset-x-0 top-0 bg-paper-3" style={{ height: `${(cut / n) * 100}%` }} />
          <div aria-hidden className="absolute inset-x-0 border-t-2 border-accent" style={{ top: `${(cut / n) * 100}%` }} />
          {plot(0, "max-sm:hidden")}
          {plot(phoneFrom, "sm:hidden")}
        </div>
        <ol className="w-[7.5rem] shrink-0 sm:w-44">
          {sorted.map((l) => (
            <li key={l.id}>
              <button type="button" aria-pressed={picked === l.id} onClick={() => setPicked(picked === l.id ? null : l.id)}
                onPointerEnter={(e) => e.pointerType === "mouse" && setPicked(l.id)} onPointerLeave={(e) => e.pointerType === "mouse" && setPicked(null)}
                className={`flex h-11 w-full items-center gap-1.5 pl-1.5 text-left text-sm transition-opacity ${picked && picked !== l.id ? "opacity-45" : ""}`}>
                <Helmet id={l.id} size={20} />
                <span className="min-w-0 flex-1 font-semibold">{l.id}</span>
                <span className="tabular-nums text-muted max-sm:text-xs">{l.value}</span>
              </button>
            </li>
          ))}
        </ol>
      </div>
      <div aria-hidden className="mr-[7.5rem] mt-1.5 flex justify-between text-xs tabular-nums text-muted sm:mr-44">
        {weeks.map((w, i) => <span key={w} className={`w-0 text-center ${i < phoneFrom ? "max-sm:hidden" : ""}`}><span className="inline-block -translate-x-1/2">{w}</span></span>)}
      </div>
    </div>
  );
}
