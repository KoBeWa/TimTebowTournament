"use client";

import { Fragment, useMemo, useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import {
  ROUNDS, ROUND_LABELS, formatPts, groupLineups, rankEntries, scoreEntry, type ScoredEntry,
} from "@/lib/playoffChallenge";
import type { ChallengeData } from "./ChallengeApp";

export default function Leaderboard({ data, ownEntryId }: { data: ChallengeData; ownEntryId: string | null }) {
  const { entries, publicRows, points, players, pointsFailed } = data;
  const [open, setOpen] = useState<Set<string>>(new Set());

  const rows = useMemo(() => {
    const grouped = groupLineups(publicRows);
    const scored = entries.map((e) => ({ ...e, ...scoreEntry(grouped[e.id] ?? {}, points) }));
    return rankEntries(scored);
  }, [entries, publicRows, points]);
  const byId = useMemo(() => new Map(players.map((p) => [p.player_id, p])), [players]);

  const toggle = (id: string) => setOpen((s) => { const n = new Set(s); if (!n.delete(id)) n.add(id); return n; });

  if (entries.length === 0) {
    return <div className="cell p-6 text-sm text-text-secondary">Noch niemand hat sich angemeldet. Das erste Team gehört dir.</div>;
  }

  const cell = (s: ScoredEntry, r: number) => (s.perRound[r] ? formatPts(s.perRound[r].total) : "–");

  return (
    <div className="space-y-3">
      {pointsFailed && (
        <div role="status" className="cell p-4 text-sm text-text-secondary">
          Die Punkte konnten gerade nicht von Sleeper geladen werden. Fehlende Punkte zählen vorerst als 0.
        </div>
      )}
      <div className="cell overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b border-border text-text-muted">
              <th className="w-14 px-4 py-2.5 text-right font-normal">Platz</th>
              <th className="px-4 py-2.5 font-normal">Name</th>
              {ROUNDS.map((r) => (
                <th key={r} className="hidden px-4 py-2.5 text-right font-normal md:table-cell">{ROUND_LABELS[r]}</th>
              ))}
              <th className="px-4 py-2.5 text-right font-normal">Gesamt</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((e) => {
              const isOpen = open.has(e.id);
              const own = e.id === ownEntryId;
              return (
                <Fragment key={e.id}>
                  <tr className="border-b border-border-light last:border-0">
                    <td className="measured px-4 py-2.5 text-right text-text-secondary">{e.place}</td>
                    <td className="px-0 py-0">
                      <button type="button" aria-expanded={isOpen} onClick={() => toggle(e.id)}
                        className="flex min-h-11 w-full items-center gap-2 px-4 text-left hover:bg-surface-2">
                        {isOpen ? <ChevronDown size={14} aria-hidden className="shrink-0 text-text-muted" /> : <ChevronRight size={14} aria-hidden className="shrink-0 text-text-muted" />}
                        <span aria-hidden className={`h-4 w-[3px] shrink-0 rounded-sm ${own ? "bg-red" : "bg-transparent"}`} />
                        <span className="truncate font-medium text-ink">{e.name}</span>
                        {own && <span className="text-xs text-text-muted">du</span>}
                      </button>
                    </td>
                    {ROUNDS.map((r) => (
                      <td key={r} className="measured hidden px-4 py-2.5 text-right text-text-secondary md:table-cell">{cell(e, r)}</td>
                    ))}
                    <td className="measured px-4 py-2.5 text-right font-medium text-ink">{formatPts(e.total)}</td>
                  </tr>
                  {isOpen && (
                    <tr className="border-b border-border-light bg-paper-3">
                      <td />
                      <td colSpan={ROUNDS.length + 2} className="px-4 py-3">
                        {Object.keys(e.perRound).length === 0 ? (
                          <p className="text-sm text-text-muted">Noch keine Spieler sichtbar. Sie erscheinen, sobald ihr Spiel beginnt.</p>
                        ) : (
                          <div className="space-y-4">
                            {ROUNDS.filter((r) => e.perRound[r]).map((r) => (
                              <div key={r}>
                                <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
                                  <span className="font-medium text-ink">{ROUND_LABELS[r]}</span>
                                  <span className="measured text-text-secondary">{formatPts(e.perRound[r].total)}</span>
                                </div>
                                <ul className="divide-y divide-border-light">
                                  {e.perRound[r].slots.map((s) => {
                                    const p = byId.get(s.playerId);
                                    return (
                                      <li key={s.slot} className="flex items-center gap-3 py-1.5 text-sm">
                                        <span className="w-10 shrink-0 text-text-muted">{s.slot}</span>
                                        <span className="min-w-0 flex-1 truncate text-ink">
                                          {p?.name ?? s.playerId} <span className="text-text-muted">{p?.team}</span>
                                        </span>
                                        <span className="measured w-24 shrink-0 text-right text-text-secondary">
                                          {s.base === null ? "–" : formatPts(s.base)} × {s.mult}
                                        </span>
                                        <span className="measured w-14 shrink-0 text-right text-ink">{formatPts(s.total)}</span>
                                      </li>
                                    );
                                  })}
                                </ul>
                              </div>
                            ))}
                          </div>
                        )}
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-xs text-text-faint">Aufstellungen werden pro Spieler sichtbar, sobald sein Spiel begonnen hat.</p>
    </div>
  );
}
