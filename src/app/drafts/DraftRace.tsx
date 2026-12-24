"use client";

import { useState } from "react";
import Link from "next/link";
import Helmet from "@/components/manager/Helmet";
import { MANAGER_COLORS } from "@/lib/constants";
import { sign, TONE_TEXT } from "./shared";

type Draft = { season_year: number; manager_id: string; avg: number };

/*
 * Who drafts best: one lane per manager, every draft a dot, the career average a bar in the manager's colour.
 * The zero line is "what the pick slot promised". Tapping a lane lists its drafts with their numbers.
 */
export default function DraftRace({ owners, drafts }: { owners: { id: string; avgGrade: number }[]; drafts: Draft[] }) {
  const [open, setOpen] = useState<string | null>(owners[0]?.id ?? null);
  const lo = Math.floor(Math.min(0, ...drafts.map((d) => d.avg)) - 0.5);
  const hi = Math.ceil(Math.max(0, ...drafts.map((d) => d.avg)) + 0.5);
  const x = (v: number) => `${((v - lo) / (hi - lo)) * 100}%`;
  const step = hi - lo > 16 ? 5 : 2;
  const ticks = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).filter((v) => v % step === 0);

  return (
    <section>
      <h2 className="section-title">Wer draftet am besten?</h2>
      <p className="mt-2 max-w-[62ch] text-muted">
        Jeder Punkt ist ein Draft, der Balken der Schnitt über alle Picks. Rechts von der Null haben die Spieler mehr gebracht, als ihr Pick versprochen hat.
      </p>
      <div aria-hidden className="mt-5 flex text-xs tabular-nums text-muted">
        <span className="w-[6.75rem] shrink-0 sm:w-36" />
        <span className="relative mx-2 h-4 flex-1">
          {ticks.map((t) => <span key={t} className="absolute -translate-x-1/2" style={{ left: x(t) }}>{t > 0 ? `+${t}` : t === 0 ? "0" : `−${-t}`}</span>)}
        </span>
        <span className="w-14 shrink-0 sm:w-20" />
      </div>
      <ol className="border-t-2 border-ink">
        {owners.map((o, i) => {
          const own = drafts.filter((d) => d.manager_id === o.id).sort((a, b) => a.season_year - b.season_year);
          const active = open === o.id;
          return (
            <li key={o.id} className="border-b border-rule">
              <button type="button" aria-expanded={active} onClick={() => setOpen(active ? null : o.id)}
                className={`flex min-h-14 w-full items-center text-left hover:bg-surface-2 ${active ? "bg-surface-2" : ""}`}>
                <span className="flex w-[6.75rem] shrink-0 items-center gap-1.5 sm:w-36 sm:gap-2">
                  <span className="w-3 text-sm tabular-nums text-muted">{i + 1}</span>
                  <Helmet id={o.id} size={24} />
                  <span className="font-bold [font-stretch:85%] sm:[font-stretch:100%]">{o.id}</span>
                </span>
                <span className="relative mx-2 block h-14 flex-1" aria-hidden>
                  {ticks.map((t) => <span key={t} className={`absolute inset-y-0 ${t === 0 ? "w-0.5 bg-ink" : "w-px bg-rule"}`} style={{ left: x(t) }} />)}
                  {own.map((d) => (
                    <span key={d.season_year} className="absolute top-1/2 size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 bg-paper sm:size-3"
                      style={{ left: x(d.avg), borderColor: MANAGER_COLORS[o.id] }} />
                  ))}
                  <span className="absolute top-1/2 h-9 w-1.5 -translate-x-1/2 -translate-y-1/2" style={{ left: x(o.avgGrade), background: MANAGER_COLORS[o.id] }} />
                </span>
                <span className={`score w-14 shrink-0 text-right text-lg sm:w-20 sm:text-2xl ${o.avgGrade >= 0 ? "text-ok" : "text-bad"}`}>{sign(o.avgGrade)}</span>
              </button>
              {active && (
                <ul className="grid grid-cols-3 gap-1.5 pb-3 pt-1 sm:grid-cols-6 lg:grid-cols-12" aria-label={`Drafts von ${o.id}`}>
                  {own.map((d) => (
                    <li key={d.season_year}>
                      <Link href={`/drafts/${d.season_year}`} className="flex min-h-12 flex-col items-center justify-center border border-rule bg-paper-2 py-1 hover:border-ink">
                        <span className="text-xs tabular-nums text-muted">{d.season_year}</span>
                        <span className={`text-sm font-bold tabular-nums ${TONE_TEXT[d.avg > 0 ? "ok" : d.avg < 0 ? "bad" : "even"]}`}>{sign(d.avg)}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
