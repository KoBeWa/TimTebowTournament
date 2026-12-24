import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { CURRENT_SEASON, MANAGERS, MANAGER_COLORS, MANAGER_INK } from "@/lib/constants";
import Helmet from "@/components/manager/Helmet";
import Stars from "@/components/manager/Stars";
import ManagerName from "@/components/ui/ManagerName";
import { FieldStrip } from "@/components/field/Field";
import { loadManagerPlayers, playerHref } from "@/lib/players";
import { getSeasonState } from "@/lib/season";
import { fmtNum, fmtPct } from "@/lib/format";
import PlayerPhoto from "../PlayerPhoto";
import Career from "./Career";
import ManagerTabs from "./ManagerTabs";
import { buildRows, type Row } from "./rows";

export function generateStaticParams() {
  return MANAGERS.map((name) => ({ name }));
}

export async function generateMetadata({ params }: { params: Promise<{ name: string }> }): Promise<Metadata> {
  const { name } = await params;
  return { title: name };
}

const MATCHUP_COLS = "season_year, week, manager_a, manager_b, score_a, score_b, is_playoff";

async function getManagerData(id: string) {
  const [results, playoffs, matchupsA, matchupsB, duels] = await Promise.all([
    supabase.from("season_results").select("season_year, reg_rank, wins, losses, ties, points_for").eq("manager_id", id).order("season_year", { ascending: false }),
    supabase.from("playoff_results").select("season_year, final_rank, seed").eq("manager_id", id).order("season_year", { ascending: false }),
    supabase.from("weekly_matchups").select(MATCHUP_COLS).eq("manager_a", id).order("season_year", { ascending: false }).order("week", { ascending: false }),
    supabase.from("weekly_matchups").select(MATCHUP_COLS).eq("manager_b", id).order("season_year", { ascending: false }).order("week", { ascending: false }),
    supabase.from("v_head_to_head").select("opponent_id, total_games, wins, losses, ties").eq("manager_id", id),
  ]);
  const failed = results.error ?? playoffs.error ?? matchupsA.error ?? matchupsB.error ?? duels.error;
  if (failed) throw new Error(failed.message);

  // Normalize matchups so manager is always "me"
  const matchups = [
    ...(matchupsA.data ?? []).map((m) => ({ season: m.season_year, week: m.week, opponent: m.manager_b, myScore: Number(m.score_a), theirScore: Number(m.score_b), is_playoff: m.is_playoff })),
    ...(matchupsB.data ?? []).map((m) => ({ season: m.season_year, week: m.week, opponent: m.manager_a, myScore: Number(m.score_b), theirScore: Number(m.score_a), is_playoff: m.is_playoff })),
  ].sort((a, b) => b.season - a.season || b.week - a.week);

  return {
    results: results.data ?? [],
    playoffs: playoffs.data ?? [],
    matchups,
    duels: (duels.data ?? []).map((d) => ({
      opponent: d.opponent_id as string, games: Number(d.total_games), wins: Number(d.wins), losses: Number(d.losses), ties: Number(d.ties),
    })),
  };
}

// If the player tables fail to load, the page still builds and the browser loads the list itself
async function getPlayerRows(id: string): Promise<Row[] | null> {
  try {
    const data = await loadManagerPlayers(id);
    return data.info.length > 0 ? buildRows(data) : null;
  } catch {
    return null;
  }
}

// The players who stayed longest, with what their picture needs
async function getLoyal(id: string, rows: Row[] | null) {
  const top = [...(rows ?? [])].sort((a, b) => b.weeks - a.weeks || b.points - a.points).slice(0, 6);
  if (top.length === 0) return [];
  const { data: ids } = await supabase.from("mv_player_summary").select("player_key, espn_id").in("player_key", top.map((r) => r.key));
  const espn = new Map((ids ?? []).map((r) => [r.player_key as string, r.espn_id as string | null]));
  const { data: lineups } = await supabase.from("weekly_lineups").select("espn_id, sleeper_id")
    .eq("manager_id", id).in("espn_id", [...espn.values()].filter((v): v is string => !!v)).not("sleeper_id", "is", null);
  const sleeper = new Map((lineups ?? []).map((l) => [l.espn_id as string, l.sleeper_id as string]));
  return top.map((r) => ({ ...r, sleeperId: sleeper.get(espn.get(r.key) ?? "") ?? null }));
}

