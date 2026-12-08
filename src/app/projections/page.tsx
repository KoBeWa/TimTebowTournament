import { supabase } from "@/lib/supabase";
import PageHeader from "@/components/ui/PageHeader";
import ProjectionTabs, { type ProjRow } from "./ProjectionTabs";

export const revalidate = 3600;

async function load(): Promise<ProjRow[]> {
  const rows: ProjRow[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from("v_matchup_projections")
      .select("season_year, week, is_playoff, manager_id, opponent_id, score, opp_score, proj, opp_proj")
      .eq("complete", true).order("season_year").order("week").order("manager_id").range(from, from + 999);
    if (error) throw new Error(error.message);
    for (const r of data ?? []) {
      rows.push({
        season: r.season_year, week: r.week, playoff: !!r.is_playoff, manager: r.manager_id, opponent: r.opponent_id,
        score: Number(r.score), oppScore: Number(r.opp_score), proj: Number(r.proj), oppProj: Number(r.opp_proj),
      });
    }
    if (!data || data.length < 1000) break;
  }
  return rows;
}

export default async function ProjectionsPage() {
  const rows = await load();
  return (
    <div className="space-y-8">
      <PageHeader title="Projektionen" description="Wer seine Projektion schlägt, wie oft der Favorit gewinnt und welche Spiele am meisten überraschen." />
      {rows.length === 0
        ? <div className="cell p-6 text-sm text-text-secondary">Es gibt noch keine vollständigen Projektionen.</div>
        : <ProjectionTabs rows={rows} />}
    </div>
  );
}
