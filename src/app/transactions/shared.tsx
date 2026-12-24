import Link from "next/link";
import PlayerAvatar from "@/components/PlayerAvatar";
import { playerHref } from "@/lib/players";
import { fmtPct, fmtSigned } from "@/lib/format";

// Types and helpers shared by the transaction tabs
export interface VTxRow {
  season_year: number;
  transaction_id: string;
  transaction_type: string;
  team_name: string;
  transaction_week: number;
  transaction_at: string;
  add_players: string | null;
  add_positions: string | null;
  drop_players: string | null;
  drop_positions: string | null;
  gain_value: number;
  loss_value: number;
  net_value: number;
  scored_value: number | null;
  is_meaningful: boolean;
}

export interface FaTxRow {
  season_year: number;
  team_name: string;
  transaction_type: string;
  item_direction: string;
  player_id: string | null;
  player_name: string;
  position: string;
  nfl_team: string;
  item_value: number;
  transaction_week: number;
}

/** What is needed to show a player, looked up by the name the transaction carries */
export type Faces = Record<string, { key: string; headshot: string | null; position: string | null }>;

export function fmt(v: number, digits = 1) {
  return fmtSigned(v, digits);
}
export function valTone(v: number) {
  return v >= 0 ? "text-ok" : "text-bad";
}
export function pct(n: number, d: number) {
  return d === 0 ? "–" : fmtPct(n / d, 0);
}

export const POS_LIST = ["QB", "RB", "WR", "TE", "K", "DEF"];
export const POS_LABEL: Record<string, string> = {
  QB: "Quarterback", RB: "Running Back", WR: "Wide Receiver",
  TE: "Tight End", K: "Kicker", DEF: "Defense",
};

export const splitNames = (s: string | null) => (s ? s.split(", ") : []);

export const facePlayer = (name: string, faces: Faces) => ({
  player_name: name, headshot: faces[name]?.headshot ?? null, position: faces[name]?.position ?? null,
});

/** A player with photo, linked to their page when we know them */
export function PlayerChip({ name, faces, size = 28, note, className = "" }: {
  name: string; faces: Faces; size?: number; note?: React.ReactNode; className?: string;
}) {
  const key = faces[name]?.key;
  const inner = (
    <>
      <PlayerAvatar p={facePlayer(name, faces)} size={size} />
      <span className="min-w-0">
        <span className={`block underline-offset-4 ${key ? "group-hover:underline" : ""}`}>{name}</span>
        {note && <span className="block text-sm font-normal text-muted">{note}</span>}
      </span>
    </>
  );
  const cls = `group flex min-h-11 min-w-0 items-center gap-2 ${className}`;
  return key ? <Link href={playerHref(key)} className={cls}>{inner}</Link> : <span className={cls}>{inner}</span>;
}

/** "+" for who came, "−" for who went */
export function Players({ names, faces, sign }: { names: string | null; faces: Faces; sign: "+" | "−" }) {
  const list = splitNames(names);
  if (!list.length) return <span className="text-muted">{sign === "+" ? "niemand geholt" : "niemand abgegeben"}</span>;
  return (
    <ul className="min-w-0">
      {list.map((n) => (
        <li key={n} className="flex items-center gap-2">
          <span className={`w-3 shrink-0 font-bold ${sign === "+" ? "text-ok" : "text-muted"}`} aria-label={sign === "+" ? "geholt" : "abgegeben"}>{sign}</span>
          <PlayerChip name={n} faces={faces} />
        </li>
      ))}
    </ul>
  );
}
