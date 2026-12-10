"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import Tabs from "@/components/ui/Tabs";
import StatTile from "@/components/ui/StatTile";
import {
  ROUNDS, ROUND_LABELS, SLOTS, basePoints, formatKickoff, formatPts, gameFor, groupLineups, multiplierFor,
  opponentOf, scoreEntry, slotPosition, streakAt, type PcPlayer, type RoundLineups, type Slot,
} from "@/lib/playoffChallenge";
import { AuthPanel, RecoveryForm } from "./AuthPanel";
import type { ChallengeData } from "./ChallengeApp";

type Entry = { id: string; name: string };
type Draft = Record<Slot, string>;
const emptyDraft = (): Draft => Object.fromEntries(SLOTS.map((s) => [s, ""])) as Draft;

export default function MyTeam({ data, onEntry }: { data: ChallengeData; onEntry: (id: string | null) => void }) {
  const { season, serverNow, games, teams, players, publicRows, points } = data;
  const router = useRouter();

  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [recovery, setRecovery] = useState(false);
  const [entry, setEntry] = useState<Entry | null | undefined>(undefined);
  const [saved, setSaved] = useState<RoundLineups>({});
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [version, setVersion] = useState(0);
  const [now, setNow] = useState(serverNow);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 15000);
    setNow(Date.now());
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSession(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((event, s) => {
      if (event === "PASSWORD_RECOVERY") setRecovery(true);
      setSession(s);
    });
    return () => sub.subscription.unsubscribe();
  }, []);

  const userId = session?.user.id;

  const loadOwn = useCallback(async () => {
    if (!userId) return;
    setLoading(true); setLoadError(null);
    try {
      const { data: e, error } = await supabase.from("pc_entries").select("id, name").eq("season", season).eq("user_id", userId).maybeSingle();
      if (error) throw error;
      setEntry(e);
      if (e) {
        const { data: rows, error: err2 } = await supabase.from("pc_lineups").select("entry_id, round, slot, player_id").eq("entry_id", e.id);
        if (err2) throw err2;
        setSaved(groupLineups(rows ?? [])[e.id] ?? {});
        setVersion((v) => v + 1);
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : "Unbekannter Fehler");
    }
    setLoading(false);
  }, [season, userId]);

  useEffect(() => {
    if (session === undefined) return;
    if (!userId) { setEntry(undefined); setSaved({}); onEntry(null); return; }
    void loadOwn();
  }, [session, userId, loadOwn, onEntry]);

  useEffect(() => { onEntry(entry?.id ?? null); }, [entry, onEntry]);

  const signOut = async () => { await supabase.auth.signOut(); setEntry(undefined); setSaved({}); };

  if (session === undefined) return <div className="cell p-6 text-sm text-text-muted" role="status">Lädt</div>;

  const noGames = games.length === 0;
  return (
    <div className="space-y-6">
      {noGames && (
        <div className="cell-accent p-5 text-sm text-text-secondary">
          <p className="font-medium text-ink">Die Playoffs haben noch nicht begonnen.</p>
          <p className="mt-1">
            Die Spielpaarungen stehen nach Woche 18 fest, dann öffnet sich die Aufstellung. Registrieren und einen Teamnamen wählen kannst du schon jetzt.
          </p>
        </div>
      )}

      {recovery && session && (
        <RecoveryForm onDone={() => { setRecovery(false); }} />
      )}

      {!session && <AuthPanel />}

      {session && !recovery && (
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-text-muted">
          <span>Eingeloggt als <span className="text-ink">{session.user.email}</span></span>
          <button type="button" className="btn" onClick={signOut}>Abmelden</button>
        </div>
      )}

      {session && loadError && (
        <div role="alert" className="cell flex flex-wrap items-center gap-3 p-4 text-sm">
          <span className="text-negative">Das Team konnte nicht geladen werden: {loadError}</span>
          <button type="button" className="btn" onClick={() => void loadOwn()}>Erneut versuchen</button>
        </div>
      )}

      {session && !loadError && entry === undefined && <div className="cell p-6 text-sm text-text-muted" role="status">Lädt</div>}

      {session && entry === null && <JoinForm season={season} onJoined={() => void loadOwn()} />}

      {session && entry && (
        <Editor data={data} entry={entry} saved={saved} version={version} now={now} loading={loading}
          publicRows={publicRows} points={points} teams={teams} players={players}
          onSaved={async () => { await loadOwn(); router.refresh(); }}
          onRename={(name) => setEntry({ ...entry, name })} />
      )}
    </div>
  );
}

