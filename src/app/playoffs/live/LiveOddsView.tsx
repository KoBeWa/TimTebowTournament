"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowDown, ArrowUp, RefreshCw } from "lucide-react";
import Tabs from "@/components/ui/Tabs";
import ManagerName from "@/components/ui/ManagerName";
import { FieldStrip } from "@/components/field/Field";
import { fmtNum } from "@/lib/format";
import { fmtPct } from "@/lib/playoffs";
import type { LiveOdds, LiveTeam, StandingRow } from "@/lib/liveOdds";
import ExactPathsView from "../ExactPathsView";
import ManagerPicker from "../ManagerPicker";
import RaceField, { Yards, type Lane } from "../RaceField";

const REFRESH_MS = 60_000;
type Payload = LiveOdds | { status: "off" } | { status: "error"; message: string };

const time = (iso: string) => new Date(iso).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" });

function statusLine(d: LiveOdds) {
  if (d.status === "pre") return `Woche ${d.week} beginnt bald. Bis zum ersten Kick-off zählen nur die Projektionen.`;
  if (d.status === "final") return `Alle Spiele von Woche ${d.week} sind beendet. Die offizielle Berechnung folgt mit dem wöchentlichen Sync.`;
  const running = d.games.started - d.games.finished;
  const now = running === 0 ? "gerade läuft keins" : running === 1 ? "eins läuft gerade" : `${running} laufen gerade`;
  return `Woche ${d.week} läuft: ${d.games.finished} von ${d.games.total} NFL-Spielen beendet, ${now}.`;
}

