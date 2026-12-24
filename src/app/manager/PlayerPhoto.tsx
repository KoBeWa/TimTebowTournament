"use client";

import { useState } from "react";

const sleeper = (id: string) => `https://sleepercdn.com/content/nfl/players/${id}.jpg`;
const teamLogo = (team: string) => `https://sleepercdn.com/images/team_logos/nfl/${team === "LA" ? "lar" : team.toLowerCase()}.png`;

// A player's picture: the NFL headshot, then Sleeper's photo (team logo for defenses), then initials
export default function PlayerPhoto({ name, headshot, sleeperId, team, className = "" }: {
  name: string; headshot?: string | null; sleeperId?: string | null;
  /** NFL team code of a defense */
  team?: string | null;
  className?: string;
}) {
  const sources = [headshot, sleeperId ? sleeper(sleeperId) : null, team ? teamLogo(team) : null].filter((s): s is string => !!s);
  const [failed, setFailed] = useState(0);
  const src = sources[failed];
  const box = `block shrink-0 overflow-hidden rounded-full bg-paper-3 ${className}`;
  if (!src) {
    return (
      <span aria-hidden className={`${box} score flex items-center justify-center text-ink`} style={{ containerType: "size" }}>
        <span className="text-[34cqw]">{name.split(" ").map((w) => w[0]).slice(0, 2).join("")}</span>
      </span>
    );
  }
  return (
    <span aria-hidden className={box}>
      {/* eslint-disable-next-line @next/next/no-img-element -- remote headshots, sized by the caller */}
      <img key={src} src={src} alt="" className={`h-full w-full ${team ? "object-contain p-[12%]" : "object-cover"}`}
        onError={() => setFailed((n) => n + 1)}
        // a picture that failed before hydration never fires onError
        ref={(el) => { if (el?.complete && el.naturalWidth === 0) setFailed((n) => (sources[n] === src ? n + 1 : n)); }} />
    </span>
  );
}
