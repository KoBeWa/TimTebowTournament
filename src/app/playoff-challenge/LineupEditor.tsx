"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronRight, Lock, Plus } from "lucide-react";
import Tabs from "@/components/ui/Tabs";
import StatTile from "@/components/ui/StatTile";
import {
  ROUNDS, ROUND_LABELS, SLOTS, basePoints, formatPts, gameFor, groupLineups, multiplierFor, opponentOf,
  scoreEntry, slotPosition, streakAt, type PcPlayer, type RoundLineups, type Slot,
} from "@/lib/playoffChallenge";
import type { ChallengeData } from "./ChallengeApp";
import PlayerImage, { TeamLogo, TileBox } from "./PlayerImage";
import PlayerPicker, { type PickerCandidate } from "./PlayerPicker";
import { MultChip, SLOT_LABELS, countdown, friendlyError, nextKickoff, roundsWithGames, Kickoff } from "./shared";

type Entry = { id: string; name: string };
type Draft = Record<Slot, string>;
const emptyDraft = (): Draft => Object.fromEntries(SLOTS.map((s) => [s, ""])) as Draft;

export function LineupSkeleton() {
  return (
    <div role="status" aria-label="Lädt" className="space-y-4 motion-safe:animate-pulse motion-reduce:animate-none">
      <div className="h-11 w-72 max-w-full rounded-[var(--radius-pill)] border border-border bg-paper-3" />
      <div className="h-4 w-80 max-w-full rounded-sm bg-surface-2" />
      <ul className="cell divide-y divide-border-light">
        {Array.from({ length: 8 }, (_, i) => (
          <li key={i} className="flex min-h-16 items-center gap-3 px-4 py-2 md:gap-4">
            <div className="h-3 w-10 rounded-sm bg-surface-2" />
            <div className="size-12 rounded-[6px] bg-surface-2 md:size-14" />
            <div className="space-y-2">
              <div className="h-3 w-36 rounded-sm bg-surface-2" />
              <div className="h-3 w-24 rounded-sm bg-surface-3/40" />
            </div>
            <div className="ml-auto h-3 w-12 rounded-sm bg-surface-2" />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** The editor takes everything as props, so the preview can feed it without Supabase. */
export default function LineupEditor({ data, entry, saved, version, now, busy, onSave, onRename, initialRound, initialPicker }: {
  data: ChallengeData; entry: Entry; saved: RoundLineups; version: number; now: number; busy: boolean;
  /** resolves with an error message, or null on success */
  onSave: (round: number, lineup: Record<string, string | null>) => Promise<string | null>;
  onRename: (name: string) => Promise<string | null>;
  initialRound?: number; initialPicker?: Slot;
}) {
  const { games, teams, players, points, entries, publicRows } = data;
  const byId = useMemo(() => new Map(players.map((p) => [p.player_id, p])), [players]);
  const seedOf = useMemo(() => new Map(teams.map((t) => [t.team, t.seed])), [teams]);

  const rounds = useMemo(() => roundsWithGames(games), [games]);
  const defaultRound = useMemo(() => {
    const upcoming = ROUNDS.find((r) => games.some((g) => g.round === r && Date.parse(g.kickoff) > data.serverNow));
    return upcoming ?? rounds[rounds.length - 1] ?? 1;
  }, [games, data.serverNow, rounds]);

  const [round, setRound] = useState<number>(initialRound ?? defaultRound);
  const [edit, setEdit] = useState<{ key: string; values: Draft } | null>(null);
  const [active, setActive] = useState<Slot | null>(initialPicker ?? null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [renaming, setRenaming] = useState(false);
  const [keyOpen, setKeyOpen] = useState(false);
  const slotRefs = useRef<Partial<Record<Slot, HTMLButtonElement | null>>>({});

  const roundGames = games.filter((g) => g.round === round);
  const hasGames = roundGames.length > 0;
  const roundStart = hasGames ? Math.min(...roundGames.map((g) => Date.parse(g.kickoff))) : Infinity;
  const roundStarted = roundStart <= now;
  const roundEditable = roundGames.some((g) => Date.parse(g.kickoff) > now);
  const next = nextKickoff(games, round, now);

  const kickoffOf = useCallback((team: string, r: number) => {
    const g = gameFor(games, r, team);
    return g ? Date.parse(g.kickoff) : null;
  }, [games]);
  const isBye = useCallback((team: string, r: number) => r === 1 && !gameFor(games, 1, team) && seedOf.get(team) === 1, [games, seedOf]);
  const eligible = useCallback((p: PcPlayer, r: number) => {
    const k = kickoffOf(p.team, r);
    return k !== null ? k > now : isBye(p.team, r);
  }, [kickoffOf, isBye, now]);

  const savedRound = saved[round];
  const hasSaved = !!savedRound && Object.keys(savedRound).length > 0;

  // The draft belongs to one round and one saved state; a new one starts when either changes
  const key = `${round}:${version}`;
  const { initial, prefilled } = useMemo(() => {
    const d = emptyDraft();
    if (hasSaved) {
      for (const s of SLOTS) d[s] = savedRound?.[s] ?? "";
      return { initial: d, prefilled: false };
    }
    const prev = saved[round - 1];
    let any = false;
    if (prev) {
      for (const s of SLOTS) {
        const p = prev[s] ? byId.get(prev[s]!) : undefined;
        if (p && eligible(p, round)) { d[s] = p.player_id; any = true; }
      }
    }
    return { initial: d, prefilled: any };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, hasSaved, byId, saved]);
  const edited = !!edit && edit.key === key;
  const draft = edited ? edit.values : initial;
  const dirty = SLOTS.some((s) => draft[s] !== (savedRound?.[s] ?? ""));
  const filled = SLOTS.filter((s) => draft[s]).length;

  const lockedSlot = (s: Slot) => {
    const pid = savedRound?.[s];
    const p = pid ? byId.get(pid) : undefined;
    const k = p ? kickoffOf(p.team, round) : null;
    return k !== null && k <= now;
  };

  const activeRef = useRef<Slot | null>(null);
  useEffect(() => { activeRef.current = active; }, [active]);
  const closePicker = useCallback(() => {
    const s = activeRef.current;
    setActive(null);
    if (s) requestAnimationFrame(() => slotRefs.current[s]?.focus());
  }, []);

  const setSlot = (s: Slot, v: string) => {
    setMsg(null);
    setEdit({ key, values: { ...draft, [s]: v } });
    closePicker();
  };

  async function save() {
    setSaving(true); setMsg(null);
    const lineup: Record<string, string | null> = {};
    for (const s of SLOTS) lineup[s] = draft[s] || null;
    const err = await onSave(round, lineup);
    setMsg(err ? { ok: false, text: friendlyError(err) } : { ok: true, text: "Aufstellung gespeichert." });
    setSaving(false);
  }

  const candidatesFor = (s: Slot): PickerCandidate[] => {
    const pos = slotPosition(s);
    const takenBy = new Set(SLOTS.filter((o) => o !== s).map((o) => draft[o]).filter(Boolean));
    return players
      .filter((p) => p.position === pos && (p.player_id === draft[s] || eligible(p, round)))
      .map((p) => ({
        player: p,
        game: gameFor(games, round, p.team),
        bye: isBye(p.team, round),
        mult: multiplierFor(streakAt(saved, round, p.player_id)),
        taken: takenBy.has(p.player_id),
        weight: (points[round - 1]?.[p.player_id] ?? 0) + (saved[round - 1] && Object.values(saved[round - 1]).includes(p.player_id) ? 1000 : 0),
      }));
  };
  const pickerTeams = useMemo(() => {
    const set = new Set<string>();
    for (const p of players) if (eligible(p, round)) set.add(p.team);
    return [...set].sort();
  }, [players, eligible, round]);

  // Own score from own saved rows
  const own = useMemo(() => scoreEntry(saved, points), [saved, points]);
  const place = useMemo(() => {
    const grouped = groupLineups(publicRows);
    const others = entries.filter((e) => e.id !== entry.id).map((e) => scoreEntry(grouped[e.id] ?? {}, points).total);
    return 1 + others.filter((t) => t > own.total).length;
  }, [publicRows, points, entries, entry.id, own.total]);
  const roundTotal = own.perRound[round]?.total;

  const countdownText = !hasGames ? "Für diese Runde sind noch keine Spiele angesetzt."
    : next !== null ? `Nächster Anpfiff in ${countdown(next - now)}` : "Alle Spiele dieser Runde laufen oder sind vorbei";

  const nameLine = (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-text-muted">
      <span className="font-medium text-ink">{entry.name}</span>
      {!renaming && (
        <button type="button" onClick={() => setRenaming(true)} className="-my-2 min-h-11 text-text-muted underline underline-offset-2 hover:text-ink md:min-h-8">
          Teamname ändern
        </button>
      )}
    </div>
  );

  if (rounds.length === 0) {
    return (
      <div className="space-y-4">
        <div className="cell-accent p-5 text-sm text-text-secondary">
          <p className="font-medium text-ink">Die Playoffs haben noch nicht begonnen.</p>
          <p className="mt-1">Die Spielpaarungen stehen nach Woche 18 fest, dann öffnet sich die Aufstellung. Dein Team ist schon angemeldet.</p>
        </div>
        {nameLine}
        {renaming && <RenameForm entry={entry} onRename={onRename} onDone={() => setRenaming(false)} />}
        <div className="grid max-w-md grid-cols-2 gap-3"><StatTile label="Team" value={entry.name} /><StatTile label="Teilnehmer" value={entries.length} /></div>
      </div>
    );
  }

  const activeCandidates = active ? candidatesFor(active) : [];
  const saveBar = roundEditable && (
    <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-40 flex items-center justify-between gap-3 border-t border-border bg-paper-3 px-4 py-2
      lg:static lg:inset-auto lg:z-auto lg:justify-start lg:border-0 lg:bg-transparent lg:p-0">
      <div aria-live="polite" className="sr-only">{msg?.ok ? "Gespeichert" : ""}</div>
      <div className="min-w-0 text-sm">
        {msg ? <span role={msg.ok ? "status" : "alert"} className={msg.ok ? "text-text-secondary" : "text-negative"}>{msg.text}</span>
          : dirty ? <span className="whitespace-nowrap text-ink">Nicht gespeichert</span>
          : <span className="text-text-muted lg:hidden">Alles gespeichert</span>}
      </div>
      <button type="button" className="btn-primary order-first shrink-0 lg:order-none" disabled={saving || !dirty} onClick={save}>
        {saving ? "Speichert" : "Aufstellung speichern"}
      </button>
    </div>
  );

  return (
    <div className="space-y-4 pb-24 lg:pb-0">
      <div className="mx-auto grid max-w-[48rem] lg:mx-0 lg:max-w-none lg:gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className={`min-w-0 space-y-4 transition-opacity ${busy || saving ? "opacity-60" : ""}`} aria-busy={busy || saving}>
          <div className="max-sm:[&_[role=tab]]:px-2">
            <Tabs tabs={ROUNDS.map((r) => ({ key: r, label: ROUND_LABELS[r] }))} value={round}
              onChange={(r) => { setRound(r); setMsg(null); setActive(null); }} label="Runde" />
          </div>

          <div className="space-y-1 text-sm text-text-muted">
            {nameLine}
            {renaming && <RenameForm entry={entry} onRename={onRename} onDone={() => setRenaming(false)} />}
            <p>
              <span className="measured text-ink">{filled}</span> von 8 gesetzt
              {roundStarted && roundTotal !== undefined && <> · Runde <span className="measured text-ink">{formatPts(roundTotal)}</span> Punkte</>}
              <span className="lg:hidden"> · {countdownText}</span>
            </p>
          </div>

          {!hasGames ? (
            <div className="cell p-5 text-sm text-text-secondary">Für diese Runde sind noch keine Spiele angesetzt.</div>
          ) : (
            <>
              {prefilled && roundEditable && !edited && !msg && (
                <p role="status" className="text-sm text-text-secondary">Team aus der Vorrunde übernommen. Speichern nicht vergessen.</p>
              )}
              {!roundEditable && <p className="text-sm text-text-muted">Diese Runde ist gestartet. Alle Spieler sind gesperrt.</p>}
              <ul className="cell divide-y divide-border-light">
                {SLOTS.map((s) => (
                  <SlotRow key={s} slot={s} pid={draft[s]} byId={byId} games={games} round={round} now={now} points={points}
                    mult={draft[s] ? multiplierFor(streakAt(saved, round, draft[s])) : 1}
                    locked={lockedSlot(s) || !roundEditable} bye={(p) => isBye(p.team, round)} roundStarted={roundStarted}
                    activeNow={active === s}
                    buttonRef={(el) => { slotRefs.current[s] = el; }}
                    onOpen={(e) => { setMsg(null); setKeyOpen(e.detail === 0); setActive(s); }} />
                ))}
              </ul>
              <p className="text-sm text-text-muted">Spieler, die du behältst, zählen in der nächsten Runde doppelt.</p>
              {saveBar}
            </>
          )}
        </div>

        <aside className="min-w-0 lg:sticky lg:top-6 lg:self-start">
          {active ? (
            <PlayerPicker key={`${round}:${active}`} title={`${SLOT_LABELS[active]} wählen`} candidates={activeCandidates} teams={pickerTeams}
              selectedId={draft[active]} focusSearch={keyOpen} onPick={(id) => setSlot(active, id)} onClear={() => setSlot(active, "")} onClose={closePicker} />
          ) : (
            <div className="hidden space-y-3 lg:block">
              <div className="grid grid-cols-2 gap-3">
                <StatTile label="Diese Runde" value={roundStarted && roundTotal !== undefined ? formatPts(roundTotal) : "–"} hint={`Gesamt ${formatPts(own.total)}`} />
                <StatTile label="Platz" value={place} hint={`von ${entries.length}`} />
              </div>
              <div className="cell space-y-1 p-4 text-sm text-text-muted">
                <p><span className="measured text-ink">{filled}</span> von 8 gesetzt</p>
                <p>{countdownText}</p>
                {roundEditable && <p>Wähle links einen Slot, um einen Spieler zu setzen.</p>}
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

function SlotRow({ slot, pid, byId, games, round, now, points, mult, locked, bye, roundStarted, activeNow, buttonRef, onOpen }: {
  slot: Slot; pid: string; byId: Map<string, PcPlayer>; games: ChallengeData["games"]; round: number; now: number;
  points: ChallengeData["points"]; mult: number; locked: boolean; bye: (p: PcPlayer) => boolean; roundStarted: boolean;
  activeNow: boolean; buttonRef: (el: HTMLButtonElement | null) => void; onOpen: (e: React.MouseEvent) => void;
}) {
  const p = pid ? byId.get(pid) : undefined;
  const g = p ? gameFor(games, round, p.team) : undefined;
  const isBye = !!p && bye(p);
  const started = !!g && Date.parse(g.kickoff) <= now;
  const out = !!p && !g && !isBye;
  const showPts = !!p && (started || (isBye && roundStarted));
  const base = p && showPts ? basePoints(points, round, p.player_id) : null;
  const gridCls = "grid w-full grid-cols-[2.75rem_3rem_minmax(0,1fr)_auto] items-center gap-x-3 px-4 py-2 text-left md:grid-cols-[3.25rem_3.5rem_minmax(0,1fr)_auto] md:gap-x-4";
  const label = <span className="text-sm text-text-muted">{SLOT_LABELS[slot]}</span>;

  const body = !p ? (
    <>
      {label}
      <TileBox size={48}>{locked ? null : <Plus size={18} />}</TileBox>
      <span className="text-sm text-text-secondary">{locked ? "Kein Spieler" : "Spieler wählen"}</span>
      {locked ? <span /> : <ChevronRight size={16} aria-hidden className="text-text-faint" />}
    </>
  ) : (
    <>
      {label}
      <PlayerImage player={p} size={48} dim={locked} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="truncate text-sm font-medium text-ink md:text-base">{p.name}</span>
          <MultChip mult={mult} />
        </span>
        <span className="mt-0.5 flex min-w-0 items-center gap-1.5 text-xs text-text-muted">
          <span className="hidden sm:inline-flex"><TeamLogo team={p.team} /></span>
          {out ? <span className="truncate text-negative">Ausgeschieden, bitte ersetzen</span>
            : isBye ? <span className="truncate">Bye, zählt in Runde 2 doppelt</span>
            : g ? <span className="truncate">{`gegen ${opponentOf(g, p.team)} · `}<Kickoff iso={g.kickoff} /></span>
            : <span className="truncate">{p.team}, kein Spiel</span>}
          {started && !isBye && <span className="flex shrink-0 items-center gap-1"><Lock size={12} aria-hidden /><span className="sr-only sm:not-sr-only">Gesperrt</span></span>}
        </span>
      </span>
      <span className="flex items-center justify-end gap-2 text-right">
        {showPts && (
          <span className="measured text-sm text-ink">
            {base === null ? "–" : <>
              {mult > 1 && <span className="hidden text-text-muted md:inline">{formatPts(base)} × {mult} = </span>}
              {formatPts(base * mult)}
            </>}
          </span>
        )}
        {!locked && <ChevronRight size={16} aria-hidden className="shrink-0 text-text-faint" />}
      </span>
    </>
  );

  if (locked) return <li className={`min-h-16 ${gridCls}`}>{body}</li>;
  return (
    <li>
      <button type="button" ref={buttonRef} onClick={onOpen} aria-haspopup="dialog" aria-controls="pc-picker" aria-expanded={activeNow}
        aria-label={`${SLOT_LABELS[slot]}: ${p ? p.name : "leer"}, ändern`}
        className={`min-h-16 hover:bg-surface-2 ${gridCls} ${activeNow ? "bg-surface-2" : ""}`}>
        {body}
      </button>
    </li>
  );
}

function RenameForm({ entry, onRename, onDone }: { entry: Entry; onRename: (n: string) => Promise<string | null>; onDone: () => void }) {
  const [name, setName] = useState(entry.name);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null);
    const err = await onRename(name.trim());
    setBusy(false);
    if (err) setError(friendlyError(err)); else onDone();
  }
  return (
    <form onSubmit={submit} className="flex max-w-md flex-wrap items-end gap-2 py-1">
      <div className="min-w-0 flex-1 space-y-1">
        <label htmlFor="pc-rename" className="text-sm text-text-muted">Teamname (2 bis 30 Zeichen)</label>
        <input id="pc-rename" type="text" minLength={2} maxLength={30} required autoComplete="off" value={name} autoFocus
          onChange={(e) => setName(e.target.value)} className="w-full rounded-[var(--radius-pill)] border bg-paper-3 px-3 text-sm text-ink" />
      </div>
      <button type="submit" className="btn" disabled={busy || name.trim() === entry.name}>{busy ? "Speichert" : "Umbenennen"}</button>
      <button type="button" className="btn" onClick={onDone}>Abbrechen</button>
      {error && <p role="alert" className="basis-full text-sm text-negative">{error}</p>}
    </form>
  );
}