type Duel = { opponent: string; games: number; wins: number; losses: number; ties: number };

function Rival({ me, duel, heading }: { me: string; duel: Duel; heading: string }) {
  const pos = ((duel.wins + duel.ties / 2) / duel.games) * 100;
  const record = `${duel.wins} Siege, ${duel.losses} Niederlagen${duel.ties ? `, ${duel.ties} unentschieden` : ""}`;
  return (
    <li>
      <h3 className="text-sm font-semibold text-muted">{heading}</h3>
      <div className="mt-2 flex items-center justify-between gap-3">
        <ManagerName id={duel.opponent} size={36} className="display-title text-2xl" />
        <span className="score text-3xl" aria-label={record}>{duel.wins}-{duel.losses}{duel.ties > 0 && `-${duel.ties}`}</span>
      </div>
      <FieldStrip a={me} b={duel.opponent} pos={pos} className="mt-3 h-9" label={`${me} gegen ${duel.opponent}: ${record}`} />
      <div className="mt-1 flex flex-wrap items-center justify-between gap-x-4">
        <p className="text-sm text-muted">{me} hat {fmtPct(duel.wins / duel.games, 0)} der {duel.games} Duelle gewonnen.</p>
        <Link href={`/h2h?a=${me}&b=${duel.opponent}`} className="more">Alle Duelle gegen {duel.opponent}</Link>
      </div>
    </li>
  );
}

