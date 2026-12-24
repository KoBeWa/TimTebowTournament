import { MANAGER_COLORS } from "@/lib/constants";

// A manager's helmet: the site's stand-in for a team logo. Faces right; `flip` turns it round, `mono` paints it in the text colour for use on the manager's own colour.
export default function Helmet({ id, size = 24, flip, mono, className = "", title }: {
  id: string; size?: number; flip?: boolean; mono?: boolean; className?: string; title?: string;
}) {
  const own = MANAGER_COLORS[id] ?? "var(--color-muted)";
  const color = mono ? "currentColor" : own, stripe = mono ? own : "#fff";
  return (
    <svg viewBox="0 0 64 60" width={size} height={(size * 60) / 64} className={`shrink-0 ${className}`}
      style={flip ? { transform: "scaleX(-1)" } : undefined}
      role={title ? "img" : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      {/* face mask */}
      <g fill="none" stroke={mono ? "currentColor" : "var(--helmet-mask, var(--color-ink-2))"} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
        <path d="M41 37.5h18.5c1.6 0 2.4 1 2.2 2.6l-1.5 10.4c-.3 1.9-1.4 2.9-3.2 2.9H46" />
        <path d="M43 45.5h17.6M52.5 37.5l-1.2 15.9" />
      </g>
      {/* shell */}
      <path fill={color} d="M3.5 31C3.5 14 15.6 3 31.5 3 47.5 3 58 13.5 58.5 27.500c.1 2.7-1.4 4.3-4 4.500l-11.2.9c-2.6.2-3.9 1.9-3.5 4.400l1.7 11.200c.6 4-1.5 6.5-5.5 6.500h-8.600c-3 0-4.6-1-6.4-3.300C18.6 48.6 14.8 47.8 10.2 47 6 46.2 3.5 39 3.5 31Z" />
      {/* centre stripe and ear hole */}
      <path fill="none" stroke={stripe} strokeWidth="4.2" strokeLinecap="butt" d="M4.8 25.200C7.6 14.8 17.2 8.6 30.6 8.600c12.4 0 21.2 6 24.6 15.6" />
      <circle cx="29.5" cy="39.5" r="3.6" fill={stripe} />
    </svg>
  );
}
