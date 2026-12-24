"use client";

import { useState } from "react";
import { ArrowLeftRight, ListOrdered, Minus, Plus } from "lucide-react";
import Helmet from "@/components/manager/Helmet";
import { MANAGER_COLORS, MANAGER_INK } from "@/lib/constants";
import type { PlayerEvent, PlayerGame } from "@/lib/players";
import { fmtNum } from "@/lib/format";
import { stints, timeline, type TimelineItem } from "./timeline";

const ICONS = { draft: ListOrdered, add: Plus, drop: Minus, trade_in: ArrowLeftRight, trade_out: ArrowLeftRight };
const MARKS: { kinds: PlayerEvent["kind"][]; label: string }[] = [
  { kinds: ["draft"], label: "Gedraftet" },
  { kinds: ["add"], label: "Vom Waiver geholt" },
  { kinds: ["drop"], label: "Entlassen" },
  { kinds: ["trade_in"], label: "Getradet" },
];

function sentence(e: PlayerEvent) {
  const week = e.week ? ` in Woche ${e.week}` : "";
  switch (e.kind) {
    case "draft": return `Gedraftet von ${e.manager_id}, Runde ${e.round}, Pick ${e.overall_pick}${e.value != null ? `, Draftnote ${fmtNum(e.value, 2)}` : ""}`;
    case "add": return `Von ${e.manager_id} als Free Agent oder vom Waiver geholt${week}`;
    case "drop": return `Von ${e.manager_id} entlassen${week}`;
    case "trade_in": return `Per Trade zu ${e.manager_id}${week}`;
    case "trade_out": return `Per Trade von ${e.manager_id} abgegeben${week}`;
  }
}

function Item({ it }: { it: TimelineItem }) {
  if (it.type === "stint") {
    const s = it.stint;
    return (
      <li className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-rule py-2">
        <Helmet id={s.manager_id} size={20} />
        <span className="min-w-0 flex-1">Im Kader bei {s.manager_id}, {s.from === s.to ? `Woche ${s.from}` : `Woche ${s.from} bis ${s.to}`}</span>
        <span className="tabular-nums text-muted">{s.starts} von {s.weeks} Wochen gestartet, {fmtNum(s.points)} Punkte</span>
      </li>
    );
  }
  const Icon = ICONS[it.event.kind];
  return (
    <li className="flex items-center gap-3 border-b border-rule py-2">
      <Icon size={20} aria-hidden="true" className="shrink-0" />
      <span>{sentence(it.event)}</span>
    </li>
  );
}

