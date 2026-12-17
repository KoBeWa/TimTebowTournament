"use client";

import { useState } from "react";
import type { PcPlayer } from "@/lib/playoffChallenge";

type ImagePlayer = Pick<PcPlayer, "player_id" | "position" | "team" | "name">;

const teamLogoUrl = (team: string) => `https://sleepercdn.com/images/team_logos/nfl/${team.toLowerCase()}.png`;
const headshotUrl = (id: string) => `https://sleepercdn.com/content/nfl/players/thumb/${id}.jpg`;

const initialsOf = (p: ImagePlayer) =>
  p.position === "DEF" ? p.team : p.name.split(" ").map((w) => w[0]).slice(0, 2).join("");

// Headshot (team logo for a defense) in a small square tile; initials when the image fails
export default function PlayerImage({ player, size = 40, dim = false }: { player: ImagePlayer; size?: number; dim?: boolean }) {
  const [failed, setFailed] = useState(false);
  const box = { width: size, height: size };
  const isDef = player.position === "DEF";
  if (!failed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- small remote headshots, sized by the caller
      <img src={isDef ? teamLogoUrl(player.team) : headshotUrl(player.player_id)} alt="" width={size} height={size}
        loading="lazy" onError={() => setFailed(true)}
        className={`shrink-0 rounded-[6px] bg-paper-3 ${isDef ? "object-contain p-1" : "object-cover object-top"} ${dim ? "opacity-60" : ""}`}
        style={box} />
    );
  }
  return (
    <span aria-hidden className="flex shrink-0 items-center justify-center rounded-[6px] border border-border bg-paper-3 text-xs font-medium text-text-muted"
      style={box}>
      {initialsOf(player)}
    </span>
  );
}

// An empty tile with an icon or a short text (empty slot, hidden player)
export function TileBox({ size = 40, children }: { size?: number; children?: React.ReactNode }) {
  return (
    <span aria-hidden className="flex shrink-0 items-center justify-center rounded-[6px] border border-dashed border-border-strong bg-paper-3 text-text-muted"
      style={{ width: size, height: size }}>
      {children}
    </span>
  );
}

export function TeamLogo({ team, size = 16 }: { team: string; size?: number }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element -- tiny remote team logo
    <img src={teamLogoUrl(team)} alt="" width={size} height={size} loading="lazy" onError={() => setFailed(true)}
      className="shrink-0 object-contain" style={{ width: size, height: size }} />
  );
}
