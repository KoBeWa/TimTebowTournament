"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { MANAGER_COLORS } from "@/lib/constants";
import { fmtNum, fmtSigned } from "@/lib/format";

// Data written by scripts/score_timelines/build.py
interface TimelineFile {
  season: number;
  week: number;
  start: number; // unix seconds, all other times are relative to this
  windows: [number, number][];
  managers: Record<string, { players: string[]; final: number; events: [number, number, number][] }>;
}

interface Point {
  t: number;
  score: number;
  plays: { player: string; pts: number }[];
}

// Both lines wear the managers' own colours. When the two are hard to tell apart, the second line is dashed.
function alike(a: string, b: string) {
  const rgb = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const [ra, ga, ba] = rgb(MANAGER_COLORS[a] ?? "#888888");
  const [rb, gb, bb] = rgb(MANAGER_COLORS[b] ?? "#888888");
  return Math.hypot(ra - rb, ga - gb, ba - bb) < 110;
}
const HEIGHT = 340;
const PAD = { top: 16, right: 72, bottom: 52, left: 34 };
const BAND = 12; // height of the strip that shows who led
const LOG_START = 12;
const WINDOW_GAP = 0.035; // share of the x axis between two game windows

const dayTime = new Intl.DateTimeFormat("de-DE", {
  weekday: "short",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Europe/Berlin",
});

function formatTime(unix: number) {
  return dayTime.format(new Date(unix * 1000)).replace(".,", "").replace(",", "");
}

function buildSeries(data: TimelineFile, manager: string): Point[] {
  const team = data.managers[manager];
  if (!team) return [];
  const points: Point[] = [{ t: data.windows[0][0], score: 0, plays: [] }];
  let score = 0;
  for (const [t, pts, idx] of team.events) {
    score += pts;
    const last = points[points.length - 1];
    const play = { player: team.players[idx] ?? "?", pts };
    if (last.t === t) {
      last.score = score;
      last.plays.push(play);
    } else {
      points.push({ t, score, plays: [play] });
    }
  }
  return points;
}

// Score at time t (last point at or before t)
function scoreAt(series: Point[], t: number): Point {
  let lo = 0;
  let hi = series.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (series[mid].t <= t) lo = mid;
    else hi = mid - 1;
  }
  return series[lo];
}

const TOOLTIP_W = 224;

// Place the tooltip beside the crosshair, flipping sides and staying inside the chart
function tooltipLeft(hoverX: number, width: number) {
  const left = hoverX > width / 2 ? hoverX - TOOLTIP_W - 12 : hoverX + 12;
  return Math.min(Math.max(0, left), width - TOOLTIP_W);
}

