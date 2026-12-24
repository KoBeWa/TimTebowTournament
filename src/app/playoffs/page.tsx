import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { CURRENT_SEASON, MANAGERS } from "@/lib/constants";
import PageHeader from "@/components/ui/PageHeader";
import type { GameRow, OddsRow } from "@/lib/playoffs";
import { getSeasonState } from "@/lib/season";
import { fmtInt } from "@/lib/format";
import Bracket from "./Bracket";
import OddsTable from "./OddsTable";
import OddsTrend from "./OddsTrend";
import PlayoffTabs from "./PlayoffTabs";
import SeasonRace, { type WeekRow } from "./SeasonRace";

export const metadata = { title: "Playoff-Chancen" };

// Rendered on every visit (a few small queries), so the odds are current the moment the weekly
// sync has written them; a cached copy would show the old week to the first visitor after it.
export const dynamic = "force-dynamic";

// A failed query throws, so a stale copy of the page stays up instead of an empty one.
async function load() {
  const [latest, history, schedule] = await Promise.all([
    supabase.from("playoff_odds")
      .select("week, manager_id, model, wins, losses, ties, points_for, playoff_pct, last_pct, seed_pct, proj_wins, proj_pf, games_left, odds_if_win, odds_if_loss, odds_by_wins, scenarios, sims")
      .eq("season_year", CURRENT_SEASON).order("week", { ascending: false }).limit(MANAGERS.length),
    supabase.from("playoff_odds").select("week, manager_id, playoff_pct, wins, losses, ties")
      .eq("season_year", CURRENT_SEASON).order("week"),
    supabase.from("playoff_schedule")
      .select("week, manager_id, opponent_id, proj_points, opp_proj_points, win_prob")
      .eq("season_year", CURRENT_SEASON).order("week"),
  ]);
  for (const r of [latest, history, schedule]) if (r.error) throw new Error(r.error.message);

  const week = Math.max(0, ...(history.data ?? []).map((t) => t.week));
  const odds = ((latest.data ?? []) as OddsRow[])
    .filter((o) => o.week === week)
    .map((o) => ({
      ...o,
      points_for: Number(o.points_for), playoff_pct: Number(o.playoff_pct), last_pct: Number(o.last_pct),
      seed_pct: (o.seed_pct ?? []).map(Number), proj_wins: Number(o.proj_wins), proj_pf: Number(o.proj_pf),
      odds_if_win: o.odds_if_win == null ? null : Number(o.odds_if_win),
      odds_if_loss: o.odds_if_loss == null ? null : Number(o.odds_if_loss),
    }))
    .sort((a, b) => b.playoff_pct - a.playoff_pct || b.wins - a.wins || b.points_for - a.points_for);
  return {
    week, odds,
    history: (history.data ?? []).map((t) => ({ ...t, playoff_pct: Number(t.playoff_pct) })) as WeekRow[],
    games: (schedule.data ?? []).map((g) => ({
      ...g, proj_points: Number(g.proj_points), opp_proj_points: Number(g.opp_proj_points), win_prob: Number(g.win_prob),
    })) as GameRow[],
  };
}

const and = (names: string[]) => `${names.slice(0, -1).join(", ")} und ${names[names.length - 1]}`;

export default async function PlayoffsPage() {
  const { week, odds, history, games } = await load();

  if (odds.length === 0) {
    return (
      <div>
        <PageHeader title="Playoff-Chancen" />
        <p className="max-w-[62ch] border-t-2 border-ink pt-4 text-muted">
          Für die Saison {CURRENT_SEASON} gibt es noch keine Playoff-Chancen. Sie erscheinen nach Woche 1 und werden jede Woche neu gerechnet.
        </p>
      </div>
    );
  }

  // No regular season games left: the race is decided, the bracket leads
  const over = odds.every((o) => o.games_left === 0);
  const state = over ? await getSeasonState() : null;
  const previous = Object.fromEntries(history.filter((t) => t.week === week - 1).map((t) => [t.manager_id, t.playoff_pct]));
  const order = odds.map((o) => o.manager_id);
  const sims = fmtInt(odds[0].sims);

  const race = (
    <section aria-labelledby="race-head">
      <h2 id="race-head" className="section-title">Das Rennen in die Endzone</h2>
      <p className="mt-2 mb-5 max-w-[62ch] text-muted">
        {over ? "Spiel die Saison noch einmal ab oder zieh den Regler auf eine Woche." : "Wer heute wo steht. Mit dem Regler siehst du, wie es dazu kam."}
      </p>
      <SeasonRace rows={history} order={order} over={over} />
    </section>
  );

  return (
    <div className="space-y-14 sm:space-y-20">
      {/* the wrapper keeps the header's own margin from replacing the section spacing */}
      <div>
        <PageHeader title="Playoff-Chancen" description={over
          ? `Die Regular Season ${CURRENT_SEASON} ist nach Woche ${week} vorbei. ${and(odds.filter((o) => o.playoff_pct >= 0.5).map((o) => o.manager_id))} haben die Playoffs erreicht.`
          : `Stand nach Woche ${week}, berechnet aus ${sims} simulierten Saisonverläufen.`}>
          <Link href="/playoffs/live" className="btn">Live-Prognose</Link>
        </PageHeader>
      </div>

      {state ? <Bracket state={state} /> : race}

      {over && race}

      <section aria-labelledby="table-head">
        <h2 id="table-head" className="section-title mb-4">{over ? "Tabelle nach der Regular Season" : "Alle Zahlen"}</h2>
        <OddsTable rows={odds} previous={previous} over={over} />
      </section>

      {over ? (
        <section aria-labelledby="trend-head">
          <h2 id="trend-head" className="section-title">Verlauf als Kurven</h2>
          <p className="mt-2 mb-5 max-w-[62ch] text-muted">
            Der Weg in die Playoffs, die Szenarien und das Restprogramm kommen zurück, sobald wieder Spiele der Regular Season offen sind.
          </p>
          <OddsTrend trend={history} season={CURRENT_SEASON} />
        </section>
      ) : (
        <PlayoffTabs odds={odds} trend={history} games={games} season={CURRENT_SEASON} />
      )}

      <details className="border-y border-rule">
        <summary className="flex min-h-11 cursor-pointer items-center py-3 text-sm font-bold">So wird gerechnet</summary>
        <div className="max-w-[62ch] space-y-2 pb-5 text-sm text-muted">
          <p>Die Restsaison wird {sims}-mal durchgespielt. In jeder Woche bekommt jedes Team eine zufällige Punktzahl um seinen Erwartungswert.</p>
          <p>Der Erwartungswert mischt die Projektion von Sleeper für die bestmögliche Aufstellung mit dem Saisonschnitt des Teams. Byes und Verletzte zählen dabei als 0 Punkte.</p>
          <p>Die Tabelle wird nach Siegen sortiert, bei Gleichstand nach Punkten. Die ersten vier Teams erreichen die Playoffs. Der Sacko ist, wer am Ende das Spiel um Platz 7 verliert.</p>
          <p>Die Wochen vor der aktuellen sind nur aus Saisondurchschnitten gerechnet, deshalb schwankt der Verlauf dort weniger realistisch.</p>
        </div>
      </details>
    </div>
  );
}
