import Link from "next/link";
import { MANAGER_COLORS, MANAGER_INK } from "@/lib/constants";

export type CareerSeason = {
  year: number;
  place: number;
  /** false while the playoffs are still to be played: the place is the one of the regular season */
  final: boolean;
};

const SHIRT = "M10 3 2 9l4 8 4-2v22h20V15l4 2 4-8-8-6h-6c-1 3-7 3-8 0Z";

// The career as a row of shirts: one per season, the higher it hangs the better the final place
export default function Career({ id, seasons }: { id: string; seasons: CareerSeason[] }) {
  const rows = [...seasons].sort((a, b) => a.year - b.year);
  const worst = Math.max(8, ...rows.map((s) => s.place));
  const y = (place: number) => 17 + ((place - 1) / (worst - 1)) * 75; // percent of the plot
  const x = (i: number) => ((i + 0.5) / rows.length) * 100;
  const color = MANAGER_COLORS[id], ink = MANAGER_INK[id];

  return (
    <div>
      <div className="relative h-64 sm:h-80">
        {/* the places, faint lines; the orange one separates the playoff places */}
        <div aria-hidden className="absolute inset-0">
          {Array.from({ length: worst }, (_, i) => <span key={i} className="absolute inset-x-0 border-t border-rule" style={{ top: `${y(i + 1)}%` }} />)}
          <span className="absolute inset-x-0 border-t-2 border-accent" style={{ top: `${y(4.5)}%` }} />
        </div>
        <svg aria-hidden viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          <polyline points={rows.map((s, i) => `${x(i)},${y(s.place)}`).join(" ")} fill="none" stroke={color} strokeWidth="3" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        </svg>
        <ol className="absolute inset-0 flex">
          {rows.map((s) => {
            const champ = s.final && s.place === 1;
            return (
              <li key={s.year} className="relative min-w-0 flex-1">
                <Link href={`/history/${s.year}`} className="group absolute inset-0 hover:bg-surface-2/50"
                  aria-label={`${s.year}: Platz ${s.place}${champ ? ", Champion" : ""}${s.final ? "" : " nach der Regular Season"}`}>
                  <span className="absolute left-1/2 w-[min(100%,3.5rem)] -translate-x-1/2 -translate-y-1/2" style={{ top: `${y(s.place)}%` }}>
                    {champ && (
                      <svg viewBox="0 0 20 20" className="absolute -top-[55%] left-1/2 w-[55%] -translate-x-1/2 text-gold" aria-hidden>
                        <path fill="currentColor" d="m10 1.2 2.6 5.7 6.2.7-4.6 4.2 1.3 6.1L10 14.8l-5.5 3.1 1.3-6.1L1.2 7.6l6.2-.7z" />
                      </svg>
                    )}
                    <svg viewBox="0 0 40 40" className="w-full" aria-hidden>
                      <path d={SHIRT} fill={champ ? color : "var(--color-paper-2)"} stroke={champ ? "var(--color-gold)" : color}
                        strokeWidth={champ ? 2.5 : 2} strokeDasharray={s.final ? undefined : "4 3"} strokeLinejoin="round" />
                      <text x="20" y="31" textAnchor="middle" className="score" fontSize="19" fill={champ ? ink : "var(--color-ink)"}>{s.place}</text>
                    </svg>
                  </span>
                </Link>
              </li>
            );
          })}
        </ol>
      </div>
      <div aria-hidden className="flex border-t-2 border-ink pt-1.5 text-xs tabular-nums text-muted">
        {rows.map((s) => (
          <span key={s.year} className="min-w-0 flex-1 text-center">
            <span className="sm:hidden">{String(s.year).slice(2)}</span><span className="max-sm:hidden">{s.year}</span>
          </span>
        ))}
      </div>
    </div>
  );
}
