import Link from "next/link";
import Field from "@/components/field/Field";
import Helmet from "@/components/manager/Helmet";
import Stars from "@/components/manager/Stars";
import { fmtNum } from "@/lib/format";
import type { FinalGame, Fixture } from "@/lib/season";

/** Where the ball lies, the way a commentator says it */
export function ballOn(a: string, b: string, pos: number) {
  const yard = Math.round(pos);
  if (yard === 50) return "Der Ball liegt genau auf der Mittellinie";
  return yard > 50 ? `Der Ball liegt an der ${100 - yard} von ${b}` : `Der Ball liegt an der ${yard} von ${a}`;
}

function Team({ id, titles, sub, right }: { id: string; titles: number; sub: string; right?: boolean }) {
  return (
    <div className={`flex min-w-0 items-center gap-3 sm:gap-5 ${right ? "flex-row-reverse text-right" : ""}`}>
      <Helmet id={id} size={84} flip={right} className="h-auto w-12 [--helmet-mask:#fff] sm:w-[5.25rem]" />
      <div className="min-w-0">
        <div className={`flex h-4 ${right ? "justify-end" : ""}`}><Stars n={titles} size={14} /></div>
        <Link href={`/manager/${id}`} className="display-title block text-2xl underline-offset-8 hover:underline sm:text-5xl lg:text-6xl">{id}</Link>
        <p className="mt-1.5 text-sm text-muted sm:text-base">{sub}</p>
      </div>
    </div>
  );
}

// The game everybody is waiting for: the final, or the closest game of the next week
export function NextGameHero({ fixture, heading, titles, record, link }: {
  fixture: Fixture; heading: string; titles: Record<string, number>; record: string; link: string;
}) {
  const { a, b, projA, projB, probA } = fixture;
  const pos = probA * 100, fav = pos >= 50 ? a : b, chance = Math.round(Math.max(pos, 100 - pos));
  return (
    <section className="turf -mx-4 -mt-7 overflow-hidden sm:mx-0 sm:mt-0">
      <div className="px-4 pb-6 pt-6 sm:px-8 sm:pb-8 sm:pt-8">
        <h1 className="display-title text-3xl sm:text-4xl">{heading}</h1>
        <div className="mt-6 grid grid-cols-2 items-center gap-3 sm:mt-8">
          <Team id={a} titles={titles[a] ?? 0} sub={`${fmtNum(projA)} erwartete Punkte`} />
          <Team id={b} titles={titles[b] ?? 0} sub={`${fmtNum(projB)} erwartete Punkte`} right />
        </div>
      </div>
      <Field a={a} b={b} pos={pos} className="aspect-[1200/533] sm:aspect-[1200/400]"
        label={`Siegchance: ${a} ${Math.round(pos)} Prozent, ${b} ${100 - Math.round(pos)} Prozent`} />
      <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4 px-4 py-5 sm:px-8">
        <p className="max-w-[62ch] text-base">
          {ballOn(a, b, pos)}: {chance} % Siegchance für {fav}. <span className="text-muted">{record}</span>
        </p>
        <Link href={link} className="btn-primary">Alle Duelle der beiden</Link>
      </div>
    </section>
  );
}

// Between the seasons: the reigning champion, the ball in the end zone
export function ChampionHero({ final, titles }: { final: FinalGame; titles: number }) {
  return (
    <section className="turf -mx-4 -mt-7 overflow-hidden sm:mx-0 sm:mt-0">
      <div className="flex flex-wrap items-center gap-x-8 gap-y-5 px-4 py-7 sm:px-8 sm:py-9">
        <Helmet id={final.winner} size={120} className="h-auto w-20 [--helmet-mask:#fff] sm:w-[7.5rem]" />
        <div>
          <Stars n={titles} size={18} />
          <h1 className="display-title mt-2 text-4xl sm:text-6xl">{final.winner} ist Champion {final.year}</h1>
          <p className="mt-3 text-lg text-muted">{fmtNum(final.winScore)} zu {fmtNum(final.loseScore)} im Finale gegen {final.loser}</p>
        </div>
      </div>
      <Field a={final.winner} b={final.loser} pos={100} className="aspect-[1200/533] sm:aspect-[1200/360]" label={`${final.winner} hat das Finale gegen ${final.loser} gewonnen`} />
      <div className="px-4 py-5 sm:px-8"><Link href={`/history/${final.year}`} className="btn-primary">Zur Saison {final.year}</Link></div>
    </section>
  );
}
