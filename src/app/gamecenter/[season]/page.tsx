import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SEASONS } from "@/lib/constants";
import { loadSeasonWeeks, loadWeekView } from "@/lib/gamecenter";
import GamecenterBrowser from "../GamecenterBrowser";

export function generateStaticParams() {
  return SEASONS.map((season) => ({ season: String(season) }));
}

export async function generateMetadata({ params }: { params: Promise<{ season: string }> }): Promise<Metadata> {
  return { title: `Gamecenter ${(await params).season}` };
}

export default async function GamecenterSeasonPage({ params }: { params: Promise<{ season: string }> }) {
  const season = Number((await params).season);
  if (!SEASONS.includes(season)) notFound();
  const view = await loadWeekView(await loadSeasonWeeks(season), null);
  return <GamecenterBrowser key={season} initial={view} />;
}
