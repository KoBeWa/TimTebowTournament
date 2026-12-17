"use client";

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Check, Search, X } from "lucide-react";
import { opponentOf, type PcGame, type PcPlayer } from "@/lib/playoffChallenge";
import PlayerImage, { TeamLogo } from "./PlayerImage";
import { Kickoff } from "./shared";

export type PickerCandidate = {
  player: PcPlayer;
  game: PcGame | undefined;
  bye: boolean;
  mult: number;
  /** in another slot of the draft */
  taken: boolean;
  /** sort weight, higher first */
  weight: number;
};

const DESKTOP = "(min-width: 1024px)";
function useIsDesktop() {
  return useSyncExternalStore(
    (cb) => { const m = window.matchMedia(DESKTOP); m.addEventListener("change", cb); return () => m.removeEventListener("change", cb); },
    () => window.matchMedia(DESKTOP).matches,
    () => false,
  );
}

const FOCUSABLE = 'button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** Picker for one slot. A bottom sheet on phones, the sticky right-hand panel from lg. */
export default function PlayerPicker({ title, candidates, teams, selectedId, focusSearch, onPick, onClear, onClose }: {
  title: string;
  candidates: PickerCandidate[];
  teams: string[];
  selectedId: string;
  focusSearch?: boolean;
  onPick: (playerId: string) => void;
  onClear: () => void;
  onClose: () => void;
}) {
  const desktop = useIsDesktop();
  const [query, setQuery] = useState("");
  const [team, setTeam] = useState("");
  const rootRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLHeadingElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  // Sheet: focus moves in, Tab stays inside, Escape closes. Panel: Escape closes, focus is left alone.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (!desktop) headRef.current?.focus();
    else if (focusSearch) searchRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.preventDefault(); onClose(); return; }
      if (e.key !== "Tab" || desktop) return;
      const items = [...root.querySelectorAll<HTMLElement>(FOCUSABLE)];
      if (items.length === 0) return;
      const first = items[0], last = items[items.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || active === headRef.current || !root.contains(active))) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && (active === last || !root.contains(active))) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [desktop, focusSearch, onClose]);

  // The sheet covers the page: keep it from scrolling behind
  useEffect(() => {
    if (desktop) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [desktop]);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return candidates
      .filter((c) => (!team || c.player.team === team) && (!q || c.player.name.toLowerCase().includes(q) || c.player.team.toLowerCase().includes(q)))
      .sort((a, b) => Number(a.taken) - Number(b.taken) || b.weight - a.weight || a.player.name.localeCompare(b.player.name));
  }, [candidates, query, team]);

  const panel = (
    <div ref={rootRef} id="pc-picker" role={desktop ? "region" : "dialog"} aria-modal={desktop ? undefined : true} aria-label={title}
      className="fixed inset-x-0 bottom-0 z-[70] flex max-h-[85dvh] flex-col rounded-t-[var(--radius-card)] border-t border-border-strong bg-paper-2
        lg:static lg:z-auto lg:max-h-[calc(100dvh-3rem)] lg:rounded-[var(--radius-card)] lg:border lg:border-border">
      <div className="flex items-center justify-between gap-3 border-b border-border px-4">
        <h2 ref={headRef} tabIndex={-1} className="py-3 text-base font-medium tracking-[-0.01em] text-ink outline-none">{title}</h2>
        <button type="button" onClick={onClose} aria-label="Schließen"
          className="-mr-2 flex size-11 items-center justify-center rounded-[var(--radius-pill)] text-text-muted hover:bg-surface-2 hover:text-ink">
          <X size={18} aria-hidden />
        </button>
      </div>
      <div className="space-y-3 border-b border-border p-4">
        <div className="relative">
          <Search size={16} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
          <input ref={searchRef} type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Name oder Team suchen"
            aria-label="Spieler suchen" autoComplete="off"
            className="w-full rounded-[var(--radius-pill)] border bg-paper-3 py-0 pl-9 pr-3 text-sm text-ink placeholder:text-text-faint" />
        </div>
        {teams.length > 1 && (
          <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:overflow-visible lg:px-0" role="group" aria-label="Team filtern">
            {["", ...teams].map((t) => (
              <button key={t || "all"} type="button" aria-pressed={team === t} onClick={() => setTeam(t)}
                className={`flex min-h-11 shrink-0 items-center gap-1.5 rounded-[var(--radius-pill)] border px-3 text-sm lg:min-h-9 ${
                  team === t ? "border-border-strong bg-surface-3 text-ink" : "border-border text-text-muted hover:text-ink"}`}>
                {t ? <><TeamLogo team={t} size={16} />{t}</> : "Alle"}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)]">
        {selectedId && (
          <button type="button" onClick={onClear}
            className="flex min-h-12 w-full items-center gap-3 border-b border-border px-4 text-left text-sm text-text-secondary hover:bg-surface-2">
            <span aria-hidden className="flex size-10 shrink-0 items-center justify-center rounded-[6px] border border-dashed border-border-strong text-text-muted"><X size={16} /></span>
            Slot leeren
          </button>
        )}
        {rows.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-text-muted">Keine Treffer</p>
        ) : (
          <ul className="divide-y divide-border-light">
            {rows.map((c) => {
              const { player: p, game: g } = c;
              const selected = p.player_id === selectedId;
              const sub = c.bye ? "Bye in dieser Runde" : g ? <>{`gegen ${opponentOf(g, p.team)} · `}<Kickoff iso={g.kickoff} /></> : "Kein Spiel";
              const inner = (
                <>
                  <span aria-hidden className={`absolute inset-y-2 left-0 w-[3px] rounded-r-sm ${selected ? "bg-red" : "bg-transparent"}`} />
                  <PlayerImage player={p} size={40} dim={c.taken} />
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5">
                      <span className={`truncate text-sm font-medium ${c.taken ? "text-text-muted" : "text-ink"}`}>{p.name}</span>
                      <TeamLogo team={p.team} />
                    </span>
                    <span className="block text-xs leading-snug text-text-muted">
                      {sub}
                      {c.mult > 1 && !c.taken && <span className="text-text-secondary">{` · ×${c.mult} behalten`}</span>}
                    </span>
                  </span>
                  {c.taken && <span className="shrink-0 text-xs text-text-muted">schon im Team</span>}
                  {selected && <Check size={18} aria-hidden className="shrink-0 text-red" />}
                </>
              );
              return (
                <li key={p.player_id}>
                  {c.taken ? (
                    <div className="relative flex min-h-14 items-center gap-3 px-4 py-2">{inner}</div>
                  ) : (
                    <button type="button" onClick={() => onPick(p.player_id)} aria-pressed={selected}
                      className="relative flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left hover:bg-surface-2">{inner}</button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Phones: a solid dimmed backdrop, tap to close */}
      <div aria-hidden onClick={onClose} className="fixed inset-0 z-[60] bg-black/60 lg:hidden" />
      {panel}
    </>
  );
}
