"use client";

import { useState } from "react";
import { supabase } from "@/lib/supabase";
import Tabs from "@/components/ui/Tabs";

type Mode = "login" | "register" | "forgot";

export function authMessage(msg: string): string {
  const m = msg.toLowerCase();
  if (m.includes("invalid login")) return "E-Mail oder Passwort stimmt nicht.";
  if (m.includes("not confirmed")) return "Bitte bestätige zuerst deine E-Mail-Adresse über den Link in der Mail.";
  if (m.includes("already registered")) return "Mit dieser E-Mail gibt es schon einen Account. Bitte logge dich ein.";
  if (m.includes("at least") && m.includes("character")) return "Das Passwort ist zu kurz. Nimm mindestens 6 Zeichen.";
  if (m.includes("rate limit") || m.includes("security purposes")) return "Zu viele Versuche. Bitte warte einen Moment.";
  if (m.includes("same password") || m.includes("different from the old")) return "Das neue Passwort muss sich vom alten unterscheiden.";
  if (m.includes("valid email") || m.includes("invalid format")) return "Bitte gib eine gültige E-Mail-Adresse ein.";
  return "Das hat nicht geklappt. Bitte versuche es noch einmal.";
}

const MODES: { key: "login" | "register"; label: string }[] = [
  { key: "register", label: "Registrieren" },
  { key: "login", label: "Einloggen" },
];

export function AuthPanel() {
  const [mode, setMode] = useState<Mode>("register");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [signedUp, setSignedUp] = useState(false);
  const [resent, setResent] = useState(false);
  const [resending, setResending] = useState(false);

  const switchMode = (m: Mode) => { setMode(m); setError(null); setInfo(null); setSignedUp(false); setResent(false); };

  // Supabase answers the same for known and unknown addresses; a failure here is
  // a rate limit or network problem, so keep the button for another try
  async function resend() {
    setResending(true); setError(null);
    try {
      const { error } = await supabase.auth.resend({ type: "signup", email, options: { emailRedirectTo: `${location.origin}/playoff-challenge` } });
      if (error) setError(authMessage(error.message));
      else setResent(true);
    } catch {
      setError("Das hat nicht geklappt. Bitte versuche es noch einmal.");
    }
    setResending(false);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null); setInfo(null); setSignedUp(false); setResent(false);
    const redirect = `${location.origin}/playoff-challenge`;
    try {
      if (mode === "login") {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) setError(authMessage(error.message));
      } else if (mode === "register") {
        const { data, error } = await supabase.auth.signUp({ email, password, options: { emailRedirectTo: redirect } });
        if (error) setError(authMessage(error.message));
        else if (data.session) setInfo("Du bist registriert und eingeloggt.");
        else { setSignedUp(true); setInfo("Fast geschafft: Bei einer neuen E-Mail-Adresse bekommst du gleich einen Bestätigungslink. Hattest du mit dieser Adresse schon einen Account, kommt keine Mail; logge dich dann ein oder nutze „Passwort vergessen“."); }
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: redirect });
        if (error) setError(authMessage(error.message));
        else setInfo("Wenn es zu dieser E-Mail einen Account gibt, haben wir dir einen Link zum Zurücksetzen geschickt.");
      }
    } catch {
      setError("Das hat nicht geklappt. Bitte versuche es noch einmal.");
    }
    setBusy(false);
  }

  return (
    <div className="cell w-full space-y-4 p-5">
      {mode === "forgot"
        ? <h2 className="text-lg font-medium tracking-[-0.01em] text-ink">Passwort vergessen</h2>
        : <Tabs tabs={MODES} value={mode} onChange={switchMode} label="Zugang" />}
      <form onSubmit={submit} className="space-y-3">
        <div className="space-y-1">
          <label htmlFor="pc-email" className="text-sm text-text-muted">E-Mail</label>
          <input id="pc-email" type="email" name="email" autoComplete="email" required value={email}
            onChange={(e) => setEmail(e.target.value)} className="w-full rounded-[var(--radius-pill)] border bg-paper-3 px-3 text-sm text-ink" />
        </div>
        {mode !== "forgot" && (
          <div className="space-y-1">
            <label htmlFor="pc-password" className="text-sm text-text-muted">Passwort</label>
            <input id="pc-password" type="password" name="password" required minLength={6}
              autoComplete={mode === "login" ? "current-password" : "new-password"} value={password}
              onChange={(e) => setPassword(e.target.value)} className="w-full rounded-[var(--radius-pill)] border bg-paper-3 px-3 text-sm text-ink" />
          </div>
        )}
        {mode === "register" && !signedUp && <p className="text-sm text-text-muted">Den Teamnamen wählst du nach der Anmeldung.</p>}
        {error && <p role="alert" className="text-sm text-negative">{error}</p>}
        {info && <p role="status" className="text-sm text-text-secondary">{info}</p>}
        {signedUp && (
          <div className="space-y-1 text-sm text-text-muted">
            <p>Keine Mail bekommen? Schau im Spam-Ordner nach.</p>
            {resent
              ? <p role="status" className="text-text-secondary">Wenn die Adresse noch nicht bestätigt ist, ist die Mail unterwegs.</p>
              : <button type="button" disabled={resending} onClick={resend}
                  className="min-h-11 text-ink underline underline-offset-2 disabled:opacity-60">{resending ? "Einen Moment" : "Mail erneut senden"}</button>}
          </div>
        )}
        <button type="submit" disabled={busy} className="btn-primary">
          {busy ? "Einen Moment" : mode === "login" ? "Einloggen" : mode === "register" ? "Registrieren" : "Link senden"}
        </button>
        {mode === "forgot"
          ? <button type="button" className="btn ml-2" onClick={() => switchMode("login")}>Zurück zum Login</button>
          : mode === "login" && <button type="button" className="btn ml-2" onClick={() => switchMode("forgot")}>Passwort vergessen</button>}
      </form>
    </div>
  );
}

export function RecoveryForm({ onDone }: { onDone: () => void }) {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error) setError(authMessage(error.message));
    else onDone();
  }

  return (
    <form onSubmit={submit} className="cell w-full max-w-md space-y-3 p-5">
      <h2 className="text-lg font-medium tracking-[-0.01em] text-ink">Neues Passwort setzen</h2>
      <div className="space-y-1">
        <label htmlFor="pc-newpw" className="text-sm text-text-muted">Neues Passwort</label>
        <input id="pc-newpw" type="password" name="new-password" autoComplete="new-password" required minLength={6} value={password}
          onChange={(e) => setPassword(e.target.value)} className="w-full rounded-[var(--radius-pill)] border bg-paper-3 px-3 text-sm text-ink" />
      </div>
      {error && <p role="alert" className="text-sm text-negative">{error}</p>}
      <button type="submit" disabled={busy} className="btn-primary">{busy ? "Einen Moment" : "Passwort speichern"}</button>
    </form>
  );
}
