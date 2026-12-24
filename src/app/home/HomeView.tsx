import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { CURRENT_SEASON } from "@/lib/constants";
import { advances, getFinals, type Fixture, type SeasonState } from "@/lib/season";
import { fmtNum } from "@/lib/format";
import ManagerName from "@/components/ui/ManagerName";
import { FieldStrip } from "@/components/field/Field";
import RaceChart from "@/components/charts/RaceChart";
import { raceLines } from "@/components/charts/race";
import Rafters from "@/components/manager/Rafters";
import { recordLabel } from "@/app/trophies/records/labels";
import { ChampionHero, NextGameHero } from "./Hero";

async function getNewRecords() {
  const { data } = await supabase.from("record_timeline")
    .select("record_key, record_label, manager_id, from_week, record_value")
    .eq("is_current", true).eq("from_year", CURRENT_SEASON).order("from_week", { ascending: false }).order("record_label").limit(6);
  return data ?? [];
}

async function getDuel(a: string, b: string) {
  const { data } = await supabase.from("v_head_to_head").select("wins, losses, ties").eq("manager_id", a).eq("opponent_id", b).maybeSingle();
  if (!data) return "";
  const { wins, losses } = data;
  if (wins === losses) return `Im direkten Vergleich steht es ${wins} zu ${losses}.`;
  return `Im direkten Vergleich führt ${wins > losses ? a : b} mit ${Math.max(wins, losses)} zu ${Math.min(wins, losses)}.`;
}

function FixtureRow({ f }: { f: Fixture }) {
  const pos = Math.round(f.probA * 100);
  return (
    <li>
      {f.title && (
        <h3 className="mb-2 text-base font-bold">{f.title}
          {f.stake === 4 && f.title !== "Trostrunde" && <span className="font-normal text-muted">, der Verlierer wird Sacko</span>}
        </h3>
      )}
      <div className="flex items-center justify-between gap-3">
        <ManagerName id={f.a} size={28} className="text-lg font-bold" />
        <ManagerName id={f.b} size={28} flip className="text-lg font-bold" />
      </div>
      <FieldStrip a={f.a} b={f.b} pos={pos} className="mt-2 h-8" label={`Siegchance: ${f.a} ${pos} Prozent, ${f.b} ${100 - pos} Prozent`} />
      <div className="mt-1.5 flex justify-between text-sm tabular-nums text-muted"><span>{pos} %</span><span>{100 - pos} %</span></div>
    </li>
  );
}