function JoinForm({ season, onJoined }: { season: number; onJoined: () => void }) {
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null);
    const { error } = await supabase.rpc("pc_join", { p_season: season, p_name: name });
    setBusy(false);
    if (error) setError(error.message); else onJoined();
  }
  return (
    <form onSubmit={submit} className="cell max-w-md space-y-3 p-5">
      <h2 className="text-lg font-medium tracking-[-0.01em] text-ink">Wie heißt dein Team?</h2>
      <div className="space-y-1">
        <label htmlFor="pc-teamname" className="text-sm text-text-muted">Teamname (2 bis 30 Zeichen)</label>
        <input id="pc-teamname" name="teamname" type="text" required minLength={2} maxLength={30} autoComplete="off" value={name}
          onChange={(e) => setName(e.target.value)} className="w-full rounded-[var(--radius-pill)] border bg-paper-3 px-3 text-sm text-ink" />
      </div>
      {error && <p role="alert" className="text-sm text-negative">{error}</p>}
      <button type="submit" disabled={busy} className="btn-primary">{busy ? "Einen Moment" : "Teilnehmen"}</button>
    </form>
  );
}

export function Editor({ data, entry, saved, version, now, loading, publicRows, points, teams, players, onSaved, onRename }: {
  data: ChallengeData; entry: Entry; saved: RoundLineups; version: number; now: number; loading: boolean;
  publicRows: ChallengeData["publicRows"]; points: ChallengeData["points"]; teams: ChallengeData["teams"]; players: PcPlayer[];
  onSaved: () => Promise<void>; onRename: (name: string) => void;
}) {
  const { season, games } = data;
  const byId = useMemo(() => new Map(players.map((p) => [p.player_id, p])), [players]);
  const seedOf = useMemo(() => new Map(teams.map((t) => [t.team, t.seed])), [teams]);

  const roundsWithGames = useMemo(() => ROUNDS.filter((r) => games.some((g) => g.round === r)), [games]);
  const defaultRound = useMemo(() => {
    const upcoming = ROUNDS.find((r) => games.some((g) => g.round === r && Date.parse(g.kickoff) > data.serverNow));
    return upcoming ?? roundsWithGames[roundsWithGames.length - 1] ?? 1;
  }, [games, data.serverNow, roundsWithGames]);

  const [round, setRound] = useState<number>(defaultRound);
  const [teamFilter, setTeamFilter] = useState("");
  const [edit, setEdit] = useState<{ key: string; values: Draft } | null>(null);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const roundGames = games.filter((g) => g.round === round);
  const hasGames = roundGames.length > 0;
  const roundStart = hasGames ? Math.min(...roundGames.map((g) => Date.parse(g.kickoff))) : Infinity;
  const roundStarted = roundStart <= now;
  const roundEditable = roundGames.some((g) => Date.parse(g.kickoff) > now);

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
  const draft = edit && edit.key === key ? edit.values : initial;

  const lockedSlot = (s: Slot) => {
    const pid = savedRound?.[s];
    const p = pid ? byId.get(pid) : undefined;
    const k = p ? kickoffOf(p.team, round) : null;
    return k !== null && k <= now;
  };

  const teamOptions = useMemo(() => {
    const set = new Set<string>();
    for (const p of players) if (eligible(p, round)) set.add(p.team);
    return [...set].sort();
  }, [players, eligible, round]);

  const optionsFor = (s: Slot) => {
    const pos = slotPosition(s);
    const taken = new Set(SLOTS.filter((o) => o !== s).map((o) => draft[o]).filter(Boolean));
    return players
      .filter((p) => p.position === pos && !taken.has(p.player_id) &&
        (p.player_id === draft[s] || (eligible(p, round) && (!teamFilter || p.team === teamFilter))))
      .sort((a, b) => a.team.localeCompare(b.team) || a.name.localeCompare(b.name));
  };

  const setSlot = (s: Slot, v: string) => {
    setMsg(null);
    setEdit({ key, values: { ...draft, [s]: v } });
  };

  async function save() {
    setSaving(true); setMsg(null);
    const lineup: Record<string, string | null> = {};
    for (const s of SLOTS) lineup[s] = draft[s] || null;
    const { error } = await supabase.rpc("pc_set_lineup", { p_season: season, p_round: round, p_lineup: lineup });
    if (error) setMsg({ ok: false, text: error.message });
    else { setMsg({ ok: true, text: "Aufstellung gespeichert." }); await onSaved(); }
    setSaving(false);
  }

  // Own score from own saved rows
  const own = useMemo(() => scoreEntry(saved, points), [saved, points]);
  const place = useMemo(() => {
    const grouped = groupLineups(publicRows);
    const others = data.entries.filter((e) => e.id !== entry.id).map((e) => scoreEntry(grouped[e.id] ?? {}, points).total);
    return 1 + others.filter((t) => t > own.total).length;
  }, [publicRows, points, data.entries, entry.id, own.total]);

  if (!roundsWithGames.length) {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3 sm:max-w-md"><StatTile label="Team" value={entry.name} /><StatTile label="Teilnehmer" value={data.entries.length} /></div>
        <RenameForm season={season} entry={entry} onRename={onRename} />
      </div>
    );
  }

  const roundTotal = own.perRound[round]?.total;

  return (
    <div className={`space-y-6 transition-opacity ${loading || saving ? "opacity-60" : ""}`} aria-busy={loading || saving}>
      <div className="grid grid-cols-2 gap-3 sm:max-w-xl sm:grid-cols-3">
        <div className="col-span-2 sm:col-span-1"><StatTile label="Team" value={entry.name} /></div>
        <StatTile label="Punkte" value={formatPts(own.total)} />
        <StatTile label="Platz" value={place} />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Tabs tabs={ROUNDS.map((r) => ({ key: r, label: ROUND_LABELS[r] }))} value={round}
          onChange={(r) => { setRound(r); setMsg(null); setTeamFilter(""); }} label="Runde" />
        {hasGames && roundEditable && (
          <div className="flex items-center gap-2">
            <label htmlFor="pc-team-filter" className="text-sm text-text-muted">Team</label>
            <select id="pc-team-filter" value={teamFilter} onChange={(e) => setTeamFilter(e.target.value)}
              className="rounded-[var(--radius-pill)] border bg-paper-3 px-2 text-sm text-ink">
              <option value="">Alle Teams</option>
              {teamOptions.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
        )}
      </div>

      {!hasGames ? (
        <div className="cell p-5 text-sm text-text-secondary">Für diese Runde sind noch keine Spiele angesetzt.</div>
      ) : (
        <>
          {!roundEditable && <p className="text-sm text-text-muted">Diese Runde ist gestartet. Alle Spieler sind gesperrt.</p>}
          {prefilled && roundEditable && (
            <p role="status" className="text-sm text-text-secondary">
              Das ist dein Team aus der letzten Runde, noch nicht gespeichert. Speichere, um es für diese Runde zu übernehmen.
            </p>
          )}
          <ul className="cell divide-y divide-border-light">
            {SLOTS.map((s) => {
              const pid = draft[s];
              const p = pid ? byId.get(pid) : undefined;
              const locked = lockedSlot(s);
              const g = p ? gameFor(games, round, p.team) : undefined;
              const bye = !!p && isBye(p.team, round);
              const started = !!g && Date.parse(g.kickoff) <= now;
              const state = !p ? null : bye ? "Bye" : !g ? "Spielt nicht" : started ? "Gesperrt" : "Offen";
              const mult = p ? multiplierFor(streakAt(saved, round, p.player_id)) : 1;
              const base = p && (started || (bye && roundStarted)) ? basePoints(points, round, p.player_id) : null;
              const showPts = !!p && (started || (bye && roundStarted));
              const opts = optionsFor(s);
              return (
                <li key={s} className="grid gap-x-4 gap-y-2 px-4 py-3 sm:grid-cols-[3rem_minmax(0,18rem)_minmax(0,1fr)] sm:items-center">
                  <label htmlFor={`pc-slot-${s}`} className="text-sm font-medium text-ink">{s}</label>
                  <select id={`pc-slot-${s}`} value={pid} disabled={locked || !roundEditable} onChange={(e) => setSlot(s, e.target.value)}
                    className="w-full rounded-[var(--radius-pill)] border bg-paper-3 px-2 text-sm text-ink">
                    <option value="">Kein Spieler</option>
                    {opts.map((o) => <option key={o.player_id} value={o.player_id}>{o.name} ({o.team})</option>)}
                  </select>
                  <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-0.5 text-sm text-text-muted">
                    {p ? (
                      <>
                        <span>
                          {p.team}{g ? ` gegen ${opponentOf(g, p.team)}` : ""}
                          {g && <> · <span className="measured">{formatKickoff(g.kickoff)}</span></>}
                        </span>
                        <span className={state === "Offen" || state === "Bye" ? "text-ink-2" : ""}>{state}</span>
                        <span className="measured text-text-secondary">× {mult}</span>
                        {showPts && (
                          <span className="measured text-ink">
                            {base === null ? "–" : `${formatPts(base)} × ${mult} = ${formatPts(base * mult)}`}
                          </span>
                        )}
                      </>
                    ) : <span>Noch niemand gewählt</span>}
                  </div>
                </li>
              );
            })}
          </ul>

          <div className="flex flex-wrap items-center gap-4">
            {roundEditable && <button type="button" className="btn-primary" disabled={saving} onClick={save}>{saving ? "Speichert" : "Aufstellung speichern"}</button>}
            {roundTotal !== undefined && roundStarted && (
              <span className="text-sm text-text-muted">Diese Runde: <span className="measured text-ink">{formatPts(roundTotal)}</span> Punkte</span>
            )}
            {msg && <span role={msg.ok ? "status" : "alert"} className={`text-sm ${msg.ok ? "text-text-secondary" : "text-negative"}`}>{msg.text}</span>}
          </div>
        </>
      )}
      <RenameForm season={season} entry={entry} onRename={onRename} />
    </div>
  );
}

