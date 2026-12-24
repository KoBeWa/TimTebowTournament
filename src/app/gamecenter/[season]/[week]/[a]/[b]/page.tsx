import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { loadMatchup } from "@/lib/matchup";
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

export default async function MatchupPage({ params }: { params: Params }) {
  const { season, week, a, b } = await read(params);
  if (isNaN(season) || isNaN(week)) notFound();

  const data = await loadMatchup(season, week, a, b);
  if (!data) {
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
