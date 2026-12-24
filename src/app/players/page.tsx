import type { Metadata } from "next";
import { loadPlayerList } from "@/lib/players";
import PlayersBrowser from "./PlayersBrowser";

export const metadata: Metadata = { title: "Spieler" };

// Rendered on the server and revalidated with the layout; the list changes once a week.
// A failed query throws, so a stale copy of the page stays up instead of an empty list.
export default async function PlayersPage() {
  const players = await loadPlayerList();
  return <PlayersBrowser players={players} />;
}
