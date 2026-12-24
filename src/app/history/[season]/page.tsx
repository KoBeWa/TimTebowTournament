import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { getFinals, getSeasonState } from "@/lib/season";
import { CURRENT_SEASON, MANAGER_COLORS, MANAGER_INK, SEASONS } from "@/lib/constants";
import { fmtNum, fmtPct, fmtSigned } from "@/lib/format";
import OddsTrend from "@/app/playoffs/OddsTrend";
import PageHeader from "@/components/ui/PageHeader";
import ManagerName from "@/components/ui/ManagerName";
import Helmet from "@/components/manager/Helmet";
import Stars from "@/components/manager/Stars";
import { FieldStrip } from "@/components/field/Field";
import RaceChart from "@/components/charts/RaceChart";
import { raceLines } from "@/components/charts/race";
import { seasonScores } from "./seasonScore";
import { brackets } from "./bracket";
import BracketView, { MatchBox } from "./BracketView";
import YearStrip from "./YearStrip";

export function generateStaticParams() {
  return SEASONS.map((season) => ({ season: String(season) }));
}

export async function generateMetadata({ params }: { params: Promise<{ season: string }> }): Promise<Metadata> {
  return { title: `Saison ${(await params).season}` };
}

async function getSeasonData(year: number) {
  const [state, finals, { data: info }, { data: results }, { data: allPlay }, { data: luck }, { data: odds }] = await Promise.all([
    getSeasonState(year),
    getFinals(),
    supabase.from("seasons").select("reg_season_weeks, total_managers, playoff_teams").eq("year", year).maybeSingle(),
    supabase.from("season_results").select("manager_id, reg_rank, wins, losses, ties, points_for, points_against, max_points_for, lineup_efficiency").eq("season_year", year).order("reg_rank", { ascending: true }),
    supabase.from("v_all_play").select("manager_id, ap_wins, ap_losses, ap_ties, ap_win_pct").eq("season_year", year),
    supabase.from("v_luck").select("manager_id, luck").eq("season_year", year),
    supabase.from("playoff_odds").select("week, manager_id, playoff_pct").eq("season_year", year).order("week"),
  ]);

  return {
    state, finals, info, results: results ?? [],
    allPlay: new Map((allPlay ?? []).map((r) => [r.manager_id, r])),
    luck: new Map((luck ?? []).map((r) => [r.manager_id, Number(r.luck)])),
    trend: (odds ?? []).map((r) => ({ week: r.week as number, manager_id: r.manager_id as string, playoff_pct: Number(r.playoff_pct) })),
  };
}

const TH = "px-3 py-2.5 text-xs font-medium whitespace-nowrap";
const TD = "px-3 py-2.5 whitespace-nowrap tabular-nums";
const STICKY = "sticky left-0 z-[1] bg-paper-2";

