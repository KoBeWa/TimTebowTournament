import Link from "next/link";
import Helmet from "@/components/manager/Helmet";
import { MANAGER_COLORS } from "@/lib/constants";
import { fmtNum } from "@/lib/format";
import { fmtPct } from "@/lib/playoffs";

export type Lane = {
  id: string;
  /** playoff chance, 0 to 1 */
  pct: number;
  /** what stands under the name, e.g. the record */
  sub?: string;
  /** change against the step before, 0 to 1; null leaves it out */
  delta?: number | null;
  /** where the helmet stood before, 0 to 1: a chalk mark on the lane */
  ghost?: number | null;
};

// Yards gained or lost, in whole percentage points
export function Yards({ delta, className = "" }: { delta: number | null | undefined; className?: string }) {
  if (delta == null) return null;
  const d = Math.round(delta * 1000) / 10;
  if (Math.abs(d) < 0.05) return <span className={`text-muted ${className}`}>±0</span>;
  return <span className={`${d > 0 ? "text-ok" : "text-bad"} ${className}`}>{d > 0 ? "+" : "−"}{fmtNum(Math.abs(d), Math.abs(d) < 10 ? 1 : 0)}</span>;
}

const MARKS = [10, 20, 30, 40, 50, 60, 70, 80, 90];

function YardNumbers() {
  return (
    <div aria-hidden className="relative mr-[var(--ez)] ml-[var(--label)] h-6">
      {MARKS.map((n) => (
        <span key={n} className={`score absolute top-1 -translate-x-1/2 text-xs text-muted sm:text-sm ${n % 20 ? "max-sm:hidden" : ""}`} style={{ left: `${n}%` }}>{n}</span>
      ))}
    </div>
  );
}

/*
 * The race to the end zone: one lane per manager, the helmet stands at the yard line of the playoff chance.
 * A chance of 100 % carries it into the end zone. Sits on a `.turf` parent.
 */
export default function RaceField({ lanes, label }: { lanes: Lane[]; label: string }) {
  return (
    <div role="group" aria-label={label}
      className="[--ez:4rem] [--helmet-mask:#fff] [--label:6.25rem] sm:[--ez:9rem] sm:[--label:14rem]">
      <YardNumbers />
      <div className="relative">
        {/* the end zone, painted once across all lanes */}
        <div aria-hidden className="absolute inset-y-0 right-0 flex w-[var(--ez)] items-center justify-end border-l-4 border-chalk bg-turf-deep">
          <span className="display-title rotate-180 text-base tracking-[0.08em] [writing-mode:vertical-rl] sm:mr-3 sm:text-4xl">PLAYOFFS</span>
        </div>
        <ol className="relative border-t border-rule">
          {lanes.map((l, i) => {
            const clinched = l.pct >= 1;
            const p = Math.min(1, Math.max(0, l.pct)) * 100;
            return (
              <li key={l.id} className="flex h-16 items-stretch border-b border-rule">
                <div className="flex w-[var(--label)] shrink-0 items-center gap-3 pl-3 sm:pl-5">
                  <div className="min-w-0 sm:flex-1">
                    <Link href={`/manager/${l.id}`} className="relative block truncate text-sm font-bold leading-tight underline-offset-4 hover:underline sm:text-lg pointer-coarse:-my-[13px] pointer-coarse:py-[13px]">{l.id}</Link>
                    {l.sub && <span className="block text-xs tabular-nums text-muted max-sm:hidden">{l.sub}</span>}
                    <span className="score mt-0.5 block whitespace-nowrap text-lg sm:hidden">{fmtPct(l.pct)}</span>
                  </div>
                  <div className="shrink-0 pr-3 text-right max-sm:hidden">
                    <span className="score block whitespace-nowrap text-2xl">{fmtPct(l.pct)}</span>
                    <Yards delta={l.delta} className="block text-xs tabular-nums" />
                  </div>
                </div>
                <div className={`relative min-w-0 flex-1 ${i % 2 ? "" : "bg-turf-2"}`}>
                  <span aria-hidden className="absolute inset-y-2 left-0 opacity-45 transition-[width] duration-700 ease-[var(--ease-drive)]"
                    style={{ width: `${p}%`, background: MANAGER_COLORS[l.id] }} />
                  <span aria-hidden className="yardlines absolute inset-0 [--yard-line:rgb(255_255_255/0.3)]" />
                  {l.ghost != null && Math.abs(l.ghost - l.pct) >= 0.001 && (
                    <span aria-hidden className="absolute inset-y-2 w-0.5 -translate-x-1/2 bg-chalk transition-[left] duration-700 ease-[var(--ease-drive)]"
                      style={{ left: `${l.ghost * 100}%` }} />
                  )}
                  <span className="absolute top-1/2 z-10 w-8 transition-[left,transform] duration-700 ease-[var(--ease-drive)] sm:w-[2.875rem]"
                    style={{ left: clinched ? "calc(100% + 0.5rem)" : `${p}%`, transform: `translate(${clinched ? 0 : -p}%, -50%)` }}>
                    <Helmet id={l.id} size={46} className="h-auto w-full" />
                  </span>
                </div>
                <div aria-hidden className="w-[var(--ez)] shrink-0" />
              </li>
            );
          })}
        </ol>
      </div>
    </div>
  );
}
