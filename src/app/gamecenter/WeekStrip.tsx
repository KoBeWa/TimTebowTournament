"use client";

import { useEffect, useRef } from "react";
import { weekName, type SeasonWeeks } from "@/lib/gamecenter";

// The season as a row of weeks on the scoreboard: the playoffs stand apart, the coming week is dashed
export default function WeekStrip({ weeks, week, onChange }: { weeks: SeasonWeeks; week: number; onChange: (week: number) => void }) {
  const stripRef = useRef<HTMLDivElement>(null);
  const list = Array.from({ length: weeks.upcoming ?? weeks.latest }, (_, i) => i + 1);

  // Keep the chosen week in view; only the strip scrolls
  useEffect(() => {
    const strip = stripRef.current;
    const el = strip?.querySelector<HTMLElement>('[aria-selected="true"]');
    if (strip && el) strip.scrollLeft = el.offsetLeft - (strip.clientWidth - el.offsetWidth) / 2;
  }, [week, weeks]);

  return (
    <div ref={stripRef} role="tablist" aria-label="Spielwoche"
      className="no-scrollbar relative flex gap-1 overflow-x-auto py-1"
      onKeyDown={(e) => {
        const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
        if (!step) return;
        e.preventDefault();
        const next = list[(list.indexOf(week) + step + list.length) % list.length];
        onChange(next);
        e.currentTarget.querySelector<HTMLElement>(`[data-week="${next}"]`)?.focus();
      }}>
      {list.map((w) => {
        const active = w === week;
        const coming = w === weeks.upcoming;
        const playoff = w > weeks.regWeeks;
        return (
          <button key={w} type="button" role="tab" data-week={w} aria-selected={active} tabIndex={active ? 0 : -1}
            aria-label={coming ? `${weekName(w, weeks.regWeeks)}, Vorschau` : weekName(w, weeks.regWeeks)}
            onClick={() => onChange(w)}
            className={`flex h-14 shrink-0 flex-col items-center justify-center rounded-[var(--radius-card)] border px-2 focus-visible:outline-offset-[-3px] lg:flex-1 ${
              playoff ? "min-w-28" : "min-w-11"} ${w === weeks.regWeeks + 1 ? "ml-3" : ""} ${coming ? "border-dashed" : ""} ${
              active ? "border-accent bg-accent text-accent-ink" : "border-rule-2 text-ink hover:bg-turf-2"}`}>
            <span className={`score ${playoff ? "text-base" : "text-xl"}`}>{playoff ? weekName(w, weeks.regWeeks) : w}</span>
            {coming && <span className="text-xs">Vorschau</span>}
          </button>
        );
      })}
    </div>
  );
}
