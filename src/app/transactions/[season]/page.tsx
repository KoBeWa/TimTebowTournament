import { cleanName } from "@/app/drafts/shared";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { fetchAll, type PlayerInfo } from "@/lib/players";
import { CURRENT_SEASON, SEASONS } from "@/lib/constants";
import PageHeader from "@/components/ui/PageHeader";
import SeasonLog, { type Pickup } from "./SeasonLog";

export function generateStaticParams() {
  return SEASONS.map((season) => ({ season: String(season) }));
}

type Props = { params: Promise<{ season: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `Transactions ${(await params).season}` };
}

// "Kyle Pitts Sr." and "Kyle Pitts" are the same man
const nameKey = (name: string) => name.toLowerCase().replace(/[^a-z ]/g, "").replace(/ (jr|sr|ii|iii|iv)$/, "").trim();

async function getPickups(season: number): Promise<Pickup[]> {
  const [{ data, error }, players] = await Promise.all([
    supabase
      .from("fa_pickups")
      .select("first_week, manager_id, player_name, position, pickup_score, points_after_pickup, avg_points")
      .eq("season_year", season)
      .order("first_week", { ascending: true })
      .order("pickup_score", { ascending: false }),
    fetchAll<PlayerInfo>((from, to) => supabase.from("mv_player_summary")
      .select("player_key, player_name, position, headshot").order("player_key").range(from, to)),
  ]);
  if (error) throw new Error(error.message);

  const byName = new Map<string, PlayerInfo>();
  for (const p of players) {
    byName.set(`${nameKey(p.player_name)}|${p.position}`, p);
    byName.set(nameKey(p.player_name), p);
  }
  const num = (v: unknown) => (v == null ? null : Number(v));
  return (data ?? []).map((r) => {
    const p = byName.get(`${nameKey(r.player_name)}|${r.position}`) ?? byName.get(nameKey(r.player_name));
    return {
      week: Number(r.first_week),
      manager: r.manager_id as string,
      player_name: cleanName(r.player_name as string),
      position: r.position as string | null,
      score: num(r.pickup_score),
      points: num(r.points_after_pickup),
      avg: num(r.avg_points),
      key: p?.player_key ?? null,
      headshot: p?.headshot ?? null,
    };
  });
}

export default async function TransactionSeasonPage({ params }: Props) {
  const { season: seasonStr } = await params;
  const season = Number(seasonStr);
  if (!SEASONS.includes(season)) notFound();
  const pickups = await getPickups(season);

  return (
    <div className="space-y-8 sm:space-y-10">
      <div>
        <PageHeader
          title={`Transactions ${season}`}
          description={pickups.length ? `${pickups.length} Pickups, Woche für Woche.` : undefined}
          crumbs={[{ label: "allen Transactions", href: "/transactions" }]}
        />
        <nav aria-label="Saison wählen" className="no-scrollbar flex overflow-x-auto border-b border-rule-2">
          {SEASONS.slice().reverse().map((s) => (
            <Link key={s} href={`/transactions/${s}`} aria-current={s === season ? "page" : undefined}
              className={`flex min-h-11 shrink-0 items-center px-3 tabular-nums no-underline ${
                s === season ? "font-bold text-ink shadow-[inset_0_-4px_0_var(--color-accent)]" : "text-muted hover:text-ink"}`}>
              {s}
            </Link>
          ))}
        </nav>
      </div>

      {pickups.length === 0 ? (
        <div className="cell flex flex-col items-start gap-3 p-5">
          {season === CURRENT_SEASON ? (
            <>
              <p>Noten für die Pickups {season} gibt es noch nicht. Die Moves stehen schon in der Liste.</p>
              <Link href={`/transactions?season=${season}&tab=log`} className="btn">Zur Liste der Moves {season}</Link>
            </>
          ) : (
            <>
              <p>Für {season} gibt es keine bewerteten Pickups.</p>
              <Link href="/transactions" className="btn">Zur Übersicht aller Transactions</Link>
            </>
          )}
        </div>
      ) : <SeasonLog key={season} pickups={pickups} />}
    </div>
  );
}
