import type { Metadata } from "next";
import { loadTrophyData } from "@/lib/trophies";
import TrophyRoom from "./TrophyRoom";

export const metadata: Metadata = { title: "Trophy Room" };

// A failed query throws, so a stale copy of the page stays up instead of an empty cabinet
export default async function TrophyRoomPage() {
  return <TrophyRoom {...await loadTrophyData()} />;
}
