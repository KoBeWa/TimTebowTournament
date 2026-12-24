import { redirect } from "next/navigation";

// A week without a pairing (with ?a=&b= the rewrite in next.config.ts shows the matchup instead)
export default async function GamecenterWeekPage({ params }: { params: Promise<{ season: string; week: string }> }) {
  const { season, week } = await params;
  redirect(`/gamecenter/${Number(season)}?w=${Number(week)}`);
}
