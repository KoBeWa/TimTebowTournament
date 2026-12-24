import { notFound } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { CURRENT_SEASON, SEASONS } from "@/lib/constants";
import { loadPlayerInfo, type PlayerInfo } from "@/lib/players";
import PageHeader from "@/components/ui/PageHeader";
import ManagerName from "@/components/ui/ManagerName";
import PlayerAvatar from "@/components/PlayerAvatar";
import DraftBoard, { type BoardPick } from "./DraftBoard";
import { cleanName, pickLabel, sign } from "../shared";

export function generateStaticParams() {
  return SEASONS.map((season) => ({ season: String(season) }));
}

export async function generateMetadata({ params }: { params: Promise<{ season: string }> }) {
  return { title: `Draft ${(await params).season}` };
}

async function getDraft(season: number) {
  const [picksRes, linkRes, finalRes] = await Promise.all([
    supabase.from("draft_picks").select("round, overall_pick, player_name, position, manager_id, vorp, grade4, actual_pts, projected_pts")
      .eq("season_year", season).order("overall_pick", { ascending: true }),
    supabase.from("mv_player_events").select("player_key, overall_pick").eq("season_year", season).eq("kind", "draft"),
    supabase.from("playoff_results").select("manager_id").eq("season_year", season).eq("final_rank", 1),
  ]);
  if (picksRes.error) throw new Error(picksRes.error.message);
  const keys = new Map((linkRes.data ?? []).map((r) => [Number(r.overall_pick), r.player_key as string]));
  // Headshots are decoration: the board still works without them
  const info: PlayerInfo[] = await loadPlayerInfo([...keys.values()]).catch(() => []);
  const byKey = new Map(info.map((p) => [p.player_key, p]));
  const num = (v: unknown) => (v === null || v === undefined ? null : Number(v));
  const picks: BoardPick[] = (picksRes.data ?? []).map((p) => {
    const key = keys.get(p.overall_pick) ?? null;
    return {
      round: p.round, overall_pick: p.overall_pick, player_name: cleanName(p.player_name), position: p.position, manager_id: p.manager_id,
      vorp: num(p.vorp), grade4: num(p.grade4), actual_pts: num(p.actual_pts), expected: num(p.projected_pts),
      playerKey: key, headshot: (key && byKey.get(key)?.headshot) || null,
    };
  });
  return { picks, running: season === CURRENT_SEASON && !finalRes.data?.length };
}

// Phones give the name the room: smaller type for name and grade
function Headline({ title, p, tone }: { title: string; p: BoardPick; tone: "text-ok" | "text-bad" }) {
  const body = (
    <>
      <PlayerAvatar p={p} size={64} />
      <span className="min-w-0 flex-1">
        <span className="display-title block break-words text-lg sm:text-2xl">{p.player_name}</span>
        <span className="mt-1 block text-sm text-muted">{p.position}, Pick {pickLabel(p.round, p.overall_pick)}</span>
      </span>
      <span className={`score shrink-0 text-2xl sm:text-4xl ${tone}`}>{sign(p.grade4 ?? 0)}</span>
    </>
  );
  return (
    <section className="min-w-0 border-t-2 border-ink pt-3">
      <h2 className="mb-3 flex items-center justify-between gap-3 text-sm text-muted">
        <span>{title}</span>
        <ManagerName id={p.manager_id} className="font-bold text-ink" />
      </h2>
      {p.playerKey
        ? <Link href={`/players/${encodeURIComponent(p.playerKey)}`} className="flex items-center gap-3 hover:bg-surface-2">{body}</Link>
        : <div className="flex items-center gap-3">{body}</div>}
    </section>
  );
}

export default async function DraftDetailPage({ params }: { params: Promise<{ season: string }> }) {
  const { season: seasonStr } = await params;
  const season = parseInt(seasonStr);
  if (isNaN(season)) notFound();

  const { picks, running } = await getDraft(season);
  if (!picks.length) notFound();
  const rounds = new Set(picks.map((p) => p.round)).size;
  const graded = picks.filter((p) => p.grade4 !== null).sort((a, b) => b.grade4! - a.grade4!);
  const best = graded[0], worst = graded.at(-1);
  const i = SEASONS.indexOf(season);

  return (
    <div className="space-y-12">
      <PageHeader
        title={`Draft ${season}`}
        description={`${picks.length} Picks in ${rounds} Runden. ${running ? "Die Saison läuft noch, die Noten ändern sich mit jedem Spieltag." : "Jeder Pick mit der Note, die er am Ende bekam."}`}
        crumbs={[{ label: "Drafts", href: "/drafts" }]}
      >
        {i > 0 && <Link href={`/drafts/${SEASONS[i - 1]}`} className="btn">Draft {SEASONS[i - 1]}</Link>}
        {i < SEASONS.length - 1 && <Link href={`/drafts/${SEASONS[i + 1]}`} className="btn">Draft {SEASONS[i + 1]}</Link>}
      </PageHeader>

      {best && worst && (
        <div className="grid grid-cols-1 gap-x-10 gap-y-8 md:grid-cols-2">
          <Headline title="Bester Pick" p={best} tone="text-ok" />
          <Headline title="Schlechtester Pick" p={worst} tone="text-bad" />
        </div>
      )}

      <DraftBoard picks={picks} season={season} />
    </div>
  );
}
