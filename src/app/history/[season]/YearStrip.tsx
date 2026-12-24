import Link from "next/link";
import { MANAGER_COLORS, SEASONS } from "@/lib/constants";
import type { FinalGame } from "@/lib/season";

// Every season one tap away; the bar under a year is the champion's colour
export default function YearStrip({ year, finals }: { year: number; finals: FinalGame[] }) {
  return (
    <nav aria-label="Saison wählen">
      <ul className="grid grid-cols-6 gap-1 sm:grid-cols-12">
        {SEASONS.map((s) => {
          const champ = finals.find((f) => f.year === s)?.winner;
          const on = s === year;
          return (
            <li key={s}>
              <Link href={`/history/${s}`} aria-current={on ? "page" : undefined}
                aria-label={`Saison ${s}, ${champ ? `Champion ${champ}` : "noch offen"}`}
                className={`flex min-h-12 flex-col items-center justify-center gap-1.5 rounded-[var(--radius-card)] border ${
                  on ? "border-ink bg-ink text-paper" : "border-rule bg-paper-2 hover:border-ink"}`}>
                <span className="score text-base">{s}</span>
                <span aria-hidden className={`h-1 w-7 ${champ ? "" : "border border-dashed border-muted"}`} style={champ ? { background: MANAGER_COLORS[champ] } : undefined} />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
