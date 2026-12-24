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
import Formation, { useMedia } from "./Formation";
import PlayerImage, { Cutout, TeamLogo, TileBox } from "./PlayerImage";
import PlayerPicker, { type PickerCandidate } from "./PlayerPicker";
import { MultChip, SLOT_LABELS, countdown, friendlyError, lastName, nextKickoff, roundsWithGames, Kickoff } from "./shared";

type Entry = { id: string; name: string };
type Draft = Record<Slot, string>;
const emptyDraft = (): Draft => Object.fromEntries(SLOTS.map((s) => [s, ""])) as Draft;

export function LineupSkeleton() {
  return (
    <div role="status" aria-label="Lädt" className="space-y-4 motion-safe:animate-pulse">
      <div className="h-11 w-72 max-w-full border-b border-rule-2" />
      <div className="h-4 w-80 max-w-full rounded-[var(--radius-pill)] bg-rule" />
      <div className="relative h-96 overflow-hidden rounded-[var(--radius-card)] bg-rule">
        <div className="absolute inset-x-3 top-1/4 h-1 bg-paper" />
      </div>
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
  const field = useMedia("(min-width: 768px)");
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
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted">
      <span className="font-medium text-ink">{entry.name}</span>
      {!renaming && (
        <button type="button" onClick={() => setRenaming(true)} className="-my-2 min-h-11 text-muted underline underline-offset-2 hover:text-ink md:min-h-8">
          Teamname ändern
        </button>
      )}
    </div>
  );

  if (rounds.length === 0) {
    return (
      <div className="space-y-6">
        <section className="turf overflow-hidden rounded-[var(--radius-card)]">
          <div className="px-4 py-6 sm:px-8">
            <h2 className="display-title text-2xl sm:text-4xl">Die Playoffs haben noch nicht begonnen</h2>
            <p className="mt-3 max-w-[56ch] text-muted">Die Spielpaarungen stehen nach Woche 18 fest, dann öffnet sich die Aufstellung. Dein Team ist schon angemeldet.</p>
          </div>
          <Formation label="Deine acht Plätze">
            {(slot) => (
              <div className="flex flex-col items-center gap-1">
                <span aria-hidden className="size-9 rounded-full border-2 border-dashed border-chalk sm:size-12" />
                <span className="text-xs font-bold sm:text-sm">{SLOT_LABELS[slot]}</span>
              </div>
            )}
          </Formation>
        </section>
        {nameLine}
        {renaming && <RenameForm entry={entry} onRename={onRename} onDone={() => setRenaming(false)} />}
        <div className="grid max-w-md grid-cols-2 gap-6"><StatTile label="Team" value={entry.name} /><StatTile label="Teilnehmer" value={entries.length} /></div>
      </div>
    );
  }

  const activeCandidates = active ? candidatesFor(active) : [];
  const saveBar = roundEditable && (
    <div className="fixed inset-x-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-40 flex items-center justify-between gap-3 border-t border-rule-2 bg-paper-2 px-4 py-2
      lg:static lg:inset-auto lg:z-auto lg:justify-start lg:border-0 lg:bg-transparent lg:p-0">
      <div aria-live="polite" className="sr-only">{msg?.ok ? "Gespeichert" : ""}</div>
      <div className={`min-w-0 text-sm ${!msg && !dirty ? "lg:hidden" : ""}`}>
        {msg ? <span role={msg.ok ? "status" : "alert"} className={msg.ok ? "text-ink-2" : "text-bad"}>{msg.text}</span>
          : dirty ? <span className="whitespace-nowrap text-ink">Nicht gespeichert</span>
          : <span className="text-muted lg:hidden">Alles gespeichert</span>}
      </div>
      <button type="button" className="btn-primary order-first shrink-0 lg:order-none" disabled={saving || !dirty} onClick={save}>
        {saving ? "Speichert" : "Aufstellung speichern"}
      </button>
    </div>
  );

  const slotProps = (s: Slot) => ({
    ...slotState(s),
    activeNow: active === s,
    buttonRef: (el: HTMLButtonElement | null) => { slotRefs.current[s] = el; },
    onOpen: (e: React.MouseEvent) => { setMsg(null); setKeyOpen(e.detail === 0); setActive(s); },
  });
  function slotState(slot: Slot): SlotState {
    const p = draft[slot] ? byId.get(draft[slot]) : undefined;
    const g = p ? gameFor(games, round, p.team) : undefined;
    const bye = !!p && isBye(p.team, round);
    const started = !!g && Date.parse(g.kickoff) <= now;
    const showPts = !!p && (started || (bye && roundStarted));
    return {
      slot, p, g, bye, started, showPts,
      out: !!p && !g && !bye,
      base: p && showPts ? basePoints(points, round, p.player_id) : null,
      mult: draft[slot] ? multiplierFor(streakAt(saved, round, draft[slot])) : 1,
      locked: lockedSlot(slot) || !roundEditable,
    };
  }

  const head = (
    <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
      <div>
        <h2 className="display-title text-2xl">{ROUND_LABELS[round]}</h2>
        <p className="mt-1 text-sm text-muted">{countdownText}</p>
      </div>
      {roundStarted && roundTotal !== undefined && (
        <p className="text-right"><span className="score block text-4xl">{formatPts(roundTotal)}</span><span className="text-sm text-muted">Punkte in dieser Runde</span></p>
      )}
    </div>
  );

  return (
    <div className="space-y-4 pb-24 lg:pb-0">
      <div className="max-sm:[&_[role=tab]]:px-2 max-sm:[&_[role=tab]]:text-sm">
        <Tabs tabs={ROUNDS.map((r) => ({ key: r, label: ROUND_LABELS[r] }))} value={round}
          onChange={(r) => { setRound(r); setMsg(null); setActive(null); }} label="Runde" />
      </div>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className={`min-w-0 space-y-4 transition-opacity ${busy || saving ? "opacity-60" : ""}`} aria-busy={busy || saving}>
          <div className="space-y-1 text-sm text-muted">
            {nameLine}
            {renaming && <RenameForm entry={entry} onRename={onRename} onDone={() => setRenaming(false)} />}
            <p>
              <span className="measured font-bold text-ink">{filled}</span> von 8 gesetzt
              <span className="md:hidden">
                {roundStarted && roundTotal !== undefined && <>, Runde <span className="measured font-bold text-ink">{formatPts(roundTotal)}</span> Punkte</>}
              </span>
            </p>
            <p className="md:hidden">{countdownText}</p>
          </div>

          {!hasGames ? (
            <p className="border-t-2 border-ink py-4">Für diese Runde sind noch keine Spiele angesetzt.</p>
          ) : (
            <>
              {prefilled && roundEditable && !edited && !msg && (
                <p role="status" className="text-sm font-semibold">Team aus der Vorrunde übernommen. Speichern nicht vergessen.</p>
              )}
              {!roundEditable && <p className="text-sm text-muted">Diese Runde ist gestartet. Alle Spieler sind gesperrt.</p>}
              {field ? (
                <Formation head={head} label="Deine Aufstellung">{(s) => <Spot {...slotProps(s)} />}</Formation>
              ) : (
                <ul className="border-t-2 border-ink">{SLOTS.map((s) => <SlotRow key={s} {...slotProps(s)} />)}</ul>
              )}
              <p className="text-sm text-muted">Spieler, die du behältst, zählen in der nächsten Runde doppelt.</p>
              {saveBar}
            </>
          )}
        </div>

        <aside className="min-w-0 lg:sticky lg:top-20 lg:self-start">
          {active ? (
            <PlayerPicker key={`${round}:${active}`} title={`${SLOT_LABELS[active]} wählen`} candidates={activeCandidates} teams={pickerTeams}
              selectedId={draft[active]} focusSearch={keyOpen} onPick={(id) => setSlot(active, id)} onClear={() => setSlot(active, "")} onClose={closePicker} />
          ) : (
            <div className="hidden space-y-6 lg:block">
              <StatTile label="Diese Runde" value={roundStarted && roundTotal !== undefined ? formatPts(roundTotal) : "–"} hint={`Gesamt ${formatPts(own.total)}`} />
              <StatTile label="Platz" value={place} hint={`von ${entries.length}`} />
              {roundEditable && <p className="text-sm text-muted">Wähle einen Platz auf dem Feld, um einen Spieler zu setzen.</p>}
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

type SlotState = {
  slot: Slot; p: PcPlayer | undefined; g: ReturnType<typeof gameFor>; bye: boolean; started: boolean; showPts: boolean;
  out: boolean; base: number | null; mult: number; locked: boolean;
};
type SlotProps = SlotState & {
  activeNow: boolean; buttonRef: (el: HTMLButtonElement | null) => void; onOpen: (e: React.MouseEvent) => void;
};

const buttonProps = ({ slot, p, activeNow, buttonRef, onOpen }: SlotProps) => ({
  type: "button" as const, ref: buttonRef, onClick: onOpen, "aria-haspopup": "dialog" as const,
  "aria-controls": "pc-picker", "aria-expanded": activeNow, "aria-label": `${SLOT_LABELS[slot]}: ${p ? p.name : "leer"}, ändern`,
});

/** One place in the formation */
function Spot(props: SlotProps) {
  const { slot, p, g, bye, started, showPts, out, base, mult, locked, activeNow } = props;
  const body = (
    <>
      <span className="flex h-16 items-end justify-center lg:h-20">
        {p ? <Cutout player={p} className="h-16 lg:h-20" /> : (
          <span aria-hidden className="flex size-14 items-center justify-center self-center rounded-full border-2 border-dashed border-chalk">
            {locked ? null : <Plus size={22} />}
          </span>
        )}
      </span>
      <span className="block w-full border-t-2 border-chalk bg-turf-deep px-1 py-1.5 text-center leading-tight">
        <span className="block text-sm font-bold [overflow-wrap:anywhere]">{p ? lastName(p.name) : locked ? "Kein Spieler" : "Wählen"}</span>
        <span className="mt-0.5 block text-xs text-muted">
          {SLOT_LABELS[slot]}
          {p && (out ? <span className="block text-bad">Ausgeschieden, bitte ersetzen</span>
            : bye ? <span className="block">Bye, zählt in Runde 2 doppelt</span>
            : g ? <span className="block">gegen {opponentOf(g, p.team)}{!started && <><br /><Kickoff iso={g.kickoff} /></>}</span>
            : <span className="block">{p.team}, kein Spiel</span>)}
        </span>
        {(mult > 1 || showPts || (started && !bye)) && (
          <span className="mt-1 flex flex-wrap items-center justify-center gap-1.5">
            {showPts && <span className="score text-xl">{base === null ? "–" : formatPts(base * mult)}</span>}
            <MultChip mult={mult} />
            {started && !bye && <><Lock size={12} aria-hidden /><span className="sr-only">Gesperrt</span></>}
          </span>
        )}
      </span>
    </>
  );
  const cls = "mx-auto flex w-full max-w-[9.5rem] flex-col items-center px-0.5";
  if (locked) return <div className={cls}>{body}</div>;
  return (
    <button {...buttonProps(props)} className={`${cls} rounded-[var(--radius-card)] py-1 hover:bg-turf-deep ${activeNow ? "bg-turf-deep outline outline-2 outline-accent" : ""}`}>
      {body}
    </button>
  );
}

/** The same place as a line of a list, for phones */
function SlotRow(props: SlotProps) {
  const { slot, p, g, bye, started, showPts, out, base, mult, locked, activeNow } = props;
  const gridCls = "grid w-full grid-cols-[2.75rem_3rem_minmax(0,1fr)_auto] items-center gap-x-3 px-1 py-2 text-left";
  const label = <span className="text-sm font-bold text-muted">{SLOT_LABELS[slot]}</span>;

  const body = !p ? (
    <>
      {label}
      <TileBox size={48}>{locked ? null : <Plus size={18} />}</TileBox>
      <span className="text-sm text-ink-2">{locked ? "Kein Spieler" : "Spieler wählen"}</span>
      {locked ? <span /> : <ChevronRight size={16} aria-hidden className="text-muted" />}
    </>
  ) : (
    <>
      {label}
      <PlayerImage player={p} size={48} dim={locked} />
      <span className="min-w-0">
        <span className="flex flex-wrap items-center gap-x-2">
          <span className="font-bold leading-tight">{p.name}</span>
          <MultChip mult={mult} />
        </span>
        <span className="mt-0.5 flex min-w-0 flex-wrap items-center gap-x-1.5 text-xs text-muted">
          <TeamLogo team={p.team} />
          {out ? <span className="text-bad">Ausgeschieden, bitte ersetzen</span>
            : bye ? <span>Bye, zählt in Runde 2 doppelt</span>
            : g ? <span>gegen {opponentOf(g, p.team)}, <Kickoff iso={g.kickoff} /></span>
            : <span>{p.team}, kein Spiel</span>}
          {started && !bye && <span className="flex shrink-0 items-center gap-1"><Lock size={12} aria-hidden /><span className="sr-only">Gesperrt</span></span>}
        </span>
      </span>
      <span className="flex items-center justify-end gap-1 text-right">
        {showPts && <span className="score text-xl">{base === null ? "–" : formatPts(base * mult)}</span>}
        {!locked && <ChevronRight size={16} aria-hidden className="shrink-0 text-muted" />}
      </span>
    </>
  );

  if (locked) return <li className={`min-h-16 border-b border-rule ${gridCls}`}>{body}</li>;
  return (
    <li className="border-b border-rule">
      <button {...buttonProps(props)} className={`min-h-16 hover:bg-surface-2 ${gridCls} ${activeNow ? "bg-surface-2" : ""}`}>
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
        <label htmlFor="pc-rename" className="text-sm text-muted">Teamname (2 bis 30 Zeichen)</label>
        <input id="pc-rename" type="text" minLength={2} maxLength={30} required autoComplete="off" value={name} autoFocus
          onChange={(e) => setName(e.target.value)} className="w-full" />
      </div>
      <button type="submit" className="btn" disabled={busy || name.trim() === entry.name}>{busy ? "Speichert" : "Umbenennen"}</button>
      <button type="button" className="btn" onClick={onDone}>Abbrechen</button>
      {error && <p role="alert" className="basis-full text-sm text-bad">{error}</p>}
    </form>
  );
}