// Final week, any other week, or between the seasons: the state decides what leads
export default async function HomeView({ state }: { state: SeasonState }) {
  const [finals, records] = await Promise.all([getFinals(), getNewRecords()]);
  const { standings, lastGames, next, week, regWeeks, playoffTeams } = state;

  const titles = finals.reduce<Record<string, number>>((acc, f) => ({ ...acc, [f.winner]: (acc[f.winner] ?? 0) + 1 }), {});
  const running = week > 0 && !state.champion;
  const seeds = new Map(standings.map((s) => [s.manager_id, s.reg_rank]));
  // The final leads; in any other week the closest game does
  const lead = next.length === 0 ? null
    : next.find((f) => f.title === "Finale") ?? [...next].filter((f) => f.stake === 1).sort((x, y) => Math.abs(x.probA - 0.5) - Math.abs(y.probA - 0.5))[0];
  const others = next.filter((f) => f !== lead);
  const duel = lead ? await getDuel(lead.a, lead.b) : "";
  const isFinal = lead?.title === "Finale";
  const reigning = finals.at(-1);
  const race = raceLines(state.games, regWeeks);
  const top = lastGames.flatMap((g) => [{ id: g.manager_a, s: g.score_a }, { id: g.manager_b, s: g.score_b }]).sort((x, y) => y.s - x.s)[0];
  const average = lastGames.reduce((sum, g) => sum + g.score_a + g.score_b, 0) / (lastGames.length * 2 || 1);
  const margin = (g: (typeof lastGames)[number]) => Math.abs(g.score_a - g.score_b);
  const closest = [...lastGames].sort((x, y) => margin(x) - margin(y))[0];

  return (
    <div className="space-y-14 sm:space-y-20">
      {lead ? (
        <NextGameHero fixture={lead} titles={titles} record={duel} link={`/h2h?a=${lead.a}&b=${lead.b}`}
          heading={isFinal ? `Finale ${CURRENT_SEASON}, Woche ${lead.week}` : lead.title ? `${lead.title} ${CURRENT_SEASON}` : `Topspiel der Woche ${lead.week}`} />
      ) : reigning && <ChampionHero final={reigning} titles={titles[reigning.winner] ?? 0} />}

      {others.length > 0 && (
        <section>
          <h2 className="section-title">{isFinal ? "Außerdem diese Woche" : `Die weiteren Spiele in Woche ${next[0].week}`}</h2>
          <ul className="mt-6 grid gap-x-10 gap-y-8 md:grid-cols-3">{others.map((f) => <FixtureRow key={f.a} f={f} />)}</ul>
        </section>
      )}

      {running && lastGames.length > 0 && (
        <section>
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
            <div>
              <h2 className="section-title">So lief Woche {week}</h2>
              {top && (
                <p className="mt-2 max-w-[62ch] text-muted">
                  {top.id} war mit {fmtNum(top.s)} Punkten am stärksten, der Schnitt der Liga lag bei {fmtNum(average)}. Am engsten war {closest.manager_a} gegen {closest.manager_b} mit {fmtNum(margin(closest))} Punkten Abstand.
                </p>
              )}
            </div>
            <Link href="/gamecenter" className="more">Aufstellungen im Gamecenter</Link>
          </div>
          <ul className="mt-5 grid gap-x-10 border-t-2 border-ink md:grid-cols-2">
            {lastGames.map((g) => {
              // a playoff tie goes to the better seed, a tie in the regular season has no loser
              const winner = g.title || g.score_a !== g.score_b ? advances(g, seeds) : null;
              const aLost = winner === g.manager_b, bLost = winner === g.manager_a;
              return (
                <li key={g.manager_a} className="border-b border-rule">
                  <Link href={`/gamecenter/${CURRENT_SEASON}/${g.week}?a=${g.manager_a}&b=${g.manager_b}`} className="block py-3 hover:bg-surface-2">
                    {g.title && <span className="block text-sm text-muted">{g.title}</span>}
                    <span className="mt-1 grid grid-cols-[1fr_auto_auto_1fr] items-center gap-2 sm:gap-3">
                      <ManagerName plain id={g.manager_a} size={26} className={aLost ? "text-muted" : "font-bold"} />
                      <span className={`score text-xl sm:text-2xl ${aLost ? "text-muted opacity-80" : ""}`}>{fmtNum(g.score_a)}</span>
                      <span className={`score text-xl sm:text-2xl ${bLost ? "text-muted opacity-80" : ""}`}>{fmtNum(g.score_b)}</span>
                      <ManagerName plain id={g.manager_b} size={26} flip className={bLost ? "text-muted" : "font-bold"} />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {race.weeks.length > 1 && (
        <section>
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
            <div>
              <h2 className="section-title">Der Weg durch die Saison</h2>
              <p className="mt-2 max-w-[60ch] text-muted">Tabellenplatz nach jeder Woche. Über der orangen Linie geht es in die Playoffs.</p>
            </div>
            <Link href={`/history/${CURRENT_SEASON}`} className="more">Tabelle {CURRENT_SEASON}</Link>
          </div>
          <div className="mt-6"><RaceChart lines={race.lines} weeks={race.weeks} cut={playoffTeams} /></div>
        </section>
      )}

      <section>
        <div className="mb-5 flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
          <h2 className="section-title">Alle Champions seit 2015</h2>
          <Link href="/history" className="more">Die ganze Ligageschichte</Link>
        </div>
        <Rafters finals={finals} open={running || standings.length > 0 && !state.champion
          ? { year: CURRENT_SEASON, note: isFinal && lead ? `${lead.a} oder ${lead.b}` : "noch offen" } : undefined} />
      </section>

      {records.length > 0 && (
        <section>
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
            <h2 className="section-title">Neue Rekorde {CURRENT_SEASON}</h2>
            <Link href="/trophies/records" className="more">Alle Rekorde</Link>
          </div>
          <ul className="mt-5 grid gap-x-10 border-t-2 border-ink md:grid-cols-2">
            {records.map((r) => (
              <li key={r.record_key} className="border-b border-rule">
                <Link href={`/trophies/records/${r.record_key}`} className="flex min-h-14 items-center gap-3 py-2 hover:bg-surface-2">
                  <ManagerName plain id={r.manager_id} size={26} className="w-28 shrink-0 font-bold" />
                  <span className="min-w-0 flex-1">{recordLabel(r.record_key, r.record_label)}</span>
                  <span className="shrink-0 text-sm tabular-nums text-muted">Woche {r.from_week}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
