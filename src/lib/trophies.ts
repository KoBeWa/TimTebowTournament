import { supabase } from "./supabase";

export interface Achievement {
  achievement_key: string;
  manager_id: string;
  season_year: number;
}

export interface RecordHolder {
  record_key: string;
  record_label: string;
  manager_id: string;
}

// The API returns at most 1000 rows per request; the achievements already are close to that
async function allAchievements() {
  const rows: Achievement[] = [];
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from("achievements").select("achievement_key, manager_id, season_year")
      .order("id").range(from, from + 999);
    if (error) throw new Error(error.message);
    rows.push(...((data ?? []) as Achievement[]));
    if (!data || data.length < 1000) return rows;
  }
}

// Only the columns this page counts and groups by; the tables themselves are far wider
export async function loadTrophyData() {
  const [achievements, { data: current, error }] = await Promise.all([
    allAchievements(),
    supabase.from("record_timeline").select("record_key, record_label, manager_id").eq("is_current", true).order("record_label"),
  ]);
  if (error) throw new Error(error.message);
  return { achievements, records: (current ?? []) as RecordHolder[] };
}
