import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { loadMatchup } from "@/lib/matchup";
import { loadTitles } from "@/lib/gamecenter";
import { supabase } from "@/lib/supabase";
import MatchupView from "./MatchupView";

// Matchups are generated on first visit and then served as static pages, revalidated with the layout.
// The public URL stays /gamecenter/<season>/<week>?a=<manager>&b=<manager> (see rewrites in next.config.ts).
export function generateStaticParams() {
  return [];
}

type Params = Promise<{ season: string; week: string; a: string; b: string }>;

async function read(params: Params) {
  const p = await params;
  return { season: parseInt(p.season), week: parseInt(p.week), a: decodeURIComponent(p.a), b: decodeURIComponent(p.b) };
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { season, week, a, b } = await read(params);
  return { title: `${a} gegen ${b}, Woche ${week} ${season}` };
}

// A pairing of a week still to come: what it is about ("Das Finale"), null when it is not scheduled
async function scheduled(season: number, week: number, a: string, b: string) {
  const [proj, seasonRow] = await Promise.all([
    supabase.from("matchup_projections").select("manager_a, manager_b").eq("season_year", season).eq("week", week),
    supabase.from("seasons").select("reg_season_weeks").eq("year", season).maybeSingle(),
  ]);
  const failed = proj.error ?? seasonRow.error;
  if (failed) throw new Error(failed.message);
  const found = (proj.data ?? []).some((g) => (g.manager_a === a && g.manager_b === b) || (g.manager_a === b && g.manager_b === a));
  if (!found) return null;
  const { title } = (await loadTitles(season, week, seasonRow.data?.reg_season_weeks ?? 14))(a, b);
  if (!title) return "Das Spiel";
  if (title === "Trostrunde") return "Die Trostrunde";
  return `Das ${title}`;
}

export default async function MatchupPage({ params }: { params: Params }) {
  const { season, week, a, b } = await read(params);
  if (isNaN(season) || isNaN(week)) notFound();

  const data = await loadMatchup(season, week, a, b);
  if (!data) {
    const coming = await scheduled(season, week, a, b);
    if (coming) {
      return (
        <div className="cell flex flex-col items-start gap-3 p-5">
          <h1 className="section-title">Noch nicht gespielt</h1>
          <p className="text-muted">{coming} ist in Woche {week}.</p>
          <Link href={`/gamecenter/${season}?w=${week}`} className="btn">Zur Vorschau im Gamecenter</Link>
        </div>
      );
    }
    return (
      <div className="cell flex flex-col items-start gap-3 p-5">
        <h1 className="section-title">Dieses Spiel gibt es nicht</h1>
        <p className="text-muted">{a} und {b} haben in Woche {week} der Saison {season} nicht gegeneinander gespielt.</p>
        <Link href="/gamecenter" className="btn">Zum Gamecenter</Link>
      </div>
    );
  }
  return <MatchupView season={season} week={week} data={data} />;
}