export default async function ManagerPage({ params }: { params: Promise<{ name: string }> }) {
  const { name } = await params;
  if (!MANAGERS.includes(name as (typeof MANAGERS)[number])) notFound();

  const [data, players, season] = await Promise.all([getManagerData(name), getPlayerRows(name), getSeasonState()]);
  const loyal = await getLoyal(name, players);

  const championships = data.playoffs.filter((p) => p.final_rank === 1).length;
  const totalWins = data.results.reduce((s, r) => s + (r.wins || 0), 0);
  const totalLosses = data.results.reduce((s, r) => s + (r.losses || 0), 0);
  const totalTies = data.results.reduce((s, r) => s + (r.ties || 0), 0);
  const totalPF = data.results.reduce((s, r) => s + Number(r.points_for || 0), 0);
  const numSeasons = data.results.length;
  const winPct = totalWins / (totalWins + totalLosses + totalTies);
  // The running season has no playoff rows yet; its places count as soon as the regular season is over
  const rank = season.standings.find((s) => s.manager_id === name)?.reg_rank;
  const inRunningPlayoffs = season.week >= season.regWeeks && rank !== undefined && rank <= season.playoffTeams
    && !data.playoffs.some((p) => p.season_year === season.year);
  const playoffApps = data.playoffs.filter((p) => p.seed <= 4).length + (inRunningPlayoffs ? 1 : 0);

  const allScores = data.matchups.map((m) => m.myScore);
  const bestScore = Math.max(...allScores, 0);
  const worstScore = Math.min(...allScores, 999);

  const record = `${totalWins}-${totalLosses}${totalTies > 0 ? `-${totalTies}` : ""}`;
  const secondary = [
    { label: "Punkte gesamt", value: fmtNum(totalPF) },
    { label: "Punkte pro Saison", value: numSeasons ? fmtNum(totalPF / numSeasons) : "0" },
    { label: "Beste Woche", value: fmtNum(bestScore) },
    { label: "Schlechteste Woche", value: worstScore === 999 ? "0" : fmtNum(worstScore) },
  ];
  const career = data.results.map((r) => {
    const po = data.playoffs.find((p) => p.season_year === r.season_year);
    return { year: r.season_year as number, place: (po?.final_rank ?? r.reg_rank) as number, final: !!po };
  });
  const firstYear = data.results.at(-1)?.season_year ?? CURRENT_SEASON;
  const titleYears = data.playoffs.filter((p) => p.final_rank === 1).map((p) => p.season_year).sort();

  const duels = [...data.duels].sort((a, b) => b.wins / b.games - a.wins / a.games || (b.wins - b.losses) - (a.wins - a.losses) || b.games - a.games);
  const best = duels[0], worstDuel = duels.at(-1);

  const color = MANAGER_COLORS[name], ink = MANAGER_INK[name];
  const onColor = {
    background: color, color: ink,
    "--color-ink": ink, "--color-muted": ink, "--color-gold": ink, "--color-focus": ink, "--helmet-mask": ink,
  } as React.CSSProperties;

  return (
    <div className="space-y-14 sm:space-y-20">
      <header className="-mx-4 -mt-7 px-4 pb-7 pt-6 sm:mx-0 sm:mt-0 sm:px-8 sm:pb-9 sm:pt-8" style={onColor}>
        <div className="flex items-center gap-3 sm:gap-8">
          <Helmet id={name} mono size={200} className="h-auto w-20 shrink-0 sm:w-48 lg:w-56" />
          <div className="min-w-0">
            <div className="flex min-h-5"><Stars n={championships} size={20} /></div>
            <h1 className="display-title whitespace-nowrap text-3xl sm:text-6xl lg:text-[7rem]">{name}</h1>
            <p className="mt-2 text-sm sm:text-base">
              {championships === 0 ? `Seit ${firstYear} dabei, noch ohne Titel` : `Champion ${new Intl.ListFormat("de").format(titleYears.map(String))}`}
            </p>
          </div>
        </div>
        <dl className="mt-7 grid grid-cols-2 gap-x-6 gap-y-5 border-t-2 border-current pt-5 sm:grid-cols-4">
          {[["Bilanz Regular Season", record], ["Titel", String(championships)], ["Siegquote", fmtPct(winPct)], ["Playoffs erreicht", String(playoffApps)]].map(([label, value]) => (
            <div key={label} className="flex flex-col-reverse">
              <dt className="mt-1 text-sm">{label}</dt>
              <dd className="score text-4xl sm:text-5xl lg:text-6xl">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-6 flex flex-wrap gap-2">
          <Link href={`/rueckblick?m=${name}`} className="btn" style={{ background: ink, borderColor: ink, color }}>Deine Saison {CURRENT_SEASON}</Link>
          <Link href="/h2h" className="btn" style={{ background: "transparent", borderColor: ink, color: ink }}>Head to Head</Link>
          <Link href={`/trophies/${name}`} className="btn" style={{ background: "transparent", borderColor: ink, color: ink }}>Trophäen</Link>
        </div>
      </header>

      <section>
        <h2 className="section-title">Die Karriere</h2>
        <p className="mt-2 max-w-[62ch] text-muted">
          Der Platz am Ende jeder Saison. Über der orangen Linie sind die ersten vier, ein Stern steht für den Titel.
          {career.some((c) => !c.final) && ` Das gestrichelte Trikot ${CURRENT_SEASON} zeigt den Platz nach der Regular Season.`}
        </p>
        <div className="mt-6"><Career id={name} seasons={career} /></div>
      </section>

      {best && worstDuel && (
        <section>
          <h2 className="section-title">Rivalen</h2>
          <ul className="mt-5 grid gap-x-12 gap-y-8 border-t-2 border-ink pt-5 md:grid-cols-2">
            <Rival me={name} duel={best} heading="Lieblingsgegner" />
            <Rival me={name} duel={worstDuel} heading="Angstgegner" />
          </ul>
        </section>
      )}

      {loyal.length > 0 && (
        <section>
          <h2 className="section-title">Die Treuesten im Kader</h2>
          <ul className="mt-5 grid grid-cols-3 gap-x-4 gap-y-7 border-t-2 border-ink pt-6 lg:grid-cols-6">
            {loyal.map((p) => (
              <li key={p.key}>
                <Link href={playerHref(p.key)} className="group flex flex-col items-center text-center">
                  <span className="rounded-full p-1" style={{ background: color }}>
                    <PlayerPhoto name={p.name} headshot={p.headshot} sleeperId={p.sleeperId} team={p.position === "DST" ? p.team : null}
                      className="h-20 w-20 sm:h-28 sm:w-28" />
                  </span>
                  <span className="mt-2.5 text-sm font-bold leading-tight group-hover:underline">{p.name}</span>
                  <span className="mt-1 text-sm text-muted"><span className="score text-xl text-ink">{p.weeks}</span> Wochen</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <ManagerTabs manager={name} results={data.results} playoffs={data.playoffs}
        matchups={data.matchups.slice(0, 20)} secondary={secondary} players={players} />
    </div>
  );
}
