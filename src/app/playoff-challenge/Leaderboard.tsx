"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronRight } from "lucide-react";
import { CURRENT_SEASON } from "@/lib/constants";
import {
  ROUNDS, ROUND_LABELS, SLOTS, formatPts, groupLineups, rankEntries, scoreEntry, type ScoredEntry,
} from "@/lib/playoffChallenge";
import type { ChallengeData } from "./ChallengeApp";
import PlayerImage, { TeamLogo, TileBox } from "./PlayerImage";
import { MultChip, ROUND_SHORT, SLOT_LABELS } from "./shared";

// One shade per round, so the bar shows where the points came from
const ROUND_FILL: Record<number, string> = { 1: "bg-cool", 2: "bg-faint", 3: "bg-ink-2", 4: "bg-accent" };

export default function Leaderboard({ data, ownEntryId, onJoin }: { data: ChallengeData; ownEntryId: string | null; onJoin?: () => void }) {
  const { entries, publicRows, points, players, pointsFailed, games } = data;
  const [open, setOpen] = useState<Set<string>>(new Set());

  const rows = useMemo(() => {
    const grouped = groupLineups(publicRows);
    const scored = entries.map((e) => ({ ...e, ...scoreEntry(grouped[e.id] ?? {}, points) }));
    return rankEntries(scored);
  }, [entries, publicRows, points]);
  const byId = useMemo(() => new Map(players.map((p) => [p.player_id, p])), [players]);
  const roundDone = (r: number) => games.some((g) => g.round === r) && games.filter((g) => g.round === r).every((g) => g.final);

  const toggle = (id: string) => setOpen((s) => { const n = new Set(s); if (!n.delete(id)) n.add(id); return n; });

  if (entries.length === 0 && data.season < CURRENT_SEASON) {
    return (
      <div className="cell max-w-2xl p-5">
        <p>In den Playoffs {data.season} hat niemand mitgespielt.</p>
        <Link href="/playoff-challenge" className="more">Zur aktuellen Challenge</Link>
      </div>
    );
  }

  if (entries.length === 0) {
    return (
      <div className="turf max-w-2xl space-y-5 rounded-[var(--radius-card)] px-4 py-8 sm:px-8">
        <h2 className="display-title text-2xl sm:text-3xl">Noch niemand dabei</h2>
        <p>Das erste Team gehört dir.</p>
        {onJoin && <button type="button" className="btn-primary" onClick={onJoin}>Jetzt mitspielen</button>}
      </div>
    );
  }

  const best = (s: ScoredEntry) => {
    let top: { id: string; total: number } | null = null;
    for (const r of ROUNDS) for (const x of s.perRound[r]?.slots ?? []) {
      if (x.base !== null && x.base > 0 && (!top || x.total > top.total)) top = { id: x.playerId, total: x.total };
    }
    return top ? byId.get(top.id) : undefined;
  };
  const leader = Math.max(1, rows[0]?.total ?? 0);

  return (
    <div className="max-w-4xl space-y-3">
      {pointsFailed && (
        <p role="status" className="border-l-4 border-bad py-1 pl-3 text-sm">
          Die Punkte konnten gerade nicht von Sleeper geladen werden. Fehlende Punkte zählen vorerst als 0.
        </p>
      )}
      <ol aria-label="Rangliste" className="border-t-2 border-ink">
        {rows.map((e, i) => {
          const isOpen = open.has(e.id);
          const own = e.id === ownEntryId;
          const top = best(e);
          const above = own ? [...rows.slice(0, i)].reverse().find((o) => o.place < e.place) : undefined;
          const played = ROUNDS.filter((r) => e.perRound[r] && points[r]);
          return (
            <li key={e.id} className="border-b border-rule">
              <button type="button" aria-expanded={isOpen} onClick={() => toggle(e.id)}
                className={`grid min-h-16 w-full grid-cols-[1.75rem_2.75rem_minmax(0,1fr)_auto] items-center gap-x-2 py-2.5 pl-2 pr-1 text-left hover:bg-surface-2 sm:gap-x-4 ${own ? "shadow-[inset_4px_0_0_var(--color-accent)]" : ""}`}>
                <span className={`score text-2xl ${e.place <= 3 ? "" : "text-muted"}`}><span className="sr-only">Platz </span>{e.place}</span>
                {top ? <PlayerImage player={top} size={44} /> : <TileBox size={44} />}
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-x-2">
                    <span className="font-bold leading-tight [overflow-wrap:anywhere]">{e.name}</span>
                    {own && <span className="text-xs text-muted">du</span>}
                    {isOpen ? <ChevronDown size={14} aria-hidden className="shrink-0 text-muted" /> : <ChevronRight size={14} aria-hidden className="shrink-0 text-muted" />}
                  </span>
                  <span aria-hidden className="yardlines mt-1.5 flex h-2.5 w-full gap-0.5 bg-paper-3 [--yard-line:var(--color-paper)]">
                    {played.map((r) => <span key={r} className={ROUND_FILL[r]} style={{ width: `${(Math.max(0, e.perRound[r].total) / leader) * 100}%` }} />)}
                  </span>
                  {played.length > 0 && (
                    <span className="mt-1.5 flex flex-wrap gap-x-4 text-xs text-muted">
                      {played.map((r) => (
                        <span key={r} className="flex items-center gap-1.5 whitespace-nowrap">
                          <span aria-hidden className={`size-2 ${ROUND_FILL[r]}`} />
                          <span className="md:hidden">{ROUND_SHORT[r]}</span><span className="hidden md:inline">{ROUND_LABELS[r]}</span>
                          <span className="measured text-ink">{formatPts(e.perRound[r].total)}</span>
                        </span>
                      ))}
                    </span>
                  )}
                  {above && (
                    <span className="mt-1 block text-xs text-muted">
                      <span className="measured">{formatPts(above.total - e.total)}</span> hinter Platz <span className="measured">{above.place}</span>
                    </span>
                  )}
                </span>
                <span className="score text-right text-2xl sm:text-3xl">{formatPts(e.total)}<span className="sr-only"> Punkte</span></span>
              </button>
              {isOpen && (
                <div className="bg-paper-2 px-3 py-4 sm:px-6">
                  {Object.keys(e.perRound).length === 0 ? (
                    <p className="text-sm text-muted">Noch keine Spieler sichtbar. Sie erscheinen, sobald ihr Spiel beginnt.</p>
                  ) : (
                    <div className="grid gap-x-10 gap-y-6 md:grid-cols-2">
                      {ROUNDS.filter((r) => e.perRound[r]).map((r) => {
                        const hidden = roundDone(r) ? 0 : SLOTS.length - e.perRound[r].slots.length;
                        return (
                          <div key={r} className="min-w-0">
                            <div className="flex items-baseline justify-between gap-3 border-b-2 border-ink pb-1">
                              <h3 className="text-sm font-bold">{ROUND_LABELS[r]}</h3>
                              <span className="score text-xl">{points[r] ? formatPts(e.perRound[r].total) : "–"}</span>
                            </div>
                            {hidden > 0 && <p className="mt-1 text-xs text-muted">{hidden} Spieler noch verborgen oder offen</p>}
                            <ul>
                              {e.perRound[r].slots.map((s) => {
                                const p = byId.get(s.playerId);
                                return (
                                  <li key={s.slot} className="flex min-h-12 items-center gap-2 border-b border-rule py-1.5 text-sm">
                                    <span className="w-10 shrink-0 text-muted">{SLOT_LABELS[s.slot]}</span>
                                    {p ? <PlayerImage player={p} size={32} /> : <TileBox size={32} />}
                                    <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2">
                                      <span className="min-w-0">{p?.name ?? s.playerId}</span>
                                      {p && <TeamLogo team={p.team} />}
                                      <MultChip mult={s.mult} />
                                    </span>
                                    <span className="measured shrink-0 text-right font-bold">{points[r] ? formatPts(s.total) : "–"}</span>
                                  </li>
                                );
                              })}
                            </ul>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ol>
      <p className="text-sm text-muted">Aufstellungen werden pro Spieler sichtbar, sobald sein Spiel begonnen hat.</p>
    </div>
  );
}
