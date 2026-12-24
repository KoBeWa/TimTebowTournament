"use client";

import { useSyncExternalStore } from "react";
import { SLOTS, type Slot } from "@/lib/playoffChallenge";

export function useMedia(query: string) {
  return useSyncExternalStore(
    (cb) => { const m = window.matchMedia(query); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); },
    () => window.matchMedia(query).matches,
    () => false,
  );
}

// Where each slot lines up: the defense across the line of scrimmage, the offense below it, the kicker waiting at the side
const SPOT: Record<Slot, string> = {
  DEF: "col-start-3 row-start-1",
  WR1: "col-start-1 row-start-3",
  TE: "col-start-4 row-start-3",
  WR2: "col-start-5 row-start-3",
  QB: "col-start-3 row-start-4",
  RB1: "col-start-2 row-start-5",
  RB2: "col-start-4 row-start-5",
  K: "col-start-5 row-start-5",
};

/** The lineup as a formation on the field. `children` draws one spot. */
export default function Formation({ children, head, label }: { children: (slot: Slot) => React.ReactNode; head?: React.ReactNode; label: string }) {
  return (
    <div className="turf overflow-hidden rounded-[var(--radius-card)]">
      {head && <div className="border-b border-rule px-4 py-3 sm:px-6">{head}</div>}
      <div className="relative">
        <div aria-hidden className="absolute inset-0 flex flex-col justify-between">
          {[0, 1, 2, 3, 4, 5, 6].map((i) => <span key={i} className={`flex-1 border-b border-rule ${i % 2 ? "bg-turf-2" : ""}`} />)}
        </div>
        <ul aria-label={label} className="relative grid grid-cols-5 items-start gap-y-3 px-1 py-4 sm:px-3">
          <li aria-hidden className="col-span-5 col-start-1 row-start-2 mx-1 h-1 self-center bg-accent" />
          {SLOTS.map((s) => <li key={s} className={`min-w-0 ${SPOT[s]}`}>{children(s)}</li>)}
        </ul>
      </div>
    </div>
  );
}