function Table({ d }: { d: LiveOdds }) {
  return (
    <div className="cell overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="text-xs font-medium text-muted">
            <th className="w-10 py-3 pl-4 text-left font-medium sm:pl-5">#</th>
            <th className="px-3 py-3 text-left font-medium">Manager</th>
            <th className="px-3 py-3 text-right font-medium">Live</th>
            <th className="hidden px-3 py-3 text-left font-medium md:table-cell">Spiel der Woche</th>
            <th className="px-3 py-3 text-right font-medium">Playoffs jetzt</th>
            <th className="hidden px-3 py-3 text-right font-medium sm:table-cell">Vor dem Spieltag</th>
            <th className="py-3 pl-3 pr-4 text-right font-medium sm:pr-5">Heute</th>
          </tr>
        </thead>
        <tbody>
          {d.teams.map((t, i) => (
            <tr key={t.manager} className={`border-t ${i === 4 ? "border-t-2 border-accent" : "border-rule"}`}>
              <td className="measured py-3 pl-4 text-muted sm:pl-5">{i + 1}</td>
              <td className="px-3 py-3">
                <ManagerName id={t.manager} className="font-medium text-ink" />
                <div className="measured mt-0.5 text-xs text-muted">{t.wins}-{t.losses}{t.ties ? `-${t.ties}` : ""}</div>
              </td>
              <td className="px-3 py-3 text-right">
                <div className="measured text-ink">{fmtNum(t.live)}</div>
                <div className="whitespace-nowrap text-xs text-muted">proj. <span className="measured">{fmtNum(t.projected)}</span></div>
              </td>
              <td className="hidden px-3 py-3 md:table-cell">
                {t.opponent && t.win_prob != null ? (
                  <>
                    <div className="text-ink-2">gegen {t.opponent}</div>
                    <div className="text-xs text-muted">Siegchance <span className="measured">{fmtPct(t.win_prob)}</span></div>
                  </>
                ) : <span className="text-muted">spielfrei</span>}
              </td>
              <td className="measured px-3 py-3 text-right text-base font-medium text-ink">{fmtPct(t.playoff_pct)}</td>
              <td className="measured hidden px-3 py-3 text-right text-muted sm:table-cell">{t.before_pct == null ? "–" : fmtPct(t.before_pct)}</td>
              <td className="py-3 pl-3 pr-4 text-right tabular-nums sm:pr-5"><Yards delta={t.before_pct == null ? null : t.playoff_pct - t.before_pct} /></td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="border-t border-rule px-4 py-2.5 text-xs text-muted sm:px-5">
        Unter der orangen Linie ist Schluss mit den Playoffs. Heute: Veränderung gegenüber dem Stand vor dem Spieltag, in Prozentpunkten.
      </p>
    </div>
  );
}

function Move({ r }: { r: StandingRow }) {
  const d = r.rank_now - r.rank;
  if (d === 0) return <span className="sr-only">unverändert</span>;
  const Icon = d > 0 ? ArrowUp : ArrowDown;
  return (
    <span className={`inline-flex items-center gap-0.5 text-xs ${d > 0 ? "text-ok" : "text-bad"}`}
      aria-label={`${Math.abs(d)} ${Math.abs(d) === 1 ? "Platz" : "Plätze"} ${d > 0 ? "hoch" : "runter"}`}>
      <Icon size={12} aria-hidden /><span className="measured">{Math.abs(d)}</span>
    </span>
  );
}

function Standings({ d }: { d: LiveOdds }) {
  const [mode, setMode] = useState<"week" | "season">("week");
  const rows = d.standings?.[mode] ?? [];
  const tabs = [
    { key: "week" as const, label: `Nach Woche ${d.week}` },
    { key: "season" as const, label: "Saisonende" },
  ];
  return (
    <div className="space-y-4">
      <Tabs tabs={tabs} value={mode} onChange={setMode} size="sm" label="Zeitpunkt der Tabelle" />
      <div className="cell overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs font-medium text-muted">
              <th className="w-16 py-3 pl-4 text-left font-medium sm:pl-5">Platz</th>
              <th className="px-3 py-3 text-left font-medium">Manager</th>
              {mode === "week" && <th className="px-3 py-3 text-left font-medium">Woche {d.week}</th>}
              <th className="px-3 py-3 text-right font-medium">Bilanz</th>
              <th className="px-3 py-3 text-right font-medium">Punkte</th>
              <th className="hidden py-3 pl-3 pr-4 text-right font-medium sm:table-cell sm:pr-5">Platz jetzt</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.manager} className={`border-t ${i === 4 ? "border-t-2 border-accent" : "border-rule"}`}>
                <td className="py-3 pl-4 sm:pl-5">
                  <span className="inline-flex items-center gap-2">
                    <span className={`measured ${i < 4 ? "text-ink" : "text-muted"}`}>{r.rank}</span>
                    <Move r={r} />
                  </span>
                </td>
                <td className="px-3 py-3"><ManagerName id={r.manager} className="font-medium text-ink" /></td>
                {mode === "week" && (
                  <td className="px-3 py-3">
                    {r.result === "W" && <span className="text-ok"><span aria-hidden className="sm:hidden">S</span><span className="max-sm:sr-only">Sieg</span></span>}
                    {r.result === "L" && <span className="text-bad"><span aria-hidden className="sm:hidden">N</span><span className="max-sm:sr-only">Niederlage</span></span>}
                    {r.result === "T" && <span className="text-muted"><span aria-hidden className="sm:hidden">U</span><span className="max-sm:sr-only">Unentschieden</span></span>}
                  </td>
                )}
                <td className="measured px-3 py-3 text-right text-ink">{r.wins}-{r.losses}{r.ties ? `-${r.ties}` : ""}</td>
                <td className="measured px-3 py-3 text-right text-ink-2">{fmtNum(r.points_for)}</td>
                <td className="measured hidden py-3 pl-3 pr-4 text-right text-muted sm:table-cell sm:pr-5">{r.rank_now}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="border-t border-rule px-4 py-2.5 text-xs text-muted sm:px-5">
          {mode === "week"
            ? `Jedes Spiel endet mit dem projizierten Endstand: Live-Punkte plus die Projektion der Spieler, die noch spielen.`
            : `Zusätzlich gewinnt in jeder restlichen Woche das Team mit der höheren Projektion.`}{" "}
          Sortiert nach Siegen, dann Punkten; die Linie nach Platz 4 trennt die Playoff-Plätze.
        </p>
      </div>
    </div>
  );
}

function Side({ t, align }: { t: LiveTeam; align: "left" | "right" }) {
  const right = align === "right";
  return (
    <div className={`min-w-0 ${right ? "text-right" : ""}`}>
      <div className={`flex ${right ? "justify-end" : ""}`}><ManagerName id={t.manager} className="font-medium text-ink" /></div>
      <div className="score mt-1 text-3xl">{fmtNum(t.live)}</div>
      <div className="text-xs text-muted">
        proj. <span className="measured">{fmtNum(t.projected)}</span>, noch <span className="measured">{t.left}</span> von <span className="measured">{t.starters}</span> Spielern
      </div>
    </div>
  );
}

function Stakes({ t }: { t: LiveTeam }) {
  if (t.if_win == null || t.if_loss == null) return null;
  return (
    <p className="text-xs text-muted">
      {t.manager}: mit Sieg <span className="measured text-ink-2">{fmtPct(t.if_win)}</span>, mit Niederlage <span className="measured text-ink-2">{fmtPct(t.if_loss)}</span>
    </p>
  );
}

function Games({ d }: { d: LiveOdds }) {
  const byName = new Map(d.teams.map((t) => [t.manager, t]));
  const pairs: [LiveTeam, LiveTeam][] = [];
  for (const t of d.teams) {
    const o = t.opponent ? byName.get(t.opponent) : undefined;
    if (o && t.manager < o.manager) pairs.push([t, o]);
  }
  // The game that moves the playoff race the most first
  const stake = (t: LiveTeam) => (t.if_win ?? 0) - (t.if_loss ?? 0);
  pairs.sort((x, y) => Math.max(stake(y[0]), stake(y[1])) - Math.max(stake(x[0]), stake(x[1])));

  return (
    <ul className="cell divide-y divide-rule">
      {pairs.map(([a, b]) => (
        <li key={a.manager} className="space-y-3 px-4 py-4 sm:px-5">
          <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-4">
            <Side t={a} align="left" />
            <div className="pt-7 text-xs text-muted">gegen</div>
            <Side t={b} align="right" />
          </div>
          {a.win_prob != null && b.win_prob != null && (
            <div>
              <FieldStrip a={a.manager} b={b.manager} pos={a.win_prob * 100} className="h-9"
                label={`Siegchance ${a.manager} ${fmtPct(a.win_prob)}, ${b.manager} ${fmtPct(b.win_prob)}`} />
              <div className="mt-1 flex justify-between text-sm text-muted">
                <span className="tabular-nums">{fmtPct(a.win_prob)}</span>
                <span>Siegchance</span>
                <span className="tabular-nums">{fmtPct(b.win_prob)}</span>
              </div>
            </div>
          )}
          <div className="grid gap-1 sm:grid-cols-2">
            <Stakes t={a} />
            <div className="sm:text-right"><Stakes t={b} /></div>
          </div>
        </li>
      ))}
    </ul>
  );
}

// Exact paths of one manager, each line read against the live points of this week
function Paths({ d }: { d: LiveOdds }) {
  // Open: the outcome differs between lines, or hangs on points
  const open = d.teams.filter((t) => {
    const rows = d.exact[t.manager]?.rows ?? [];
    return rows.some((r) => r.status === "pts" || r.status !== rows[0].status);
  });
  const [id, setId] = useState(() => (open[0] ?? d.teams[0]).manager);
  const exact = d.exact[id];
  const live = d.status === "pre" ? undefined : Object.fromEntries(d.teams.map((t) => [t.manager, t.live]));
  const decided = d.teams.filter((t) => d.exact[t.manager] && !open.includes(t));
  return (
    <div className="space-y-4">
      <ManagerPicker ids={d.teams.map((t) => t.manager)} value={id} onChange={setId} />
      {decided.length > 0 && <p className="text-sm text-muted">Schon entschieden: {decided.map((t) => t.manager).join(", ")}</p>}
      {exact ? <ExactPathsView me={id} exact={exact} live={live} /> : (
        <div className="border-t-2 border-ink pt-4 text-muted">Die genauen Wege gibt es, sobald nur noch wenige Spiele offen sind.</div>
      )}
    </div>
  );
}

type View = "games" | "numbers" | "table" | "paths";

export default function LiveOddsView({ idle }: { idle: React.ReactNode }) {
  const [data, setData] = useState<Payload | null>(null);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [view, setView] = useState<View>("games");
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch("/api/live-odds", { cache: "no-store" });
      const j = (await r.json()) as Payload;
      if (!r.ok || j.status === "error") throw new Error();
      setData(j);
      setFailed(false);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }, []);

  // Refresh every minute while the page is visible
  useEffect(() => {
    let cancelled = false;
    const tick = async () => {
      if (!document.hidden) await load();
      if (!cancelled) timer.current = setTimeout(tick, REFRESH_MS);
    };
    tick();
    const onVisible = () => { if (!document.hidden) load(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelled = true;
      if (timer.current) clearTimeout(timer.current);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [load]);

  const live = data && "teams" in data ? data : null;

  if (!data && loading) {
    return (
      <div role="status" aria-label="Lädt" className="cell divide-y divide-rule motion-safe:animate-pulse">
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} className="flex items-center gap-4 px-4 py-4">
            <div className="h-3 w-6 rounded-sm bg-surface-2" /><div className="h-3 w-28 rounded-sm bg-surface-2" />
            <div className="ml-auto h-3 w-16 rounded-sm bg-surface-2" />
          </div>
        ))}
      </div>
    );
  }

  if (!live) {
    if (!failed) return <>{idle}</>;
    return (
      <div className="space-y-10">
        <div role="alert" className="space-y-3 border-t-2 border-bad pt-4">
          <p>Die Live-Daten konnten nicht geladen werden.</p>
          <button type="button" className="btn" onClick={load} disabled={loading}>Erneut versuchen</button>
        </div>
        {idle}
      </div>
    );
  }

  const lanes: Lane[] = live.teams.map((t) => ({
    id: t.manager, pct: t.playoff_pct, ghost: t.before_pct,
    delta: t.before_pct == null ? null : t.playoff_pct - t.before_pct,
    sub: `${fmtNum(t.live)} Punkte, Projektion ${fmtNum(t.projected)}`,
  }));
  const tabs: { key: View; label: string }[] = [
    { key: "games", label: "Die Spiele" },
    { key: "numbers", label: "Zahlen" },
    { key: "table", label: "Live-Tabelle" },
    ...(Object.keys(live.exact).length ? [{ key: "paths" as const, label: "Wann wer reinkommt" }] : []),
  ];
  const intro: Record<View, string> = {
    games: "Das Spiel, das das Playoff-Rennen am meisten bewegt, steht oben.",
    numbers: "Alle Teams im Vergleich, gerechnet aus den aktuellen Punkten und den Projektionen der noch offenen Spieler.",
    table: "So stünde die Tabelle, wenn alles nach Projektion ausgeht. Pfeile zeigen die Bewegung gegenüber jetzt.",
    paths: "Jede Kombination der letzten Ergebnisse, genau durchgerechnet. Daneben, wer gerade führt und wie viele Punkte im Vergleich fehlen.",
  };

  return (
    <div className={`space-y-10 transition-opacity ${loading ? "opacity-70" : ""}`} aria-busy={loading}>
      <div className="turf -mx-4 overflow-hidden sm:mx-0">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 px-4 py-5 sm:px-5">
          <div>
            <h2 className="display-title text-3xl sm:text-4xl">Woche {live.week}, {live.status === "pre" ? "gleich geht es los" : live.status === "live" ? "live" : "abgepfiffen"}</h2>
            <p className="mt-3 max-w-[62ch] text-sm sm:text-base">{statusLine(live)}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-sm text-muted">
            {failed && <span role="alert" className="text-bad">Aktualisierung fehlgeschlagen</span>}
            <span>Stand <span className="tabular-nums">{time(live.updated_at)}</span></span>
            <button type="button" className="btn" onClick={load} disabled={loading}>
              <RefreshCw size={15} aria-hidden className={loading ? "motion-safe:animate-spin" : ""} />
              Aktualisieren
            </button>
          </div>
        </div>
        <RaceField lanes={lanes} label={`Playoff-Chancen live, Woche ${live.week}`} />
        <p className="px-4 py-3 text-sm text-muted sm:px-5">Der weiße Strich zeigt den Stand vor dem Spieltag.</p>
      </div>

      <section>
        <Tabs tabs={tabs} value={view} onChange={setView} label="Ansicht" />
        <p className="mb-5 mt-4 max-w-[62ch] text-muted">{intro[view]}</p>
        {view === "games" && <Games d={live} />}
        {view === "numbers" && <Table d={live} />}
        {view === "table" && <Standings d={live} />}
        {view === "paths" && <Paths d={live} />}
      </section>

      <details className="border-y border-rule">
        <summary className="flex min-h-11 cursor-pointer items-center py-3 text-sm font-bold">So wird live gerechnet</summary>
        <div className="max-w-[62ch] space-y-2 pb-5 text-sm text-muted">
          <p>Jede Minute wird die Restsaison {fmtNum(live.sims, 0)}-mal durchgespielt. Für diese Woche zählen die Live-Punkte von Sleeper plus die Projektion jedes Starters, dessen Spiel noch nicht vorbei ist: die ganze Projektion vor dem Kick-off, die Hälfte während das Spiel läuft.</p>
          <p>Je weniger Punkte noch offen sind, desto kleiner wird die Streuung. Die späteren Wochen rechnen mit denselben Werten wie die wöchentliche Prognose.</p>
        </div>
      </details>
    </div>
  );
}