function Season({ season, items, games, events, weeks, top }: {
  season: number; items: TimelineItem[]; games: PlayerGame[]; events: PlayerEvent[]; weeks: number; top: number;
}) {
  const [picked, setPicked] = useState<number | null>(null);
  const byWeek = new Map(games.map((g) => [g.week, g]));
  const starts = games.filter((g) => g.is_starter);
  const total = starts.reduce((s, g) => s + g.points, 0);
  const best = [...games].sort((a, b) => b.points - a.points)[0];
  const shown = (picked !== null ? byWeek.get(picked) : undefined) ?? best;
  const owners = [...new Set([...events.map((e) => e.manager_id), ...games.map((g) => g.manager_id)])];
  const draft = events.find((e) => e.kind === "draft");
  const marks = new Map<number, PlayerEvent[]>();
  for (const e of events) {
    const w = Math.min(weeks, Math.max(1, e.week));
    marks.set(w, [...(marks.get(w) ?? []), e]);
  }
  const cols = { gridTemplateColumns: `repeat(${weeks}, minmax(0, 1fr))` };
  const current = picked ?? best?.week ?? 1;

  return (
    <li className="grid gap-x-8 gap-y-3 border-b border-rule py-5 lg:grid-cols-[14rem_minmax(0,1fr)]">
      <div>
        <div className="flex items-baseline justify-between gap-3 lg:block">
          <h3 className="score text-3xl">{season}</h3>
          <p className="tabular-nums text-muted lg:mt-1">
            <span className="font-semibold text-ink">{fmtNum(total)} Punkte</span> in {starts.length} {starts.length === 1 ? "Start" : "Starts"}
            {starts.length > 0 && <>, Ø {fmtNum(total / starts.length)}</>}
          </p>
        </div>
        <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
          {owners.map((m) => <li key={m} className="flex items-center gap-1.5 text-sm font-semibold"><Helmet id={m} size={18} />{m}</li>)}
        </ul>
      </div>

      <div className="min-w-0">
        {/* points week by week: full bars were in the lineup, outlined ones on the bench */}
        <div role="group" aria-label={`${season}, Punkte pro Woche`} className="relative grid h-24 items-end border-b border-rule-2" style={cols}
          onKeyDown={(e) => {
            const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
            if (!step) return;
            e.preventDefault();
            let w = current + step;
            while (w >= 1 && w <= weeks && !byWeek.has(w)) w += step;
            if (!byWeek.has(w)) return;
            setPicked(w);
            e.currentTarget.querySelector<HTMLButtonElement>(`[data-week="${w}"]`)?.focus();
          }}>
          {[10, 20, 30, 40].filter((v) => v < top).map((v) => (
            <span key={v} aria-hidden className="pointer-events-none absolute inset-x-0 border-t border-dashed border-rule" style={{ bottom: `${(v / top) * 100}%` }}>
              <span className="absolute -top-2 right-full mr-1 text-xs tabular-nums text-muted max-lg:hidden">{v}</span>
            </span>
          ))}
          {Array.from({ length: weeks }, (_, i) => {
            const g = byWeek.get(i + 1);
            if (!g) return <span key={i} />;
            const color = MANAGER_COLORS[g.manager_id];
            const on = shown?.week === g.week;
            return (
              <button key={i} type="button" data-week={g.week} tabIndex={g.week === current ? 0 : -1} aria-pressed={picked === g.week}
                aria-label={`Woche ${g.week}: ${fmtNum(g.points)} Punkte für ${g.manager_id}, ${g.is_starter ? "aufgestellt" : "auf der Bank"}`}
                onClick={() => setPicked(g.week)} onPointerEnter={(e) => e.pointerType === "mouse" && setPicked(g.week)}
                className={`relative flex h-full items-end justify-center px-px sm:px-1 ${on ? "bg-surface-2" : ""}`}>
                <span className="block w-full max-w-8 border-2" style={{
                  height: `${(Math.max(0, g.points) / top) * 100}%`, minHeight: 4,
                  borderColor: g.points < 0 ? "var(--color-bad)" : color,
                  background: g.is_starter ? (g.points < 0 ? "var(--color-bad)" : color) : "transparent",
                }} />
              </button>
            );
          })}
        </div>
        {/* who owned him */}
        <div aria-hidden className="mt-1 grid h-6" style={cols}>
          {stints(games).map((s) => (
            <span key={s.from} className="flex items-center overflow-hidden whitespace-nowrap border-r-2 border-paper px-1.5 text-xs font-bold"
              style={{ gridColumn: `${s.from} / ${s.to + 1}`, gridRow: 1, background: MANAGER_COLORS[s.manager_id], color: MANAGER_INK[s.manager_id] }}>
              {s.weeks >= 3 ? s.manager_id : ""}
            </span>
          ))}
        </div>
        {/* draft, waiver, drop and trade in the week they happened */}
        <div aria-hidden className="mt-1 grid min-h-5" style={cols}>
          {[...marks].map(([w, list]) => (
            <span key={w} className="flex flex-col items-center gap-0.5" style={{ gridColumn: w, gridRow: 1 }}>
              {[...new Set(list.map((e) => (e.kind === "trade_out" ? "trade_in" : e.kind)))].map((kind) => {
                const Icon = ICONS[kind];
                return <span key={kind} title={list.map(sentence).join(". ")} className="flex h-5 w-5 max-w-full items-center justify-center rounded-[var(--radius-pill)] bg-ink text-paper"><Icon size={13} strokeWidth={3} /></span>;
              })}
            </span>
          ))}
        </div>
        <div aria-hidden className="grid text-center text-xs tabular-nums text-muted" style={cols}>
          {Array.from({ length: weeks }, (_, i) => <span key={i} className={i % 2 ? "max-sm:invisible" : ""}>{i + 1}</span>)}
        </div>

        <p className="mt-2 min-h-11 text-sm" aria-live="polite">
          {shown ? (
            <>
              <span className="text-muted">{picked === null ? "Bestes Spiel, " : ""}Woche {shown.week}: </span>
              <b className="tabular-nums">{fmtNum(shown.points)} Punkte</b> für {shown.manager_id}, {shown.is_starter ? "aufgestellt" : "auf der Bank"}
            </>
          ) : <span className="text-muted">In dieser Saison stand er in keiner Aufstellung.</span>}
        </p>
        {draft && <p className="text-sm">{sentence(draft)}</p>}
        <details className="group text-sm">
          <summary className="more cursor-pointer list-none [&::-webkit-details-marker]:hidden">
            <span className="group-open:hidden">Alle Bewegungen der Saison zeigen</span>
            <span className="hidden group-open:inline">Bewegungen ausblenden</span>
          </summary>
          <ol className="border-t border-rule">{items.map((it, i) => <Item key={i} it={it} />)}</ol>
        </details>
      </div>
    </li>
  );
}

// The player's way through the league, newest season first. All seasons share one scale.
export default function Career({ events, games }: { events: PlayerEvent[]; games: PlayerGame[] }) {
  const [all, setAll] = useState(false);
  const seasons = timeline(events, games);
  const weeks = Math.max(16, ...games.map((g) => g.week));
  const top = Math.max(10, ...games.map((g) => g.points));
  const visible = all ? seasons : seasons.slice(0, 4);

  return (
    <section>
      <h2 className="section-title">Seine Reise durch die Liga</h2>
      <p className="mt-2 max-w-[62ch] text-muted">
        Jeder Balken ist eine Woche: gefüllt, wenn er aufgestellt war, nur umrandet von der Bank. Das Band darunter zeigt, wem er gehörte.
      </p>
      <ul aria-label="Zeichen" className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">
        {MARKS.map(({ kinds, label }) => {
          const Icon = ICONS[kinds[0]];
          return (
            <li key={label} className="flex items-center gap-2">
              <span aria-hidden className="flex h-5 w-5 items-center justify-center rounded-[var(--radius-pill)] bg-ink text-paper"><Icon size={13} strokeWidth={3} /></span>
              {label}
            </li>
          );
        })}
      </ul>
      {seasons.length === 0 && <p className="mt-5 text-muted">Von ihm ist noch nichts verzeichnet.</p>}
      <ol className="mt-5 border-t-2 border-ink">
        {visible.map(({ season, items }) => (
          <Season key={season} season={season} items={items} weeks={weeks} top={top}
            games={games.filter((g) => g.season_year === season)} events={events.filter((e) => e.season_year === season)} />
        ))}
      </ol>
      {seasons.length > visible.length && (
        <button type="button" className="btn mt-5 w-full sm:w-auto" onClick={() => setAll(true)}>
          Mehr zeigen ({seasons.length - visible.length} frühere Saisons)
        </button>
      )}
    </section>
  );
}
