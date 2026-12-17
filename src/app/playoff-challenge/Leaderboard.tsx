"use client";

import { Fragment, useMemo, useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import {
  ROUNDS, ROUND_LABELS, SLOTS, formatPts, groupLineups, rankEntries, scoreEntry, type ScoredEntry,
} from "@/lib/playoffChallenge";
import type { ChallengeData } from "./ChallengeApp";
import PlayerImage, { TeamLogo, TileBox } from "./PlayerImage";
import { MultChip, ROUND_SHORT, SLOT_LABELS } from "./shared";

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

  if (entries.length === 0) {
    return (
      <div className="cell-accent max-w-xl space-y-4 p-6">
        <p className="text-base text-ink">Noch niemand dabei. Das erste Team gehört dir.</p>
        {onJoin && <button type="button" className="btn-primary" onClick={onJoin}>Jetzt mitspielen</button>}
      </div>
    );
  }

  const cell = (s: ScoredEntry, r: number) => (s.perRound[r] && points[r] ? formatPts(s.perRound[r].total) : "–");
  const best = (s: ScoredEntry) => {
    let top: { id: string; total: number } | null = null;
    for (const r of ROUNDS) for (const x of s.perRound[r]?.slots ?? []) {
      if (x.base !== null && x.base > 0 && (!top || x.total > top.total)) top = { id: x.playerId, total: x.total };
    }
    return top ? byId.get(top.id) : undefined;
  };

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
              <th className="w-12 px-2 py-2.5 text-right font-normal sm:w-14 sm:px-4">Platz</th>
              <th className="px-4 py-2.5 font-normal">Name</th>
              {ROUNDS.map((r) => (
                <th key={r} className="hidden px-4 py-2.5 text-right font-normal md:table-cell">{ROUND_LABELS[r]}</th>
              ))}
              <th className="px-4 py-2.5 text-right font-normal">Gesamt</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((e, i) => {
              const isOpen = open.has(e.id);
              const own = e.id === ownEntryId;
              const top = best(e);
              const above = own ? [...rows.slice(0, i)].reverse().find((o) => o.place < e.place) : undefined;
              const roundParts = ROUNDS.filter((r) => e.perRound[r] && points[r]).map((r) => `${ROUND_SHORT[r]} ${formatPts(e.perRound[r].total)}`);
              return (
                <Fragment key={e.id}>
                  <tr className="border-b border-border-light last:border-0">
                    <td className={`measured px-2 py-2.5 text-right sm:px-4 ${e.place <= 3 ? "font-medium text-ink" : "text-text-muted"}`}>{e.place}</td>
                    <td className="w-full max-w-0 px-0 py-0 md:w-auto md:max-w-none">
                      <button type="button" aria-expanded={isOpen} onClick={() => toggle(e.id)}
                        className="flex min-h-14 w-full items-center gap-2 px-2 text-left hover:bg-surface-2 sm:gap-2.5 sm:px-4">
                        {isOpen ? <ChevronDown size={14} aria-hidden className="shrink-0 text-text-muted" /> : <ChevronRight size={14} aria-hidden className="shrink-0 text-text-muted" />}
                        <span aria-hidden className={`h-8 w-[3px] shrink-0 rounded-sm ${own ? "bg-red" : "bg-transparent"}`} />
                        {top && <PlayerImage player={top} size={28} />}
                        <span className="min-w-0">
                          <span className="flex items-center gap-2">
                            <span className="truncate font-medium text-ink">{e.name}</span>
                            {own && <span className="hidden text-xs text-text-muted md:inline">du</span>}
                          </span>
                          {(roundParts.length > 0 || own) && (
                            <span className="flex flex-wrap gap-x-2 text-xs text-text-muted md:hidden">
                              {own && <span>du</span>}
                              {roundParts.map((t) => <span key={t} className="measured">{t}</span>)}
                            </span>
                          )}
                          {above && (
                            <span className="block truncate text-xs text-text-muted">
                              <span className="measured">{formatPts(above.total - e.total)}</span> hinter Platz <span className="measured">{above.place}</span>
                            </span>
                          )}
                        </span>
                      </button>
                    </td>
                    {ROUNDS.map((r) => (
                      <td key={r} className="measured hidden px-4 py-2.5 text-right text-text-secondary md:table-cell">{cell(e, r)}</td>
                    ))}
                    <td className="measured px-2 py-2.5 text-right font-medium text-ink sm:px-4">{formatPts(e.total)}</td>
                  </tr>
                  {isOpen && (
                    <tr className="border-b border-border-light bg-paper-3">
                      <td />
                      <td colSpan={ROUNDS.length + 2} className="px-4 py-3">
                        <div className="w-0 min-w-full">
                        {Object.keys(e.perRound).length === 0 ? (
                          <p className="text-sm text-text-muted">Noch keine Spieler sichtbar. Sie erscheinen, sobald ihr Spiel beginnt.</p>
                        ) : (
                          <div className="space-y-5">
                            {ROUNDS.filter((r) => e.perRound[r]).map((r) => {
                              const hidden = roundDone(r) ? 0 : SLOTS.length - e.perRound[r].slots.length;
                              return (
                                <div key={r}>
                                  <div className="mb-1 flex items-baseline justify-between gap-3 text-sm">
                                    <span className="font-medium text-ink">{ROUND_LABELS[r]}</span>
                                    <span className="measured text-text-secondary">{points[r] ? formatPts(e.perRound[r].total) : "–"}</span>
                                  </div>
                                  {hidden > 0 && <p className="mb-1 text-xs text-text-muted">{hidden} Spieler noch verborgen oder offen</p>}
                                  <ul className="divide-y divide-border-light">
                                    {e.perRound[r].slots.map((s) => {
                                      const p = byId.get(s.playerId);
                                      return (
                                        <li key={s.slot} className="flex min-h-12 items-center gap-3 py-1.5 pl-3 text-sm sm:pl-0">
                                          <span className="w-8 shrink-0 text-xs text-text-muted sm:w-10 sm:text-sm">{SLOT_LABELS[s.slot]}</span>
                                          {p ? <PlayerImage player={p} size={32} /> : <TileBox size={32} />}
                                          <span className="flex min-w-0 flex-1 items-center gap-2">
                                            <span className="min-w-0 truncate text-ink">{p?.name ?? s.playerId}</span>
                                            {p && <span className="hidden shrink-0 sm:inline-flex"><TeamLogo team={p.team} /></span>}
                                            <span className="hidden sm:inline-flex"><MultChip mult={s.mult} /></span>
                                          </span>
                                          <span className="measured shrink-0 text-right text-ink">{points[r] ? formatPts(s.total) : "–"}</span>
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
