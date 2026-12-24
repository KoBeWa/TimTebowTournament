import Link from "next/link";
import { MANAGER_COLORS, MANAGER_INK } from "@/lib/constants";
import { fmtNum } from "@/lib/format";
import Helmet from "@/components/manager/Helmet";
import type { Bracket, Match } from "./bracket";

/*
 * A drawn bracket: two semi-finals, lines into the last game, the outcome at the end.
 * Winners carry on in the title bracket; in the bracket for places 5 to 8 it is the losers, down to the Sacko.
 */
export function MatchBox({ m, year, sacko = false, big = false }: { m: Match; year: number; sacko?: boolean; big?: boolean }) {
  const rows = m.sides.map((s, i) => {
    const moves = s.id !== null && (sacko ? m.loser === s.id : m.winner === s.id);
    const style = moves && !sacko ? { background: MANAGER_COLORS[s.id!], color: MANAGER_INK[s.id!] } : undefined;
    return (
      <span key={i} style={style}
        className={`flex items-center gap-1.5 px-2 sm:gap-2 sm:px-3 ${big ? "min-h-14" : "min-h-11"} ${i ? "border-t border-rule" : ""} ${moves && sacko ? "bg-bad-soft" : ""}`}>
        {s.id ? (
          <>
            <span className={`w-2 shrink-0 text-2xs tabular-nums ${big ? "max-sm:sr-only" : ""}`} title="Setzplatz"><span className="sr-only">Setzplatz </span>{s.seed}</span>
            <Helmet id={s.id} size={20} mono={!!style} className={big ? "sm:h-auto sm:w-[26px]" : ""} />
            <span className={`min-w-0 flex-1 truncate ${m.played && !moves && (m.winner ?? m.loser) ? "text-muted" : "font-bold"}`}>{s.id}</span>
            {s.score !== null && <span className={`score shrink-0 ${big ? "text-base sm:text-2xl" : "text-base sm:text-xl"}`}>{fmtNum(s.score)}</span>}
          </>
        ) : <span className="text-sm text-muted">{s.label}</span>}
      </span>
    );
  });
  const box = "flex flex-col overflow-hidden rounded-[var(--radius-card)] border border-rule-2 text-sm sm:text-base";
  return m.played ? (
    <Link href={`/gamecenter/${year}/${m.week}?a=${m.sides[0].id}&b=${m.sides[1].id}`} className={`${box} hover:border-ink`}>
      {rows}<span className="sr-only">Aufstellungen ansehen</span>
    </Link>
  ) : <div className={`${box} border-dashed`}>{rows}</div>;
}

function Lines({ b, sacko, champion }: { b: Bracket; sacko: boolean; champion: string | null }) {
  return (
    <div className="relative">
    <svg viewBox="0 0 10 100" preserveAspectRatio="none" aria-hidden className="absolute inset-0 h-full w-full">
      {b.semis.map((m, i) => {
        const id = sacko ? m.loser : m.winner;
        return <path key={i} d={`M0 ${i ? 75 : 25}H5V50H10`} fill="none" vectorEffect="non-scaling-stroke"
          stroke={id ? MANAGER_COLORS[id] : "var(--color-rule-2)"} strokeWidth={id && id === champion ? 6 : 3}
          strokeDasharray={id ? undefined : "4 4"} />;
      })}
    </svg>
    </div>
  );
}

const Label = ({ children }: { children: React.ReactNode }) => (
  <h3 className="absolute bottom-full left-0 pb-1 text-xs font-bold sm:text-sm">{children}</h3>
);

export default function BracketView({ b, year, sacko = false, outcome, path }: {
  b: Bracket; year: number; sacko?: boolean;
  /** the block at the end of the bracket: champion or Sacko */
  outcome: React.ReactNode;
  /** manager whose way is drawn thicker */
  path: string | null;
}) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_1.25rem_minmax(0,1fr)] sm:grid-cols-[minmax(0,1fr)_3rem_minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_3.5rem_minmax(0,1.1fr)_2rem_minmax(0,0.85fr)]">
      <div className="grid auto-rows-fr">
        {b.semis.map((m, i) => (
          <div key={i} className="flex flex-col justify-center pb-3 pt-6">
            <div className="relative"><Label>{m.title}</Label><MatchBox m={m} year={year} sacko={sacko} /></div>
          </div>
        ))}
      </div>
      <Lines b={b} sacko={sacko} champion={path} />
      <div className="flex flex-col justify-center">
        <div className="relative"><Label>{b.last.title}</Label><MatchBox m={b.last} year={year} sacko={sacko} big /></div>
      </div>
      <div aria-hidden className="hidden items-center lg:flex">
        <span className="h-[3px] w-full" style={{ background: path ? MANAGER_COLORS[path] : "var(--color-rule-2)" }} />
      </div>
      <div className="col-span-3 mt-3 flex flex-col justify-center lg:col-span-1 lg:mt-0">{outcome}</div>
    </div>
  );
}
