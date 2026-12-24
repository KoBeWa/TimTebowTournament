import Link from "next/link";
import Field from "@/components/field/Field";
import Helmet from "@/components/manager/Helmet";
import ManagerName from "@/components/ui/ManagerName";
import { marginSpot, weekName } from "@/lib/gamecenter";
import type { MatchupData, WeekGame } from "@/lib/matchup";
import { fmtNum } from "@/lib/format";
import { ballOn } from "@/app/home/Hero";
import MatchupTabs from "./MatchupTabs";
import Lineups from "./Lineups";
import Compare from "./Compare";
import ScoreTimeline from "./ScoreTimeline";

function Team({ id, score, won, lost, right }: { id: string; score: number; won: boolean; lost: boolean; right?: boolean }) {
  return (
    <div className={`flex min-w-0 flex-col sm:items-center sm:gap-6 ${right ? "items-end text-right sm:flex-row-reverse" : "items-start sm:flex-row"}`}>
      <Helmet id={id} size={112} flip={right} className="h-auto w-14 [--helmet-mask:#fff] sm:w-20 lg:w-28" />
      <div className={`flex min-w-0 flex-col ${right ? "items-end" : "items-start"}`}>
        <Link href={`/manager/${id}`} className="display-title mt-2 flex min-h-11 items-center text-2xl underline-offset-8 hover:underline sm:mt-0 sm:text-3xl">{id}</Link>
        <span className={`score text-[3.25rem] sm:text-6xl lg:text-[6.5rem] ${lost ? "text-muted" : ""}`}>{fmtNum(score)}</span>
        <span className="mt-1 h-5 text-sm font-bold">{won ? "Sieger" : ""}</span>
      </div>
    </div>
  );
}

function OtherGame({ g, href, current }: { g: WeekGame; href: string; current: boolean }) {
  const row = (id: string, s: number, lead: boolean) => (
    <span className="flex items-center justify-between gap-2">
      <ManagerName id={id} plain className={lead ? "font-bold" : "text-muted"} />
      <span className={`score text-xl ${lead ? "" : "text-muted"}`}>{fmtNum(s)}</span>
    </span>
  );
  return (
    <li className="min-w-0">
      <Link href={href} aria-current={current ? "page" : undefined}
        className={`block h-full border-t-4 px-1 pb-2 pt-2 hover:bg-surface-2 ${current ? "border-accent bg-surface-2" : "border-rule"}`}>
        <span className="mb-1 block truncate text-sm text-muted">{g.title ?? (current ? "Dieses Spiel" : "Zum Spiel")}</span>
        {row(g.manager_a, g.score_a, g.score_a >= g.score_b)}
        {row(g.manager_b, g.score_b, g.score_b >= g.score_a)}
      </Link>
    </li>
  );
}

export default function MatchupView({ season, week, data }: { season: number; week: number; data: MatchupData }) {
  const { matchup, lineupA, lineupB, statsA, statsB, h2h, weekGames, regWeeks } = data;
  const { manager_a: a, manager_b: b, score_a, score_b } = matchup;
  const diff = score_a - score_b;
  const winner = diff > 0 ? a : diff < 0 ? b : null;
  const pos = marginSpot(score_a, score_b);
  const margin = fmtNum(Math.abs(diff), Math.abs(diff) < 0.1 ? 2 : 1);
  const spot = pos >= 100 ? `Der Ball liegt in der Endzone von ${b}` : pos <= 0 ? `Der Ball liegt in der Endzone von ${a}` : ballOn(a, b, pos);
  const same = weekGames.find((g) => [g.manager_a, g.manager_b].includes(a));
  const title = same?.title ? `${same.title} ${season}` : `${weekName(week, regWeeks)}, ${season}`;

  return (
    <div className="space-y-10 sm:space-y-12">
      <div>
        <section className="turf -mx-4 -mt-7 overflow-hidden sm:mx-0 sm:mt-0">
          <div className="px-4 pb-4 pt-3 sm:px-8 sm:pt-5">
            <Link href={`/gamecenter/${season}?w=${week}`} className="more">Zurück zum Gamecenter</Link>
            <h1 className="display-title mt-2 text-3xl sm:text-4xl">{title}</h1>
            {same?.title && <p className="mt-1 text-muted">Woche {week}</p>}
            <div className="mt-6 grid grid-cols-2 gap-4">
              <Team id={a} score={score_a} won={winner === a} lost={winner === b} />
              <Team id={b} score={score_b} won={winner === b} lost={winner === a} right />
            </div>
          </div>
          <Field a={a} b={b} pos={pos} className="aspect-[1200/533] sm:aspect-[1200/300]"
            label={winner ? `${winner} gewinnt um ${margin} Punkte` : "Unentschieden"} />
          <p className="max-w-[70ch] px-4 py-5 sm:px-8">
            {winner ? `${winner} gewinnt um ${margin} Punkte. ` : "Unentschieden. "}
            {spot}<span className="text-muted">, denn jeder Punkt Vorsprung ist ein Yard ab der Mittellinie.</span>
          </p>
        </section>

        <nav aria-label={`Alle Spiele in Woche ${week}`} className="mt-6">
          <ul className="grid grid-cols-2 gap-x-4 gap-y-4 lg:grid-cols-4">
            {weekGames.map((g) => (
              <OtherGame key={g.manager_a} g={g} current={g === same}
                href={`/gamecenter/${season}/${week}?a=${g.manager_a}&b=${g.manager_b}`} />
            ))}
          </ul>
        </nav>
      </div>

      <MatchupTabs
        lineups={<Lineups a={a} b={b} lineupA={lineupA} lineupB={lineupB} />}
        verlauf={<ScoreTimeline season={season} week={week} managerA={a} managerB={b} />}
        vergleich={<Compare season={season} a={a} b={b} statsA={statsA} statsB={statsB} h2h={h2h} />}
      />
    </div>
  );
}
