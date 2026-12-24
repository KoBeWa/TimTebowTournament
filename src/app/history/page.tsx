import type { Metadata } from "next";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { getSeasonSummaries } from "@/lib/queries";
import { getFinals, getSeasonState } from "@/lib/season";
import { CURRENT_SEASON, MANAGER_COLORS, MANAGER_INK } from "@/lib/constants";
import PageHeader from "@/components/ui/PageHeader";
import ManagerName from "@/components/ui/ManagerName";
import Helmet from "@/components/manager/Helmet";
import Rafters from "@/components/manager/Rafters";
import AllTimeRankings, { type AllTimeRow } from "./AllTimeRankings";
import AllTimeTrends from "./AllTimeTrends";
import { getTrendData } from "./trends";

export const metadata: Metadata = { title: "History" };

async function getSeasonResults() {
  const { data } = await supabase
    .from("season_results")
    .select("season_year, reg_rank, manager_id, wins, losses")
    .order("season_year", { ascending: false })
    .order("reg_rank", { ascending: true });
  return data ?? [];
}

async function getAllTimeRankings(): Promise<AllTimeRow[]> {
  const [{ data: standings }, { data: eloData }] = await Promise.all([
    supabase
      .from("v_alltime_standings")
      .select("manager_id, reg_wins, reg_losses, reg_ties, po_wins, po_losses, po_ties, real_po_wins, real_po_losses, total_wins, total_losses, total_ties, total_pf, avg_pf_per_game, allplay_wins, allplay_losses, championships, runner_up, third_place, playoff_appearances"),
    supabase
      .from("v_elo_current")
      .select("manager_id, current_elo"),
  ]);

  const eloByManager: Record<string, number> = {};
  for (const row of eloData ?? []) {
    eloByManager[row.manager_id] = Math.round(Number(row.current_elo));
  }
  const rec = (w: number, l: number, t: number) => ({ w: w ?? 0, l: l ?? 0, t: t ?? 0 });

  return (standings ?? []).map((r) => {
    const gold = r.championships ?? 0;
    const silver = r.runner_up ?? 0;
    const bronze = r.third_place ?? 0;
    return {
      manager_id: r.manager_id,
      total: rec(r.total_wins, r.total_losses, r.total_ties),
      regular: rec(r.reg_wins, r.reg_losses, r.reg_ties),
      playoffs: rec(r.po_wins, r.po_losses, r.po_ties),
      bracket: rec(r.real_po_wins, r.real_po_losses, 0),
      allPlay: rec(Number(r.allplay_wins), Number(r.allplay_losses), 0),
      pf: Number(r.total_pf ?? 0),
      ppg: Number(r.avg_pf_per_game ?? 0),
      elo: eloByManager[r.manager_id] ?? null,
      playoffAppearances: r.playoff_appearances ?? 0,
      gold,
      silver,
      bronze,
      medalScore: gold * 8 + silver * 5 + bronze * 2,
    };
  });
}

export default async function HistoryPage() {
  const [seasons, results, allTime, trends, finals, state, { data: sackos }] = await Promise.all([
    getSeasonSummaries(),
    getSeasonResults(),
    getAllTimeRankings(),
    getTrendData(),
    getFinals(),
    getSeasonState(),
    // Shared last place is possible (2017), so every manager with final rank 8 is named
    supabase.from("playoff_results").select("season_year, manager_id").eq("final_rank", 8),
  ]);

  const openFinal = state.next.find((f) => f.title === "Finale");
  const open = state.champion ? undefined
    : { year: CURRENT_SEASON, note: openFinal ? `${openFinal.a} oder ${openFinal.b}` : "noch offen" };

  return (
    <div className="space-y-14 sm:space-y-20">
      <section>
        <PageHeader title="History" description="Jeder Titel seit 2015, die ewige Tabelle und jede Saison zum Nachschlagen." />
        <h2 className="sr-only">Championbanner</h2>
        <Rafters finals={finals} open={open} />
      </section>

      <AllTimeRankings rows={allTime} />

      <AllTimeTrends data={trends} />

      <section>
        <h2 className="section-title">Alle Saisons</h2>
        <p className="mb-5 mt-2 max-w-[60ch] text-muted">Champion, die drei Besten der Regular Season und der Sacko. Ein Tipp öffnet die Saison.</p>
        <ul className="border-t-2 border-ink">
          {seasons.map((s) => {
            const topThree = results.filter((r) => r.season_year === s.year).slice(0, 3);
            const champ = s.champion !== "—" && s.champion ? s.champion : null;
            return (
              <li key={s.year} className="border-b border-rule">
                <Link href={`/history/${s.year}`}
                  className="grid grid-cols-[3.75rem_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 py-3 hover:bg-surface-2 md:grid-cols-[5rem_13rem_minmax(0,1fr)_9rem] md:gap-x-6">
                  <span className="score text-2xl">{s.year}</span>
                  {champ ? (
                    <span className="flex min-h-11 items-center gap-2.5 rounded-[var(--radius-card)] px-3 font-bold"
                      style={{ background: MANAGER_COLORS[champ], color: MANAGER_INK[champ] }}>
                      <Helmet id={champ} mono size={26} /><span className="sr-only">Champion </span>{champ}
                    </span>
                  ) : (
                    <span className="flex min-h-11 items-center rounded-[var(--radius-card)] border border-dashed border-rule-2 px-3 text-muted">Saison läuft</span>
                  )}
                  <span className="order-last col-span-3 flex flex-wrap gap-x-4 gap-y-1 text-sm md:order-none md:col-span-1">
                    <span className="sr-only">Regular Season: </span>
                    {topThree.map((r, i) => (
                      <span key={r.manager_id} className="inline-flex items-center gap-1.5">
                        <span className="tabular-nums text-muted">{i + 1}.</span>
                        <ManagerName id={r.manager_id} plain size={18} />
                        <span className="tabular-nums text-muted">{r.wins}-{r.losses}</span>
                      </span>
                    ))}
                  </span>
                  <span className="text-right text-sm text-muted">{champ ? <>Sacko {(sackos ?? []).filter((x) => x.season_year === s.year).map((x) => x.manager_id).join(" und ")}</> : `${s.reg_season_weeks} Wochen`}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
