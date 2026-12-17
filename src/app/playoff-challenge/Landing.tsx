"use client";

import { useMemo } from "react";
import { Layers, Lock, Users } from "lucide-react";
import StatTile from "@/components/ui/StatTile";
import type { ChallengeData } from "./ChallengeApp";
import PlayerImage from "./PlayerImage";
import { dateKickoff } from "./shared";

const POINTS = [
  { icon: Users, text: "8 Spieler pro Runde" },
  { icon: Layers, text: "Behalten lohnt sich: ×2, ×4, ×8" },
  { icon: Lock, text: "Gesperrt ab Anpfiff" },
];

/** Five faces: the best scorers so far, or the quarterbacks of the top seeds before any points exist */
function featured(data: ChallengeData) {
  const total = new Map<string, number>();
  for (const m of Object.values(data.points)) for (const [id, v] of Object.entries(m)) total.set(id, (total.get(id) ?? 0) + v);
  const byPoints = data.players.filter((p) => (total.get(p.player_id) ?? 0) > 0 && p.position !== "DEF")
    .sort((a, b) => (total.get(b.player_id) ?? 0) - (total.get(a.player_id) ?? 0)).slice(0, 5);
  if (byPoints.length === 5) return byPoints;
  const seeds = [...data.teams].sort((a, b) => a.seed - b.seed || a.conf.localeCompare(b.conf));
  const out = [...byPoints];
  for (const t of seeds) {
    const qb = data.players.find((p) => p.team === t.team && p.position === "QB");
    if (qb && !out.includes(qb) && out.length < 5) out.push(qb);
  }
  return out;
}

export const seasonOver = (data: ChallengeData) => data.games.length > 0 && data.games.every((g) => g.final);

// "Patrick Mahomes II" -> "Mahomes"
const lastName = (name: string) => {
  const parts = name.split(" ").filter((w) => !/^(jr\.?|sr\.?|ii|iii|iv|v)$/i.test(w));
  return parts[parts.length - 1] ?? name;
};

export default function Landing({ data, now }: { data: ChallengeData; now: number }) {
  const faces = useMemo(() => featured(data), [data]);
  const upcoming = data.games.map((g) => g.kickoff).filter((k) => Date.parse(k) > now).sort()[0];
  const noGames = data.games.length === 0;
  const over = seasonOver(data);
  return (
    <div className="space-y-4">
      <section className="cell-accent space-y-6 p-5 sm:p-6">
        <p className="max-w-xl text-lg leading-snug tracking-[-0.01em] text-ink">
          Stell in jeder Playoff-Runde dein Team aus acht NFL-Spielern auf. Wer einen Spieler Runde für Runde behält, bekommt seine Punkte verdoppelt.
        </p>
        <ul className="space-y-2.5">
          {POINTS.map(({ icon: Icon, text }) => (
            <li key={text} className="flex items-center gap-3 text-sm text-text-secondary">
              <Icon size={18} aria-hidden className="shrink-0 text-text-muted" />{text}
            </li>
          ))}
        </ul>
        {faces.length > 0 && (
          <ul className="grid grid-cols-5 gap-2 border-t border-border pt-5 sm:gap-3">
            {faces.map((p) => (
              <li key={p.player_id} className="min-w-0 space-y-1.5">
                <div className="aspect-square w-full overflow-hidden rounded-[6px] [&_img]:!size-full [&_span]:!size-full">
                  <PlayerImage player={p} size={96} />
                </div>
                <p className="truncate text-xs text-text-secondary">{lastName(p.name)}</p>
              </li>
            ))}
          </ul>
        )}
        {noGames && <p className="text-sm text-text-muted">Die Spielpaarungen stehen nach Woche 18 fest. Registrieren kannst du dich schon jetzt.</p>}
        {over && <p className="text-sm text-text-secondary">Die Playoffs sind vorbei. Die Rangliste bleibt sichtbar.</p>}
      </section>
      {(data.entries.length > 0 || !over) && (
        <div className="grid max-w-md grid-cols-2 gap-3">
          {data.entries.length > 0 && <StatTile label="Teams dabei" value={data.entries.length} />}
          {noGames
            ? <StatTile label="Playoff-Start" value="Nach Woche 18" />
            : upcoming && <StatTile label="Nächster Anpfiff" value={dateKickoff(upcoming)} />}
        </div>
      )}
    </div>
  );
}
