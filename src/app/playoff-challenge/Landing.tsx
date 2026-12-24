"use client";

import { useMemo } from "react";
import Link from "next/link";
import StatTile from "@/components/ui/StatTile";
import type { ChallengeData } from "./ChallengeApp";
import Formation from "./Formation";
import { Cutout } from "./PlayerImage";
import { Ladder } from "./Rules";
import { SLOT_LABELS, dateKickoff, lastName } from "./shared";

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

export default function Landing({ data, now }: { data: ChallengeData; now: number }) {
  const faces = useMemo(() => featured(data), [data]);
  const upcoming = data.games.map((g) => g.kickoff).filter((k) => Date.parse(k) > now).sort()[0];
  const noGames = data.games.length === 0;
  const over = seasonOver(data);
  return (
    <div className="min-w-0 space-y-6">
      <section className="turf overflow-hidden rounded-[var(--radius-card)]">
        <div className="px-4 pt-6 sm:px-8 sm:pt-8">
          <h2 className="display-title text-3xl sm:text-4xl">Wer bleibt, zählt doppelt</h2>
          <p className="mt-3 max-w-[54ch] text-base">
            Stell in jeder Playoff-Runde acht NFL-Spieler auf. Behältst du einen Spieler, verdoppeln sich seine Punkte jede Runde. Jeder Spieler ist ab seinem Anpfiff gesperrt.
          </p>
          <Ladder className="mt-6" />
        </div>
        {faces.length > 0 ? (
          <ul className="turf-mown mt-6 grid grid-cols-5 items-end border-t-4 border-accent px-1 pt-4 sm:px-5">
            {faces.map((p) => (
              <li key={p.player_id} className="flex min-w-0 flex-col items-center">
                <Cutout player={p} className="h-14 sm:h-24" />
                <p className="w-full border-t-2 border-chalk bg-turf-deep px-1 py-1.5 text-center text-xs font-bold leading-tight [overflow-wrap:anywhere] sm:text-sm">{lastName(p.name)}</p>
              </li>
            ))}
          </ul>
        ) : (
          <div className="mt-6 border-t border-rule">
            <Formation label="Die acht Plätze eines Teams">
              {(slot) => (
                <div className="flex flex-col items-center gap-1">
                  <span aria-hidden className="size-9 rounded-full border-2 border-dashed border-chalk sm:size-12" />
                  <span className="text-xs font-bold sm:text-sm">{SLOT_LABELS[slot]}</span>
                </div>
              )}
            </Formation>
          </div>
        )}
        {(noGames || over) && (
          <p className="border-t border-rule px-4 py-4 text-sm sm:px-8">
            {noGames ? "Die Spielpaarungen stehen nach Woche 18 fest. Registrieren kannst du dich schon jetzt." : data.entries.length ? "Die Playoffs sind vorbei. Die Rangliste bleibt sichtbar." : "Die Playoffs sind vorbei."}
          </p>
        )}
      </section>
      {(data.entries.length > 0 || !over) && (
        <div className="grid max-w-md grid-cols-2 gap-6">
          {data.entries.length > 0 && <StatTile label="Teams dabei" value={data.entries.length} />}
          {noGames
            ? <StatTile label="Playoff-Start" value="Januar" hint="nach Woche 18" />
            : upcoming && <StatTile label="Nächster Anpfiff" value={dateKickoff(upcoming)} />}
        </div>
      )}
      {noGames && <Link href={`/playoff-challenge?season=${data.season - 1}`} className="more">Playoffs {data.season - 1} ansehen</Link>}
    </div>
  );
}