function RenameForm({ season, entry, onRename }: { season: number; entry: Entry; onRename: (n: string) => void }) {
  const [name, setName] = useState(entry.name);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setMsg(null);
    const { error } = await supabase.rpc("pc_join", { p_season: season, p_name: name });
    setBusy(false);
    if (error) setMsg({ ok: false, text: error.message });
    else { onRename(name.trim()); setMsg({ ok: true, text: "Teamname gespeichert." }); }
  }
  return (
    <form onSubmit={submit} className="flex max-w-md flex-wrap items-end gap-3">
      <div className="min-w-0 flex-1 space-y-1">
        <label htmlFor="pc-rename" className="text-sm text-text-muted">Teamname ändern</label>
        <input id="pc-rename" type="text" minLength={2} maxLength={30} required autoComplete="off" value={name}
          onChange={(e) => setName(e.target.value)} className="w-full rounded-[var(--radius-pill)] border bg-paper-3 px-3 text-sm text-ink" />
      </div>
      <button type="submit" className="btn" disabled={busy || name.trim() === entry.name}>Umbenennen</button>
      {msg && <p role={msg.ok ? "status" : "alert"} className={`basis-full text-sm ${msg.ok ? "text-text-secondary" : "text-negative"}`}>{msg.text}</p>}
    </form>
  );
}
