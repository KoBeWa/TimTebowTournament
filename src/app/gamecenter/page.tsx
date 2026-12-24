import type { Metadata } from "next";
import { CURRENT_SEASON } from "@/lib/constants";
import { loadSeasonWeeks, loadWeekView } from "@/lib/gamecenter";
import GamecenterBrowser from "./GamecenterBrowser";

export const metadata: Metadata = { title: "Gamecenter" };

// The current season's latest week is rendered on the server; other weeks load in the browser.
// A failed query throws, so a stale copy of the page stays up instead of an empty one.
export default async function GamecenterPage() {
  const view = await loadWeekView(await loadSeasonWeeks(CURRENT_SEASON), null);
  return <GamecenterBrowser initial={view} />;
}
