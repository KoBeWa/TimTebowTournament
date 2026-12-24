import type { Metadata } from "next";
import { supabase } from "@/lib/supabase";
import { isBlunder, achievementLabel } from "@/lib/classifications";
import { MANAGERS } from "@/lib/constants";
import Link from "next/link";
import { notFound } from "next/navigation";
import Helmet from "@/components/manager/Helmet";
import { achievementIcon, achievementText, achievementValue } from "../achievements";
import Shelf, { type TrophyCard, type Group } from "./Shelf";

const CATEGORY_ORDER = ["champion", "season", "matchup", "draft", "roster"] as const;
const CATEGORY_LABELS: Record<string, string> = {
  champion: "Champion",
  season: "Season",
  matchup: "Matchup",
  draft: "Draft",
  roster: "Roster",
};

interface Achievement {
  achievement_key: string;
  achievement_category: string;
  manager_id: string;
  season_year: number;
  value: string | number | null;
  description: string;
  weekly_matchups: { week: number } | null;
}

export async function generateStaticParams() {
  return MANAGERS.map((m) => ({ manager: encodeURIComponent(m) }));
}

export async function generateMetadata({ params }: { params: Promise<{ manager: string }> }): Promise<Metadata> {
  return { title: `Trophäen von ${decodeURIComponent((await params).manager)}` };
}

export default async function ManagerTrophyPage({ params }: { params: Promise<{ manager: string }> }) {
  const { manager } = await params;
  const name = decodeURIComponent(manager);

  if (!(MANAGERS as readonly string[]).includes(name)) notFound();

  const { data, error } = await supabase
    .from("achievements")
    .select("*, weekly_matchups(week)")
    .eq("manager_id", name)
    .order("season_year", { ascending: true });
  if (error) throw new Error(error.message);

  const achievements: Achievement[] = data ?? [];
  const positive = achievements.filter((a) => !isBlunder(a.achievement_key));
  const blunders = achievements.filter((a) => isBlunder(a.achievement_key));
  const yearsOf = (key: string) => achievements.filter((a) => a.achievement_key === key).map((a) => a.season_year).sort();

  const groups: Group[] = [
    ...CATEGORY_ORDER.map((cat) => ({
      key: cat as string,
      label: CATEGORY_LABELS[cat],
      cards: toCards(positive.filter((a) => a.achievement_category === cat), false),
    })),
    { key: "blunders", label: "Schrottregal", cards: toCards(blunders, true) },
  ].filter((g) => g.cards.length > 0);

  return (
    <div>
      <nav aria-label="Pfad" className="-mt-2 mb-2 flex flex-wrap items-center justify-between gap-x-6">
        <Link href="/trophies" className="more">Zurück zum Trophy Room</Link>
        <Link href={`/manager/${name}`} className="more">Profil von {name}</Link>
      </nav>

      <Shelf key={name} name={name} groups={groups} total={achievements.length} positive={positive.length} blunders={blunders.length}
        gold={yearsOf("champion")} silver={yearsOf("runner_up")} bronze={yearsOf("third_place")} />

      <nav aria-label="Regale der anderen" className="mt-14">
        <h2 className="section-title">In die anderen Regale schauen</h2>
        <ul className="mt-4 grid grid-cols-4 gap-1 border-t-2 border-ink pt-2 sm:grid-cols-8">
          {MANAGERS.map((m) => (
            <li key={m}>
              <Link href={`/trophies/${m}`} aria-current={m === name ? "page" : undefined}
                className={`flex min-h-16 flex-col items-center justify-center gap-1 rounded-card text-sm font-semibold hover:bg-surface-2 ${m === name ? "bg-surface-3" : ""}`}>
                <Helmet id={m} size={36} />{m}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}

// One entry per kind, most often first; repeats are stacked with a count
function toCards(items: Achievement[], blunder: boolean): TrophyCard[] {
  const byKey: Record<string, Achievement[]> = {};
  for (const a of items) (byKey[a.achievement_key] ??= []).push(a);
  return Object.entries(byKey)
    .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))
    .map(([key, list]) => ({
      key,
      title: achievementLabel(key),
      icon: achievementIcon(key, blunder),
      description: achievementText(key, list[0].description),
      times: list
        .slice()
        .sort((a, b) => a.season_year - b.season_year || (a.weekly_matchups?.week ?? 0) - (b.weekly_matchups?.week ?? 0))
        .map((a) => ({
          year: a.season_year,
          week: a.weekly_matchups?.week ?? null,
          value: a.value == null || a.value === "" ? null : achievementValue(key, String(a.value)),
        })),
    }));
}
