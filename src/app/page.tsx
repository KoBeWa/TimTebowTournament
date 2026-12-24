import { getSeasonState } from "@/lib/season";
import HomeView from "./home/HomeView";

// The home page follows the week: re-rendered at least every 5 minutes (the rest of the site hourly),
// so the weekly sync shows up soon after it ran.
export const revalidate = 300;

export default async function HomePage() {
  return <HomeView state={await getSeasonState()} />;
}
