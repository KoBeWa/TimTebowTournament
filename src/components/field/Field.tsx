import { MANAGER_COLORS, MANAGER_INK } from "@/lib/constants";
import "./field.css";

/*
 * The painted field, the site's one signature graphic. 100 yards are 100 %.
 * `a` defends the left end zone and drives to the right: `pos` is how far they have got (0 to 100),
 * so a ball in the right half means `a` is ahead. The ball drives there once, on load.
 */
const X = (yard: number) => 100 + yard * 10; // 10 units a yard, the left end zone is 0..100

function EndZone({ id, side }: { id: string; side: "left" | "right" }) {
  const x = side === "left" ? 50 : 1150;
  const name = id.toUpperCase();
  // The width axis does most of the stretching, textLength the rest
  const stretch = name.length <= 4 ? 150 : name.length === 5 ? 125 : 85;
  return (
    <g>
      <rect x={side === "left" ? 0 : 1100} y="0" width="100" height="533" fill={MANAGER_COLORS[id]} />
      <text x={x} y="266.5" transform={`rotate(${side === "left" ? -90 : 90} ${x} 266.5)`} textAnchor="middle" dominantBaseline="central"
        textLength="300" lengthAdjust="spacingAndGlyphs" fill={MANAGER_INK[id]}
        style={{ fontFamily: "var(--font-display)", fontWeight: 900, fontStretch: `${stretch}%`, fontSize: 74 }}>{name}</text>
    </g>
  );
}

export function Ball({ size = 1 }: { size?: number }) {
  return (
    <g transform={`scale(${size})`}>
      <path d="M-30 0C-20-17 20-17 30 0 20 17-20 17-30 0Z" fill="#7a3a1a" stroke="#fff" strokeWidth="2.5" />
      <path d="M-11 0h22M-7-5v10M0-5v10M7-5v10" stroke="#fff" strokeWidth="2.5" strokeLinecap="round" fill="none" />
    </g>
  );
}

export default function Field({ a, b, pos, label, className = "", animate = true }: {
  a: string; b: string;
  /** a's position in yards (percent), 0 to 100; null leaves the ball out */
  pos: number | null;
  /** what the picture says, for screen readers */
  label: string;
  className?: string;
  animate?: boolean;
}) {
  const yards = [10, 20, 30, 40, 50, 60, 70, 80, 90];
  const x = pos === null ? null : X(Math.min(100, Math.max(0, pos)));
  return (
    <div className={`field relative overflow-hidden ${className}`}>
      <svg viewBox="0 0 1200 533" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" role="img" aria-label={label}>
        <rect width="1200" height="533" fill="var(--color-turf)" />
        {[0, 2, 4, 6, 8].map((i) => <rect key={i} x={X(i * 10)} y="0" width="100" height="533" fill="var(--color-turf-2)" />)}
        {/* ground already won by a */}
        {x !== null && <rect className={animate ? "field-ground" : undefined} x="100" y="0" width={x - 100} height="533" fill={MANAGER_COLORS[a]} opacity="0.34" />}
        <EndZone id={a} side="left" />
        <EndZone id={b} side="right" />
        <g stroke="#fff" strokeOpacity="0.55" strokeWidth="2.5">
          {yards.map((y) => <path key={y} d={`M${X(y)} 0V533`} />)}
          {[5, 15, 25, 35, 45, 55, 65, 75, 85, 95].map((y) => <path key={y} strokeOpacity="0.28" d={`M${X(y)} 0V533`} />)}
        </g>
        {/* hash marks, one a yard */}
        <g stroke="#fff" strokeOpacity="0.6" strokeWidth="12" strokeDasharray="2 8" fill="none">
          <path d="M109 226H1100M109 307H1100" />
        </g>
        <path d="M100 0V533M1100 0V533" stroke="#fff" strokeWidth="7" />
        <g fill="#fff" fillOpacity="0.8" textAnchor="middle" dominantBaseline="central" aria-hidden
          style={{ fontFamily: "var(--font-display)", fontWeight: 800, fontStretch: "90%", fontSize: 46, letterSpacing: "0.12em" }}>
          {yards.map((y) => {
            const n = y <= 50 ? y : 100 - y;
            return <text key={y} x={X(y) + 3} y="398">{n}</text>;
          })}
        </g>
        {x !== null && (
          <g className={animate ? "field-ball" : undefined} style={{ transform: `translateX(${x}px)`, "--from": `${X(50)}px` } as React.CSSProperties}>
            <path d="M0 0V533" stroke="var(--color-accent)" strokeWidth="9" />
            <g transform="translate(0 266.5)"><Ball size={1.5} /></g>
          </g>
        )}
      </svg>
    </div>
  );
}

// The same field as a thin strip, for lists and cards
export function FieldStrip({ a, b, pos, label, className = "h-7" }: { a: string; b: string; pos: number; label: string; className?: string }) {
  const p = Math.min(100, Math.max(0, pos));
  return (
    <div role="img" aria-label={label} className={`relative flex overflow-hidden ${className}`}>
      <span className="w-[5%] shrink-0" style={{ background: MANAGER_COLORS[a] }} />
      <span className="turf relative min-w-0 flex-1 border-x-2 border-white">
        <span className="absolute inset-0 turf-mown" />
        <span className="absolute inset-y-0 left-0 opacity-40" style={{ width: `${p}%`, background: MANAGER_COLORS[a] }} />
        <span className="yardlines absolute inset-0 [--yard-line:rgb(255_255_255/0.45)]" />
        <span className="absolute inset-y-0 w-[3px] -translate-x-1/2 bg-accent" style={{ left: `${p}%` }} />
        <svg viewBox="-34 -20 68 40" className="absolute top-1/2 h-[62%] -translate-x-1/2 -translate-y-1/2" style={{ left: `${p}%` }} aria-hidden><Ball /></svg>
      </span>
      <span className="w-[5%] shrink-0" style={{ background: MANAGER_COLORS[b] }} />
    </div>
  );
}
