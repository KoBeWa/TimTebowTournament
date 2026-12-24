import Link from "next/link";
import PageHeader from "@/components/ui/PageHeader";
import { supabase } from "@/lib/supabase";
import { CURRENT_SEASON, MANAGERS } from "@/lib/constants";
import RaceField, { type Lane } from "../RaceField";
import { getSeasonState } from "@/lib/season";
import LiveOddsView from "./LiveOddsView";

export const metadata = { title: "Live-Prognose" };
// Only the last state comes from the server; the live numbers come from /api/live-odds in the browser
export const revalidate = 300;

// What the page shows while no game day runs: when it starts again, and where the race stood last
async function IdleState() {
  const { data, error } = await supabase.from("playoff_odds")
    .select("week, manager_id, wins, losses, ties, points_for, playoff_pct, games_left")
    .eq("season_year", CURRENT_SEASON).order("week", { ascending: false }).limit(MANAGERS.length);
  if (error) throw new Error(error.message);
  const week = data?.[0]?.week;
  const rows = (data ?? []).filter((r) => r.week === week)
    .sort((a, b) => Number(b.playoff_pct) - Number(a.playoff_pct) || b.wins - a.wins || Number(b.points_for) - Number(a.points_for));
  const over = rows.length > 0 && rows.every((r) => r.games_left === 0);
  // Regular season over, final still to be played
  const state = over ? await getSeasonState() : null;
  const playoffs = state && !state.champion ? state : null;
  const lanes: Lane[] = rows.map((r) => ({ id: r.manager_id, pct: Number(r.playoff_pct), sub: `${r.wins}-${r.losses}${r.ties ? `-${r.ties}` : ""}` }));

  return (
    <div className="turf -mx-4 overflow-hidden sm:mx-0">
      <div className="px-4 py-6 sm:px-5">
        <h2 className="display-title text-3xl sm:text-4xl">{playoffs ? "In den Playoffs gibt es keine Live-Prognose" : "Gerade ist Spielpause"}</h2>
        {playoffs ? (
          <>
            <p className="mt-3 max-w-[62ch]">Alle Spiele der Woche stehen in der Vorschau im Gamecenter.</p>
            <Link href={`/gamecenter/${CURRENT_SEASON}?w=${playoffs.week + 1}`} className="btn-primary mt-4">Zur Vorschau im Gamecenter</Link>
            <p className="mt-4 max-w-[62ch] text-muted">Live gerechnet wird wieder in der Saison {CURRENT_SEASON + 1}, ab Woche 2.</p>
          </>
        ) : (
          <>
            <p className="mt-3 max-w-[62ch]">
              {!rows.length ? `Die Live-Prognose startet, sobald Woche 1 der Saison ${CURRENT_SEASON} gespielt und gerechnet ist.`
                : over ? `Die Regular Season ${CURRENT_SEASON} ist vorbei. Live gerechnet wird wieder in der Saison ${CURRENT_SEASON + 1}, ab Woche 2.`
                : "Die Live-Prognose startet wieder, sobald die nächste Woche gerechnet ist."}
            </p>
            {rows.length > 0 && <Link href="/playoffs" className="btn-primary mt-4">{over ? "Zu den Playoffs" : "Zu den Playoff-Chancen"}</Link>}
          </>
        )}
      </div>
      {rows.length > 0 && (
        <>
          <h3 className="px-4 pb-1 text-base font-bold sm:px-5">Letzter Stand, nach Woche {week}</h3>
          <RaceField lanes={lanes} label={`Letzter Stand nach Woche ${week}`} />
        </>
      )}
    </div>
  );
}

export default function LivePage() {
  return (
    <div>
      <PageHeader title="Live-Prognose" crumbs={[{ label: "den Playoff-Chancen", href: "/playoffs" }]}
        description="Die Playoff-Chancen während des Spieltags, jede Minute neu gerechnet." />
      <LiveOddsView idle={<IdleState />} />
    </div>
  );
}
