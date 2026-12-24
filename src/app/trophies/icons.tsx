// The drawn objects of the trophy room. Flat, two tones: the object in currentColor,
// its details in `--detail`. No gradients, so they work on the field and on paper.
import type { ReactNode } from "react";

export type IconName = "cup" | "medal" | "star" | "bolt" | "dice" | "target" | "trash" | "dove" | "flame" | "shield" | "clipboard" | "scale" | "crown" | "gem";

const D = "var(--detail, var(--color-paper-2))";

const PATHS: Record<IconName, ReactNode> = {
  cup: <><path fill="currentColor" d="M6 2h12v7a6 6 0 0 1-4.6 5.8V18h3.1v4h-9v-4h3.1v-3.2A6 6 0 0 1 6 9z" /><path fill="none" stroke="currentColor" strokeWidth="2" d="M6 4H3v2a4 4 0 0 0 4 4M18 4h3v2a4 4 0 0 1-4 4" /><path stroke={D} strokeWidth="1.6" d="M9 5v4" /></>,
  medal: <><path fill="currentColor" d="M6 2h4l2 6 2-6h4l-4 9h-4z" /><circle cx="12" cy="15.5" r="6.5" fill="currentColor" /><circle cx="12" cy="15.5" r="3" fill={D} /></>,
  star: <path fill="currentColor" d="m12 2 3 6.6 7.2.8-5.4 4.9 1.5 7.1L12 17.800l-6.3 3.6 1.5-7.1L1.800 9.400 9 8.600z" />,
  bolt: <path fill="currentColor" d="M13.5 1 4 13.500h6L9 23l11-13.500h-6.5z" />,
  dice: <><rect x="3" y="3" width="18" height="18" rx="4" fill="currentColor" /><g fill={D}><circle cx="8" cy="8" r="1.8" /><circle cx="16" cy="8" r="1.8" /><circle cx="12" cy="12" r="1.8" /><circle cx="8" cy="16" r="1.8" /><circle cx="16" cy="16" r="1.8" /></g></>,
  target: <><circle cx="12" cy="12" r="10" fill="currentColor" /><circle cx="12" cy="12" r="6.500" fill={D} /><circle cx="12" cy="12" r="3" fill="currentColor" /></>,
  trash: <><path fill="currentColor" d="M5 7h14l-1.300 15H6.300zM3 4h6l1-2h4l1 2h6v2H3z" /><path stroke={D} strokeWidth="1.6" d="M9 10v9M12 10v9M15 10v9" /></>,
  dove: <path fill="currentColor" d="M2 8c4 0 7 1 8.500 3.500C11 6 14 2 20 2c-1 2-1 3-1 5h3l-3 2c0 7-4 11-9 11-2 0-4-.5-5-1.500l-3 1 3-4C3 13 2 11 2 8z" />,
  flame: <><path fill="currentColor" d="M13 1c1 5 7 8 7 13.500a8 8 0 0 1-16 0c0-3 1.500-5 3.500-6.500 0 2 1 3 2 3.500C9 7 10 3 13 1z" /><path fill={D} d="M12.500 13c2 2 3 3.500 3 5a3.500 3.500 0 0 1-7 0c0-2 2.500-2.500 4-5z" /></>,
  shield: <><path fill="currentColor" d="M12 1.500 21 5v7c0 5.500-4 9-9 10.500C7 21 3 17.500 3 12V5z" /><path fill="none" stroke={D} strokeWidth="2.200" d="m7.500 12 3 3 6-6" /></>,
  clipboard: <><path fill="currentColor" d="M5 4h4V2h6v2h4v18H5z" /><path stroke={D} strokeWidth="1.800" d="M8 10h8M8 14h8M8 18h5" /></>,
  scale: <path fill="currentColor" d="M11 3h2v2h7v2h-1l3 6a3.500 3.500 0 0 1-7 0l3-6h-5v12h4v3H7v-3h4V7H6l3 6a3.500 3.500 0 0 1-7 0l3-6H4V5h7z" />,
  crown: <><path fill="currentColor" d="m2 6 5.500 5L12 3l4.500 8L22 6l-2 13H4z" /><path fill="currentColor" d="M4 20.500h16V23H4z" /></>,
  gem: <><path fill="currentColor" d="M7 3h10l5 6-10 13L2 9z" /><path fill="none" stroke={D} strokeWidth="1.300" d="M2 9h20M7 3l5 19 5-19" /></>,
};

export function Icon({ name, size = 24, className = "" }: { name: IconName; size?: number; className?: string }) {
  return <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden className={`shrink-0 ${className}`}>{PATHS[name]}</svg>;
}

// The championship cup with the year engraved on the bowl
export function ChampionCup({ year, size = 52 }: { year: number; size?: number }) {
  return (
    <svg viewBox="0 0 48 60" width={size} height={(size * 60) / 48} role="img" aria-label={`Champion ${year}`} className="shrink-0 text-gold">
      <path fill="none" stroke="currentColor" strokeWidth="3.500" d="M9 7H3v5c0 7 5 11 11 12M39 7h6v5c0 7-5 11-11 12" />
      <path fill="currentColor" d="M8 2h32v17c0 10-6 17-13 18.500V47h7v5H14v-5h7v-9.500C14 36 8 29 8 19z" />
      <path fill="currentColor" d="M9 52h30v8H9z" />
      <text x="24" y="19" textAnchor="middle" fontSize="12.500" fontWeight="800" fill="var(--color-accent-ink)"
        style={{ fontFamily: "var(--font-display)", fontStretch: "80%" }}>{year}</text>
    </svg>
  );
}

// Silver and bronze hang on their ribbon, the year stamped under them
export function PlaceMedal({ place, year }: { place: 2 | 3; year: number }) {
  return (
    <span className="flex shrink-0 flex-col items-center gap-0.5" role="img" aria-label={`Platz ${place} ${year}`}>
      <Icon name="medal" size={30} className={place === 2 ? "text-[color:var(--silver-metal)]" : "text-[color:var(--bronze-metal)]"} />
      <span aria-hidden className="text-xs tabular-nums text-muted">{year}</span>
    </span>
  );
}
