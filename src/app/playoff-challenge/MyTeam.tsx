"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Session } from "@supabase/supabase-js";
import { supabase } from "@/lib/supabase";
import { CURRENT_SEASON } from "@/lib/constants";
import { groupLineups, type RoundLineups } from "@/lib/playoffChallenge";
import { AuthPanel, RecoveryForm } from "./AuthPanel";
import type { ChallengeData } from "./ChallengeApp";
import LineupEditor, { LineupSkeleton } from "./LineupEditor";
import Landing, { seasonOver } from "./Landing";
import { friendlyError } from "./shared";

type Entry = { id: string; name: string };

export default function MyTeam({ data, onEntry }: { data: ChallengeData; onEntry: (id: string | null) => void }) {
  const { season, serverNow } = data;
  const past = season < CURRENT_SEASON;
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
      setLoadError(err instanceof Error ? err.message : "Fehler");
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

  if (session === undefined) return <LineupSkeleton />;

  if (!session) {
    return (
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start">
        <Landing data={data} now={now} />
        {!past && !seasonOver(data) && <AuthPanel />}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {recovery && <RecoveryForm onDone={() => { setRecovery(false); }} />}

      {!recovery && (
        <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
          <span>Eingeloggt als <span className="text-ink">{session.user.email}</span></span>
          <button type="button" className="btn" onClick={signOut}>Ausloggen</button>
        </div>
      )}

      {loadError && (
        <div role="alert" className="cell flex flex-wrap items-center gap-3 p-4 text-sm">
          <span className="text-bad">Das Team konnte nicht geladen werden. Bitte versuche es noch einmal.</span>
          <button type="button" className="btn" onClick={() => void loadOwn()}>Erneut versuchen</button>
        </div>
      )}

      {!loadError && entry === undefined && <LineupSkeleton />}

      {entry === null && (past
        ? <p className="cell p-5">In den Playoffs {season} hattest du kein Team. <Link href="/playoff-challenge" className="more">Zur aktuellen Challenge</Link></p>
        : <JoinForm season={season} onJoined={() => void loadOwn()} />)}

      {entry && (
        <LineupEditor data={data} entry={entry} saved={saved} version={version} now={now} busy={loading}
          onSave={async (round, lineup) => {
            const { error } = await supabase.rpc("pc_set_lineup", { p_season: season, p_round: round, p_lineup: lineup });
            if (error) return error.message;
            await loadOwn(); router.refresh();
            return null;
          }}
          onRename={async (name) => {
            const { error } = await supabase.rpc("pc_join", { p_season: season, p_name: name });
            if (error) return error.message;
            setEntry({ ...entry, name });
            return null;
          }} />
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
    if (error) setError(friendlyError(error.message)); else onJoined();
  }
  return (
    <form onSubmit={submit} className="cell-accent max-w-md space-y-3 p-5">
      <h2 className="section-title">Wie heißt dein Team?</h2>
      <div className="space-y-1">
        <label htmlFor="pc-teamname" className="text-sm text-muted">Teamname (2 bis 30 Zeichen)</label>
        <input id="pc-teamname" name="teamname" type="text" required minLength={2} maxLength={30} autoComplete="off" value={name}
          onChange={(e) => setName(e.target.value)} className="w-full" />
      </div>
      {error && <p role="alert" className="text-sm text-bad">{error}</p>}
      <button type="submit" disabled={busy} className="btn-primary">{busy ? "Einen Moment" : "Teilnehmen"}</button>
    </form>
  );
}
