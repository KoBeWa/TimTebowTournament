import type { Metadata } from "next";
import { supabase } from "@/lib/supabase";
import PageHeader from "@/components/ui/PageHeader";
import Scouting from "./Scouting";
import type { RankingRow } from "./metrics";

export const metadata: Metadata = { title: "Rankings" };

// Every graded pick, so the draft value is the mean over all picks as on /drafts
async function getPickGrades() {
  const rows: { manager_id: string; grade4: number }[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from("draft_picks").select("manager_id, grade4").not("grade4", "is", null)
      .order("season_year").order("overall_pick").range(from, from + 999);
    if (error) throw new Error(error.message);
    rows.push(...(data ?? []));
    if (!data || data.length < 1000) return rows;
  }
}

// Supabase returns at most 1000 rows per request
async function getAchievementOwners() {
  const rows: { manager_id: string }[] = [];
  for (let from = 0; ; from += 1000) {
    const { data } = await supabase.from("achievements").select("manager_id").order("id").range(from, from + 999);
    rows.push(...(data ?? []));
    if (!data || data.length < 1000) return rows;
  }
}

async function getRankings(): Promise<RankingRow[]> {
  // Manual aggregation via separate queries
  const [
    { data: base },
    { data: leagueRec },
    draft,
    { data: coach },
    { data: manager },
    { data: ptsShare },
    { data: records },
    achievements,
  ] = await Promise.all([
    supabase.from("v_alltime_standings").select("manager_id, avg_pf_per_season"),
    supabase.from("v_league_records").select("manager_id, avg_sos, total_luck, top_score_pct"),
    getPickGrades(),
    supabase.from("v_league_rating").select("manager_id, coach_score"),
    supabase.from("v_lineup_efficiency").select("manager_id, lineup_efficiency"),
    supabase.from("v_points_share").select("manager_id, points_share_pct"),
    supabase.from("record_timeline").select("manager_id, is_current").eq("is_current", true),
    getAchievementOwners(),
  ]);

  // Aggregate per manager
  const avgDraft: Record<string, number[]> = {};
  const avgCoach: Record<string, number[]> = {};
  for (const r of draft) {
    (avgDraft[r.manager_id] ??= []).push(Number(r.grade4));
  }
  for (const r of coach ?? []) {
    (avgCoach[r.manager_id] ??= []).push(Number(r.coach_score));
  }

  const avgManager: Record<string, number[]> = {};
  for (const r of manager ?? []) {
    (avgManager[r.manager_id] ??= []).push(Number(r.lineup_efficiency));
  }

  const avgPtsShare: Record<string, number[]> = {};
  for (const r of ptsShare ?? []) {
    (avgPtsShare[r.manager_id] ??= []).push(Number(r.points_share_pct));
  }

  const recordCount: Record<string, number> = {};
  for (const r of records ?? []) {
    recordCount[r.manager_id] = (recordCount[r.manager_id] ?? 0) + 1;
  }

  const achCount: Record<string, number> = {};
  for (const r of achievements) {
    achCount[r.manager_id] = (achCount[r.manager_id] ?? 0) + 1;
  }

  const avg = (arr: number[]) => arr.reduce((s, v) => s + v, 0) / arr.length;

  type LeagueRecRow = { manager_id: string; avg_sos: unknown; total_luck: unknown; top_score_pct: unknown };
  const leagueMap: Record<string, LeagueRecRow> = {};
  for (const r of leagueRec ?? []) leagueMap[r.manager_id] = r;

  return (base ?? []).map((r) => ({
    manager_id: r.manager_id,
    avg_draft: avg(avgDraft[r.manager_id] ?? [0]),
    avg_manager_pct: avg(avgManager[r.manager_id] ?? [0]) * 100,
    avg_coach: avg(avgCoach[r.manager_id] ?? [0]),
    avg_sos: Number(leagueMap[r.manager_id]?.avg_sos ?? 0),
    total_luck: Number(leagueMap[r.manager_id]?.total_luck ?? 0),
    top_score_pct: Number(leagueMap[r.manager_id]?.top_score_pct ?? 0),
    current_records: recordCount[r.manager_id] ?? 0,
    achievements: achCount[r.manager_id] ?? 0,
    avg_points_share: avg(avgPtsShare[r.manager_id] ?? [0]),
    avg_pf_season: Number(r.avg_pf_per_season),
  }));
}

export default async function RankingsPage() {
  const rows = await getRankings();

  return (
    <div>
      <PageHeader title="Rankings" description="Der Scouting-Bericht: Wer in der Liga was am besten kann, über alle Saisons." />
      <Scouting rows={rows} />
    </div>
  );
}
