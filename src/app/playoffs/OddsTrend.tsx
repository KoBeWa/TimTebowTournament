"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Helmet from "@/components/manager/Helmet";
import { MANAGERS, MANAGER_COLORS } from "@/lib/constants";
import { fmtPct, type TrendRow } from "@/lib/playoffs";

const PAD = { l: 34, r: 8, t: 10, b: 26 };
const TICKS = [0, 0.25, 0.5, 0.75, 1];

/*
 * Playoff odds per manager over the weeks of the season. Choosing a week (pointer, tap or arrow keys) reads the
 * values off in the list, which also picks out one line. Also used on the season pages (history).
 */
export default function OddsTrend({ trend, season, note = "Die Wochen vor der aktuellen sind nur aus den Saisondurchschnitten gerechnet, ohne Projektionen." }: {
  trend: TrendRow[]; season: number; note?: string;
}) {
  const [focus, setFocus] = useState<string | null>(null);
  const [sel, setSel] = useState<number | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(800);
  useEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(260, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const H = Math.round(Math.min(380, Math.max(240, W * 0.5)));

  const weeks = useMemo(() => [...new Set(trend.map((t) => t.week))].sort((a, b) => a - b), [trend]);
  const values = useMemo(() => {
    const out: Record<string, (number | null)[]> = {};
    for (const m of MANAGERS) out[m] = weeks.map(() => null);
    for (const t of trend) {
      const i = weeks.indexOf(t.week);
      if (out[t.manager_id] && i >= 0) out[t.manager_id][i] = t.playoff_pct;
    }
    return out;
  }, [trend, weeks]);
  const n = weeks.length;
  if (n === 0) return null;
  const at = Math.min(sel ?? n - 1, n - 1);

  const x = (i: number) => (n <= 1 ? (PAD.l + W - PAD.r) / 2 : PAD.l + (i / (n - 1)) * (W - PAD.l - PAD.r));
  const y = (v: number) => H - PAD.b - v * (H - PAD.t - PAD.b);
  const pathFor = (m: string) => {
    let d = "", pen = false;
    values[m].forEach((v, i) => {
      if (v == null) { pen = false; return; }
      d += `${pen ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`;
      pen = true;
    });
    return d;
  };
  const pick = (e: React.PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - box.left) / box.width) * W;
    const i = n <= 1 ? 0 : Math.round(((px - PAD.l) / (W - PAD.l - PAD.r)) * (n - 1));
    setSel(Math.max(0, Math.min(n - 1, i)));
  };
  const rows = MANAGERS.map((m) => ({ m: m as string, v: values[m][at] })).sort((a, b) => (b.v ?? -1) - (a.v ?? -1));
  const everyLabel = Math.max(1, Math.ceil((n * 26) / (W - PAD.l - PAD.r)));

  return (
    <div>
      <div className="cell grid gap-4 p-3 sm:p-5 lg:grid-cols-[1fr_13rem] lg:gap-6">
        <div ref={boxRef} className="min-w-0">
          <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} tabIndex={0} role="img"
            aria-label={`Playoff-Chancen aller Manager nach Woche, Saison ${season}. Gewählt ist Woche ${weeks[at]}, Pfeiltasten wechseln die Woche.`}
            className="block h-auto w-full cursor-crosshair touch-pan-y select-none"
            onPointerDown={pick} onPointerMove={(e) => { if (e.pointerType === "mouse" || e.buttons) pick(e); }}
            onKeyDown={(e) => {
              const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
              if (!step) return;
              e.preventDefault();
              setSel(Math.max(0, Math.min(n - 1, at + step)));
            }}>
            {TICKS.map((t) => (
              <g key={t}>
                <line x1={PAD.l} x2={W - PAD.r} y1={y(t)} y2={y(t)} stroke="var(--color-rule)" strokeWidth={t === 0.5 ? 2 : 1} />
                <text x={PAD.l - 6} y={y(t)} textAnchor="end" dominantBaseline="middle" fontSize={12} fill="var(--color-muted)">{t * 100}</text>
              </g>
            ))}
            {weeks.map((w, i) => (
              <text key={w} x={x(i)} y={H - 6} fontSize={12} textAnchor={i === n - 1 ? "end" : i === 0 ? "start" : "middle"}
                fill={i === at ? "var(--color-ink)" : "var(--color-muted)"} fontWeight={i === at ? 700 : 400}>
                {(n - 1 - i) % everyLabel === 0 ? w : ""}
              </text>
            ))}
            <line x1={x(at)} x2={x(at)} y1={PAD.t} y2={H - PAD.b} stroke="var(--color-accent)" strokeWidth={2} />
            {[...MANAGERS].sort((a) => (a === focus ? 1 : -1)).map((m) => (
              <g key={m} opacity={focus && focus !== m ? 0.15 : 1}>
                <path d={pathFor(m)} fill="none" stroke={MANAGER_COLORS[m]} strokeWidth={focus === m ? 5 : 3} strokeLinejoin="round" strokeLinecap="round" />
                {values[m][at] != null && <circle cx={x(at)} cy={y(values[m][at]!)} r={focus === m ? 6 : 4.5} fill={MANAGER_COLORS[m]} stroke="var(--color-paper-2)" strokeWidth={2} />}
              </g>
            ))}
          </svg>
        </div>
        <div>
          <p className="mb-1 text-sm font-bold">Nach Woche {weeks[at]}</p>
          <ul className="grid grid-cols-2 gap-x-4 lg:grid-cols-1">
            {rows.map((r) => (
              <li key={r.m} className="border-t border-rule">
                <button type="button" aria-pressed={focus === r.m} onClick={() => setFocus(focus === r.m ? null : r.m)}
                  className={`flex min-h-11 w-full items-center gap-2 text-left text-sm ${focus === r.m ? "font-bold shadow-[inset_0_-3px_0_var(--color-accent)]" : ""}`}>
                  <Helmet id={r.m} size={20} />
                  <span className="min-w-0 flex-1 truncate">{r.m}</span>
                  <span className="shrink-0 tabular-nums">{r.v == null ? "–" : fmtPct(r.v)}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <p className="mt-3 max-w-[70ch] text-sm text-muted">Die Achse links zeigt Prozent. Ein Tipp auf einen Namen hebt seine Linie hervor. {note}</p>
    </div>
  );
}