export default async function SeasonPage({ params }: { params: Promise<{ season: string }> }) {
  const { season } = await params;
  const year = parseInt(season);
  if (isNaN(year)) notFound();

  const { state, finals, info, results, allPlay, luck, trend } = await getSeasonData(year);
  if (!info) notFound();

  const finalRank = new Map(state.finalRanks.map((p) => [p.manager_id, p.final_rank]));
  const champion = state.champion;
  const sackos = state.finalRanks.filter((p) => p.final_rank === 8).map((p) => p.manager_id);
  const final = finals.find((f) => f.year === year);
  const titles = champion ? finals.filter((f) => f.year <= year && f.winner === champion).length : 0;
  const scores = seasonScores(results.map((r) => ({
    manager_id: r.manager_id,
    apPct: allPlay.has(r.manager_id) ? Number(allPlay.get(r.manager_id)!.ap_win_pct) : null,
    wins: r.wins, losses: r.losses, ties: r.ties, pf: Number(r.points_for),
    rank: finalRank.get(r.manager_id) ?? r.reg_rank,
  })));

  const br = brackets(state);
  const race = raceLines(state.games, info.reg_season_weeks);
  const openFinal = br && !champion ? br.title.last : null;
  const [fa, fb] = openFinal ? openFinal.sides : [null, null];
  const pos = openFinal?.probA == null ? null : Math.round(openFinal.probA * 100);
  const playoffsStarted = state.week > info.reg_season_weeks;

  const championBlock = champion ? (
    <div className="flex items-center gap-4 rounded-[var(--radius-card)] px-4 py-4 lg:flex-col lg:gap-2 lg:py-6 lg:text-center"
      style={{ background: MANAGER_COLORS[champion], color: MANAGER_INK[champion] }}>
      <Helmet id={champion} mono size={88} />
      <div className="min-w-0">
        <Stars n={titles} size={14} className="!text-current" />
        <p className="display-title mt-1 truncate text-3xl">{champion}</p>
        <p className="mt-1 text-sm font-semibold">Champion {year}</p>
        {final && <p className="text-sm tabular-nums">{fmtNum(final.winScore)} zu {fmtNum(final.loseScore)} gegen {final.loser}</p>}
      </div>
    </div>
  ) : (
    <div className="flex items-center gap-4 rounded-[var(--radius-card)] border-2 border-dashed border-rule-2 px-4 py-4 lg:flex-col lg:gap-2 lg:py-6 lg:text-center">
      <span aria-hidden className="score w-[5.5rem] shrink-0 text-center text-5xl">?</span>
      <div>
        <p className="display-title text-2xl">noch offen</p>
        <p className="mt-1 text-sm text-muted">Champion {year}</p>
      </div>
    </div>
  );

  return (
    <div className="space-y-14 sm:space-y-20">
      <div>
        <PageHeader
          title={`Saison ${year}`}
          crumbs={[{ label: "History", href: "/history" }]}
          description={`${info.total_managers} Teams, ${info.reg_season_weeks} Wochen Regular Season, die besten ${info.playoff_teams} spielen um den Titel.`}
        />
        <YearStrip year={year} finals={finals} />

        {br && (
          <section className="turf mt-6 rounded-[var(--radius-card)] px-3 py-6 sm:px-6 sm:py-8">
            <h2 className="section-title">Playoffs</h2>
            {!champion && (
              <p className="mt-2 max-w-[60ch] text-sm text-muted">
                {playoffsStarted ? `Das Finale steigt in Woche ${info.reg_season_weeks + 2}.` : "So wären die Paarungen nach heutigem Stand."}
              </p>
            )}
            <div className="mt-4">
              <BracketView b={br.title} year={year} outcome={championBlock} path={champion} />
            </div>
            {openFinal && fa?.id && fb?.id && pos !== null && (
              <div className="mt-6">
                <FieldStrip a={fa.id} b={fb.id} pos={pos} className="h-10" label={`Siegchance im Finale: ${fa.id} ${pos} Prozent, ${fb.id} ${100 - pos} Prozent`} />
                <div className="mt-2 flex items-center justify-between gap-3 text-sm tabular-nums">
                  <span>{fa.id} {pos} %</span>
                  <Link href={`/h2h?a=${fa.id}&b=${fb.id}`} className="more">Alle Duelle der beiden</Link>
                  <span>{100 - pos} % {fb.id}</span>
                </div>
              </div>
            )}
            <div className="mt-8 max-w-sm">
              <h3 className="mb-1.5 text-sm font-bold">{br.title.other.title}</h3>
              <MatchBox m={br.title.other} year={year} />
            </div>
          </section>
        )}
      </div>

      {br && (
        <section>
          <h2 className="section-title">Platz 5 bis 8</h2>
          <p className="mb-4 mt-2 max-w-[60ch] text-muted">Hier zieht der Verlierer weiter. Wer auch das letzte Spiel verliert, ist der Sacko.</p>
          <BracketView b={br.consolation} year={year} sacko path={sackos[0] ?? null} outcome={
            <div className="border-t-2 border-ink pt-3 lg:text-center">
              <p className="text-sm font-semibold text-bad">Sacko {year}</p>
              {sackos.length ? (
                <p className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2 lg:justify-center">
                  {sackos.map((s) => <ManagerName key={s} id={s} size={32} className="min-h-11 text-lg font-bold" />)}
                </p>
              ) : <p className="display-title mt-2 text-2xl">noch offen</p>}
            </div>
          } />
          <div className="mt-6 max-w-sm">
            <h3 className="mb-1.5 text-sm font-bold">{br.consolation.other.title}</h3>
            <MatchBox m={br.consolation.other} year={year} />
          </div>
        </section>
      )}

      {race.weeks.length > 1 && (
        <section>
          <h2 className="section-title">Das Rennen der Regular Season</h2>
          <p className="mb-5 mt-2 max-w-[60ch] text-muted">Tabellenplatz nach jeder Woche. Über der orangen Linie geht es in die Playoffs.</p>
          <RaceChart lines={race.lines} weeks={race.weeks} cut={info.playoff_teams} />
        </section>
      )}

      <section>
        <h2 className="section-title">Tabelle</h2>
        <p className="mb-4 mt-2 max-w-[62ch] text-muted">
          Der Score von 0 bis 100 ist die Saisonnote: All Play zählt 35 %, Bilanz 25 %, Endplatz 25 % und Punkte 15 %.
          {finalRank.size === 0 ? " Solange die Saison läuft, gilt der Tabellenplatz als Endplatz." : ""}
        </p>
        <div className="cell overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr>
                <th scope="col" className={`${TH} ${STICKY} text-left`}>Manager</th>
                <th scope="col" className={`${TH} text-right`}>Bilanz</th>
                <th scope="col" className={`${TH} text-left`}>Score</th>
                <th scope="col" className={`${TH} text-right`} title="Bilanz, wenn man jede Woche gegen alle gespielt hätte">All Play</th>
                <th scope="col" className={`${TH} text-right`} title="Siege minus erwartete Siege laut All Play">Glück</th>
                <th scope="col" className={`${TH} text-right`} title="Punkte für">Punkte</th>
                <th scope="col" className={`${TH} text-right`} title="Punkte gegen">Gegen</th>
                <th scope="col" className={`${TH} text-right`} title="Punkte mit der jeweils besten Aufstellung">Maximum</th>
                <th scope="col" className={`${TH} text-right`} title="Anteil des Maximums, der aufgestellt war">Aufgestellt</th>
                <th scope="col" className={`${TH} text-right`} title="Endplatzierung">Endplatz</th>
              </tr>
            </thead>
            <tbody>
              {results.map((r) => {
                const ap = allPlay.get(r.manager_id);
                const lk = luck.get(r.manager_id);
                return (
                  <tr key={r.manager_id} className={`border-t border-rule ${r.reg_rank === info.playoff_teams + 1 ? "!border-t-2 !border-accent" : ""}`}>
                    <th scope="row" className={`${TD} ${STICKY} text-left`}>
                      <span className="flex items-center gap-2">
                        <span className="w-3 text-xs font-normal text-muted">{r.reg_rank}</span>
                        <ManagerName id={r.manager_id} className="min-h-9 font-bold text-ink" />
                      </span>
                    </th>
                    <td className={`${TD} text-right font-bold`}>{r.wins}-{r.losses}{r.ties > 0 ? `-${r.ties}` : ""}</td>
                    <td className={TD}>
                      <span className="flex items-center gap-2">
                        <span className="score w-6 text-right text-lg">{scores[r.manager_id]}</span>
                        <span aria-hidden className="h-2 w-16 bg-paper-3 lg:w-24"><span className="block h-full" style={{ width: `${scores[r.manager_id]}%`, background: MANAGER_COLORS[r.manager_id] }} /></span>
                      </span>
                    </td>
                    <td className={`${TD} text-right`}>
                      {ap ? <>{ap.ap_wins}-{ap.ap_losses}{ap.ap_ties ? `-${ap.ap_ties}` : ""} <span className="text-muted">{fmtPct(Number(ap.ap_win_pct))}</span></> : "–"}
                    </td>
                    <td className={`${TD} text-right ${(lk ?? 0) > 0 ? "text-ok" : (lk ?? 0) < 0 ? "text-bad" : ""}`}>{lk !== undefined ? fmtSigned(lk) : "–"}</td>
                    <td className={`${TD} text-right`}>{fmtNum(Number(r.points_for))}</td>
                    <td className={`${TD} text-right`}>{fmtNum(Number(r.points_against))}</td>
                    <td className={`${TD} text-right`}>{r.max_points_for ? fmtNum(Number(r.max_points_for)) : "–"}</td>
                    <td className={`${TD} text-right`}>{r.lineup_efficiency ? fmtPct(Number(r.lineup_efficiency)) : "–"}</td>
                    <td className={`${TD} text-right`}>{finalRank.has(r.manager_id) ? `${finalRank.get(r.manager_id)}.` : "–"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {trend.length > 0 && (
        <section>
          <h2 className="section-title">Playoff-Rennen</h2>
          <p className="mb-4 mt-2 max-w-[60ch] text-muted">
            Die Playoff-Chancen Woche für Woche{year < CURRENT_SEASON ? ", so wie sie damals ausgesehen hätten." : "."}
          </p>
          <OddsTrend trend={trend} season={year}
            note={year < CURRENT_SEASON ? "Nachträglich gerechnet: Saisondurchschnitte bis zur jeweiligen Woche, für die nächste Woche die Projektion der aufgestellten Spieler (ab 2018 Sleeper, davor NFL.com, soweit vorhanden)." : undefined} />
          {year === CURRENT_SEASON && <Link href="/playoffs" className="more mt-2">Alle Playoff-Chancen</Link>}
        </section>
      )}
    </div>
  );
}
