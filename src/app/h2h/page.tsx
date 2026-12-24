import type { ManagerId } from "@/lib/constants";
import { getFinals } from "@/lib/season";
import { loadPair, loadPairs } from "./data";
import HeadToHead from "./HeadToHead";

export const metadata = { title: "Head to Head" };

// The league matrix and the default pairing are rendered on the server; other pairs load in the browser.
// A failed query throws, so a stale copy of the page stays up instead of an empty one.
const DEFAULT_PAIR: [ManagerId, ManagerId] = ["Benni", "Erik"];

export default async function HeadToHeadPage() {
  const [pairs, pair, finals] = await Promise.all([loadPairs(), loadPair(...DEFAULT_PAIR), getFinals()]);
  const titles: Record<string, number> = {};
  for (const f of finals) titles[f.winner] = (titles[f.winner] ?? 0) + 1;
  return <HeadToHead titles={titles} initial={{ m1: DEFAULT_PAIR[0], m2: DEFAULT_PAIR[1], pairs, ...pair }} />;
}