export default function ScoreTimeline({
  season,
  week,
  managerA,
  managerB,
}: {
  season: number;
  week: number;
  managerA: string;
  managerB: string;
}) {
  const [data, setData] = useState<TimelineFile | null>(null);
  const [failed, setFailed] = useState(false);
  const [missing, setMissing] = useState(false);
  const [width, setWidth] = useState(800);
  const [hoverT, setHoverT] = useState<number | null>(null);
  const [all, setAll] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const COLOR_A = MANAGER_COLORS[managerA] ?? "var(--color-ink)";
  const COLOR_B = MANAGER_COLORS[managerB] ?? "var(--color-muted)";
  const dash = alike(managerA, managerB) ? "6 4" : undefined;
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    fetch(`/score-timelines/${season}/${week}.json`)
      // A missing file means there is no timeline for this week; anything else is an error worth a retry
      .then((r) => (r.ok ? r.json() : r.status === 404 ? null : Promise.reject()))
      .then((d: TimelineFile | null) => {
        if (cancelled) return;
        if (d) setData(d);
        else setMissing(true);
        setFailed(false);
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [season, week, attempt]);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([entry]) => setWidth(Math.max(280, entry.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, [data]);

  const chart = useMemo(() => {
    if (!data || !data.managers[managerA] || !data.managers[managerB]) return null;
    const seriesA = buildSeries(data, managerA);
    const seriesB = buildSeries(data, managerB);

    // Compressed time axis: game windows side by side, idle time removed
    const total = data.windows.reduce((s, [a, b]) => s + Math.max(b - a, 60), 0);
    const gapTime = (total * WINDOW_GAP) / Math.max(1, 1 - WINDOW_GAP * (data.windows.length - 1));
    const offsets: number[] = [];
    let acc = 0;
    for (const [a, b] of data.windows) {
      offsets.push(acc);
      acc += Math.max(b - a, 60) + gapTime;
    }
    const span = acc - gapTime;
    const innerW = width - PAD.left - PAD.right;
    const innerH = HEIGHT - PAD.top - PAD.bottom;

    const toAxis = (t: number) => {
      let i = data.windows.findIndex(([, b]) => t <= b);
      if (i === -1) i = data.windows.length - 1;
      const [a, b] = data.windows[i];
      return offsets[i] + Math.min(Math.max(t, a), b) - a;
    };
    const x = (t: number) => PAD.left + (toAxis(t) / span) * innerW;
    const fromX = (px: number) => {
      const v = ((px - PAD.left) / innerW) * span;
      for (let i = data.windows.length - 1; i >= 0; i--) {
        if (v >= offsets[i]) return Math.min(data.windows[i][0] + (v - offsets[i]), data.windows[i][1]);
      }
      return data.windows[0][0];
    };

    const maxScore = Math.max(...seriesA.map((p) => p.score), ...seriesB.map((p) => p.score), 10);
    const minScore = Math.min(0, ...seriesA.map((p) => p.score), ...seriesB.map((p) => p.score));
    const step = maxScore > 120 ? 40 : maxScore > 60 ? 20 : 10;
    const yMax = Math.ceil(maxScore / step) * step;
    const yMin = Math.floor(minScore / step) * step;
    const y = (v: number) => PAD.top + innerH - ((v - yMin) / (yMax - yMin)) * innerH;
    const ticks: number[] = [];
    for (let v = yMin; v <= yMax; v += step) ticks.push(v);

    const endT = data.windows[data.windows.length - 1][1];
    const path = (s: Point[]) => {
      let d = `M${x(s[0].t)},${y(0)}`;
      for (const p of s) d += `H${x(p.t)}V${y(p.score)}`;
      return d + `H${x(endT)}`;
    };

    // Lead changes
    let leadChanges = 0;
    let leader = 0;
    const leads: { from: number; leader: number }[] = [];
    const times = [...new Set([...seriesA, ...seriesB].map((p) => p.t))].sort((a, b) => a - b);
    for (const t of times) {
      const diff = scoreAt(seriesA, t).score - scoreAt(seriesB, t).score;
      const now = Math.abs(diff) < 0.005 ? 0 : Math.sign(diff);
      if (now !== 0 && leader !== 0 && now !== leader) leadChanges++;
      if (now !== 0) leader = now;
      if (leads.at(-1)?.leader !== now) leads.push({ from: t, leader: now });
    }

    return { seriesA, seriesB, x, y, fromX, ticks, path, endT, leadChanges, leads, times };
  }, [data, managerA, managerB, width]);

  const empty = (text: string) => <p className="text-muted">{text}</p>;
  if (missing) return empty("Für dieses Spiel ist kein Spielverlauf gespeichert.");
  if (failed) {
    return (
      <div className="cell flex flex-col items-start gap-3 p-5" role="alert">
        <p>Der Spielverlauf konnte nicht geladen werden.</p>
        <button type="button" className="btn" onClick={() => { setFailed(false); setAttempt((n) => n + 1); }}>Erneut versuchen</button>
      </div>
    );
  }
  if (!data) return <div className="cell h-80 bg-paper-3 motion-safe:animate-pulse" aria-busy="true" />;
  if (!chart) return empty("Für dieses Spiel ist kein Spielverlauf gespeichert.");

  const { seriesA, seriesB, x, y, fromX, ticks, path, endT, leadChanges, leads, times } = chart;
  const finalA = seriesA[seriesA.length - 1].score;
  const finalB = seriesB[seriesB.length - 1].score;
  const hover = hoverT !== null ? { a: scoreAt(seriesA, hoverT), b: scoreAt(seriesB, hoverT) } : null;
  const hoverX = hoverT !== null ? x(hoverT) : 0;

  // Keep the end labels (name above points) from overlapping
  let labelA = y(finalA);
  let labelB = y(finalB);
  if (Math.abs(labelA - labelB) < 34) {
    const mid = Math.max(PAD.top + 17, (labelA + labelB) / 2);
    const upper = finalA >= finalB ? -1 : 1;
    labelA = mid + upper * 17;
    labelB = mid - upper * 17;
  }

  // Window start labels, skipping those that would collide with the previous one
  const labelled = new Set<number>();
  let lastLabelX = -Infinity;
  data.windows.forEach(([a], i) => {
    if (x(a) - lastLabelX >= 64 && x(a) < width - 60) {
      labelled.add(i);
      lastLabelX = x(a);
    }
  });

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setHoverT(fromX(e.clientX - rect.left));
  };
  const onKey = (e: React.KeyboardEvent) => {
    const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (e.key === "Escape") setHoverT(null);
    if (!step) return;
    e.preventDefault();
    const at = hoverT === null ? (step > 0 ? -1 : times.length) : times.findLastIndex((t) => t <= hoverT);
    setHoverT(times[Math.min(times.length - 1, Math.max(0, at + step))]);
  };

  const bandY = HEIGHT - PAD.bottom + 8;
  const log = [...seriesA.slice(1).map((p) => ({ ...p, side: "a" as const })), ...seriesB.slice(1).map((p) => ({ ...p, side: "b" as const }))]
    .sort((p, q) => p.t - q.t)
    .flatMap((p) => p.plays.map((pl, i) => ({ ...pl, t: p.t, side: p.side, key: `${p.side}-${p.t}-${i}` })));
  const owner = (side: "a" | "b") => (side === "a" ? managerA : managerB);

  return (
    <div className="space-y-14 sm:space-y-20">
    <section>
      <h2 className="section-title">Wer wann führte</h2>
      <p className="mt-2 max-w-[62ch] text-muted">
        Punkte aller Starter nach echter Spielzeit (deutsche Zeit). Die Führung wechselte {leadChanges === 1 ? "einmal" : `${leadChanges} Mal`}.
        Der Streifen unter der Kurve hat die Farbe dessen, der gerade vorne lag.
      </p>

      <div ref={wrapRef} className="relative mt-5 min-w-0">
        <svg
          width={width}
          height={HEIGHT}
          className="block touch-pan-y select-none"
          onPointerMove={onMove}
          onPointerDown={onMove}
          onPointerLeave={(e) => e.pointerType === "mouse" && setHoverT(null)}
          onKeyDown={onKey}
          tabIndex={0}
          role="img"
          aria-label={`Punkteverlauf ${managerA} ${fmtNum(finalA)} gegen ${managerB} ${fmtNum(finalB)}. Mit den Pfeiltasten durch die Aktionen.`}
        >
          {/* Game windows */}
          {data.windows.map(([a, b], i) => (
            <g key={i}>
              <rect x={x(a)} y={PAD.top} width={Math.max(1, x(b) - x(a))} height={HEIGHT - PAD.top - PAD.bottom} fill="var(--color-paper-2)" />
              {labelled.has(i) && (
                <text x={x(a)} y={HEIGHT - 12} fontSize={12} fill="var(--color-muted)">{formatTime(data.start + a)}</text>
              )}
            </g>
          ))}

          {/* Grid */}
          {ticks.map((v) => (
            <g key={v}>
              <line x1={PAD.left} x2={width - PAD.right} y1={y(v)} y2={y(v)} stroke="var(--color-rule)" />
              <text x={PAD.left - 8} y={y(v) + 4} fontSize={12} textAnchor="end" fill="var(--color-muted)">{v}</text>
            </g>
          ))}

          {/* Who led */}
          <rect x={PAD.left} y={bandY} width={x(endT) - PAD.left} height={BAND} fill="var(--color-paper-3)" />
          {leads.map((l, i) => l.leader !== 0 && (
            <rect key={l.from} x={x(l.from)} y={bandY} height={BAND} fill={l.leader > 0 ? COLOR_A : COLOR_B}
              width={Math.max(0, x(leads[i + 1]?.from ?? endT) - x(l.from))} />
          ))}

          {/* Lines */}
          <path d={path(seriesB)} fill="none" stroke={COLOR_B} strokeWidth={3} strokeLinejoin="round" strokeDasharray={dash} />
          <path d={path(seriesA)} fill="none" stroke={COLOR_A} strokeWidth={3} strokeLinejoin="round" />

          {/* End labels */}
          {[
            { name: managerA, color: COLOR_A, value: finalA, at: labelA },
            { name: managerB, color: COLOR_B, value: finalB, at: labelB },
          ].map((l) => (
            <g key={l.name}>
              <circle cx={x(endT)} cy={y(l.value)} r={5} fill={l.color} />
              <rect x={x(endT) + 9} y={l.at - 14} width={4} height={29} fill={l.color} />
              <text x={x(endT) + 18} y={l.at - 2} fontSize={13} fontWeight={700} fill="var(--color-ink)">{l.name}</text>
              <text x={x(endT) + 18} y={l.at + 13} fontSize={13} fill="var(--color-ink)" style={{ fontVariantNumeric: "tabular-nums" }}>{fmtNum(l.value)}</text>
            </g>
          ))}

          {/* Crosshair */}
          {hover && (
            <g pointerEvents="none">
              <line x1={hoverX} x2={hoverX} y1={PAD.top} y2={bandY + BAND} stroke="var(--color-ink)" />
              <circle cx={hoverX} cy={y(hover.b.score)} r={5} fill={COLOR_B} />
              <circle cx={hoverX} cy={y(hover.a.score)} r={5} fill={COLOR_A} />
            </g>
          )}
        </svg>

        {hover && hoverT !== null && (
          <div className="cell pointer-events-none absolute top-2 z-10 w-56 p-3 text-sm" style={{ left: tooltipLeft(hoverX, width) }}>
            <div className="mb-2 text-muted">{formatTime(data.start + hoverT)}</div>
            {[
              { name: managerA, color: COLOR_A, p: hover.a },
              { name: managerB, color: COLOR_B, p: hover.b },
            ].map(({ name, color, p }) => (
              <div key={name} className="mb-1.5 last:mb-0">
                <div className="flex items-center gap-2">
                  <span className="h-4 w-1" style={{ background: color }} />
                  <span className="font-bold">{name}</span>
                  <span className="measured ml-auto font-bold">{fmtNum(p.score)}</span>
                </div>
                {p.plays.length > 0 && (
                  <div className="ml-3 text-xs text-muted">Zuletzt {p.plays.map((pl) => `${pl.player} ${fmtSigned(pl.pts)}`).join(", ")}</div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </section>

    <section>
      <h2 className="section-title">Alle Aktionen mit Punkten</h2>
      <div className="cell mt-5 overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs">
              <th className="py-2.5 pl-3 pr-2 sm:pl-5">Zeit</th>
              <th className="px-2 py-2.5">Spieler</th>
              <th className="px-2 py-2.5 text-right">Punkte</th>
              <th className="py-2.5 pl-2 pr-3 text-right sm:pr-5">Stand</th>
            </tr>
          </thead>
          <tbody>
            {(all ? log : log.slice(0, LOG_START)).map((row) => (
              <tr key={row.key} className="border-t border-rule">
                <td className="measured whitespace-nowrap py-2.5 pl-3 pr-2 text-muted sm:pl-5">{formatTime(data.start + row.t)}</td>
                <td className="px-2 py-2.5">
                  <span className="mr-2 inline-block h-4 w-1 align-middle" style={{ background: row.side === "a" ? COLOR_A : COLOR_B }} />
                  <span className="sr-only">{owner(row.side)}: </span>
                  {row.player}
                </td>
                <td className={`measured px-2 py-2.5 text-right font-semibold ${row.pts < 0 ? "text-bad" : ""}`}>{fmtSigned(row.pts, 2)}</td>
                <td className="measured whitespace-nowrap py-2.5 pl-2 pr-3 text-right text-muted sm:pr-5">
                  {fmtNum(scoreAt(seriesA, row.t).score)} zu {fmtNum(scoreAt(seriesB, row.t).score)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {log.length > LOG_START && (
        <button type="button" className="btn mt-4" aria-expanded={all} onClick={() => setAll((v) => !v)}>
          {all ? "Weniger zeigen" : `Alle ${log.length} Aktionen zeigen`}
        </button>
      )}
    </section>
    </div>
  );
}
