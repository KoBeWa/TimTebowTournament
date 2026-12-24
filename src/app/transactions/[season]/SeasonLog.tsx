"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import PlayerAvatar, { PlayerCutout } from "@/components/PlayerAvatar";
import ManagerName from "@/components/ui/ManagerName";
import Helmet from "@/components/manager/Helmet";
import { MANAGERS, MANAGER_COLORS, MANAGER_INK } from "@/lib/constants";
import { playerHref } from "@/lib/players";
import { fmtNum } from "@/lib/format";

export type Pickup = {
  week: number; manager: string; player_name: string; position: string | null;
  score: number | null; points: number | null; avg: number | null;
  key: string | null; headshot: string | null;
};

const fmt = (n: number | null) => (n == null ? "–" : fmtNum(n));
const bestOf = (list: Pickup[]) => [...list].sort((a, b) => (b.score ?? -Infinity) - (a.score ?? -Infinity))[0];

function Name({ p, className = "" }: { p: Pickup; className?: string }) {
  return p.key
    ? <Link href={playerHref(p.key)} className={`underline-offset-4 hover:underline ${className}`}>{p.player_name}</Link>
    : <span className={className}>{p.player_name}</span>;
}

export default function SeasonLog({ pickups }: { pickups: Pickup[] }) {
  const lastWeek = Math.max(...pickups.map((p) => p.week));
  const [manager, setManager] = useState("all");
  const [open, setOpen] = useState<ReadonlySet<number>>(() => new Set([pickups[0].week]));

  const shown = manager === "all" ? pickups : pickups.filter((p) => p.manager === manager);
  const weeks = [...new Set(shown.map((p) => p.week))].sort((a, b) => a - b);
  const best = shown.length ? bestOf(shown) : undefined;
  const perWeek = Array.from({ length: lastWeek }, (_, i) => pickups.filter((p) => p.week === i + 1));
  const tallest = Math.max(1, ...perWeek.map((w) => w.length));
  const allOpen = weeks.every((w) => open.has(w));

  const toggle = (week: number) => setOpen((o) => {
    const next = new Set(o);
    if (!next.delete(week)) next.add(week);
    return next;
  });
  const jump = (week: number) => {
    setOpen((o) => new Set(o).add(week));
    requestAnimationFrame(() => document.getElementById(`woche-${week}`)?.scrollIntoView({ block: "start" }));
  };
  const pick = (m: string) => {
    setManager(m);
    const first = pickups.find((p) => m === "all" || p.manager === m);
    setOpen(new Set(first ? [first.week] : []));
  };

  return (
    <div className="space-y-10">
      <div role="group" aria-label="Manager" className="flex flex-wrap gap-2">
        {["all", ...MANAGERS].map((m) => (
          <button key={m} type="button" aria-pressed={manager === m} onClick={() => pick(m)}
            className={`btn min-h-11 ${manager === m ? "!border-accent !bg-accent !text-accent-ink" : ""}`}>
            {m !== "all" && <Helmet id={m} size={20} />}
            {m === "all" ? "Alle" : m}
          </button>
        ))}
      </div>

      {best && (
        <section className="overflow-hidden rounded-[var(--radius-card)]" style={{ background: MANAGER_COLORS[best.manager], color: MANAGER_INK[best.manager] }}>
          <div className="grid grid-cols-[minmax(0,1fr)_6.5rem] items-end sm:grid-cols-[minmax(0,1fr)_18rem]">
            <div className="p-4 sm:p-7">
              <h2 className="section-title">{manager === "all" ? "Der beste Pickup der Saison" : `${manager}s bester Pickup`}</h2>
              <p className="display-title mt-4 text-3xl sm:text-5xl"><Name p={best} /></p>
              <p className="score mt-3 text-5xl sm:text-6xl">{fmt(best.score)}</p>
              <p className="mt-1 text-sm font-semibold">Pickup-Note</p>
              <p className="mt-4 flex flex-wrap gap-x-4 gap-y-1 font-semibold">
                <span className="inline-flex items-center gap-2"><Helmet id={best.manager} size={20} mono />{best.manager}, Woche {best.week}</span>
                {best.points != null && <span className="tabular-nums">{fmt(best.points)} Punkte danach</span>}
              </p>
            </div>
            <PlayerCutout p={best} eager className="h-44 sm:h-64" textClass="mb-8 text-5xl sm:text-6xl" />
          </div>
        </section>
      )}

      <section>
        <h2 className="section-title">Wann zugegriffen wurde</h2>
        <p className="mt-2 text-muted">Ein Block ist ein Pickup in der Farbe des Managers. Tippe auf eine Woche.</p>
        <ol className="mt-5 grid gap-x-0.5 sm:gap-x-1.5" style={{ gridTemplateColumns: `repeat(${lastWeek}, minmax(0, 1fr))` }}>
          {perWeek.map((list, i) => {
            const week = i + 1;
            const count = list.filter((p) => manager === "all" || p.manager === manager).length;
            return (
              <li key={week} className="min-w-0">
                <button type="button" disabled={!count} onClick={() => jump(week)} aria-label={`Woche ${week}, ${count} Pickups`}
                  className="block w-full !cursor-pointer !opacity-100 hover:bg-surface-2 disabled:!cursor-default">
                  <span className="flex flex-col-reverse gap-0.5 border-b-2 border-ink pb-0.5" style={{ height: `${tallest * 0.875 + 0.25}rem` }}>
                    {list.map((p, j) => (
                      <span key={j} className="block h-3 shrink-0" style={{
                        background: manager === "all" || p.manager === manager ? MANAGER_COLORS[p.manager] : "var(--color-paper-3)",
                      }} />
                    ))}
                  </span>
                  <span className="block py-2 text-center text-2xs tabular-nums text-muted sm:text-sm">{week}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </section>

      <section>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <h2 className="section-title">Alle Pickups</h2>
          {weeks.length > 0 && (
            <button type="button" className="btn" onClick={() => setOpen(new Set(allOpen ? [] : weeks))}>
              {allOpen ? "Alle Wochen zuklappen" : "Alle Wochen aufklappen"}
            </button>
          )}
        </div>
        {weeks.length === 0 && <p className="text-muted">{manager} hat in dieser Saison keinen bewerteten Pickup.</p>}
        <div className="border-t-2 border-ink">
          {weeks.map((week) => {
            const list = shown.filter((p) => p.week === week);
            const top = bestOf(list);
            const isOpen = open.has(week);
            return (
              <div key={week} id={`woche-${week}`} className="border-b border-rule">
                <h3>
                  <button type="button" aria-expanded={isOpen} onClick={() => toggle(week)}
                    className="flex min-h-14 w-full items-center gap-3 py-2 text-left hover:bg-surface-2">
                    <span className="score w-28 shrink-0 whitespace-nowrap text-xl sm:w-32 sm:text-2xl">Woche {week}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold">{top.player_name}</span>
                      <span className="block text-sm text-muted">{list.length === 1 ? "1 Pickup" : `${list.length} Pickups`}</span>
                    </span>
                    <ChevronDown size={20} aria-hidden="true" className={`shrink-0 transition-transform ${isOpen ? "rotate-180" : ""}`} />
                  </button>
                </h3>
                {isOpen && (
                  <ul className="pb-3 sm:pl-[8.75rem]">
                    {list.map((p) => (
                      <li key={`${p.manager}-${p.player_name}`} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 border-t border-rule py-2 md:grid-cols-[auto_minmax(0,1fr)_9rem_9rem_6rem_5rem]">
                        <PlayerAvatar p={p} size={44} />
                        <span className="min-w-0">
                          <Name p={p} className="inline-flex min-h-6 items-center font-bold" />
                          <span className="flex flex-wrap items-center gap-x-3 text-sm text-muted">
                            {p.position}
                            <ManagerName id={p.manager} size={16} className="min-h-11 text-ink md:!hidden" />
                          </span>
                        </span>
                        <ManagerName id={p.manager} size={20} className="!hidden min-h-11 font-semibold md:!inline-flex" />
                        <span className="text-right text-sm tabular-nums text-muted max-md:hidden">{fmt(p.points)} Punkte</span>
                        <span className="text-right text-sm tabular-nums text-muted max-md:hidden">Ø {fmt(p.avg)}</span>
                        <span className="text-right">
                          <span className="score block text-2xl">{fmt(p.score)}</span>
                          <span className="block text-xs text-muted">Note</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
