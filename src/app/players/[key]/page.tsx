import { cache } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { loadPlayer } from "@/lib/players";
import { PlayerCutout } from "@/components/PlayerAvatar";
import ManagerName from "@/components/ui/ManagerName";
import StatTile from "@/components/ui/StatTile";
import Helmet from "@/components/manager/Helmet";
import { MANAGER_COLORS, MANAGER_INK } from "@/lib/constants";
import { fmtInt, fmtNum } from "@/lib/format";
import Career from "./Career";

const load = cache((key: string) => loadPlayer(decodeURIComponent(key)));

// Players are generated on first visit and then served as static pages, revalidated with the layout
export function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ key: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { summary } = await load((await params).key);
  return { title: summary?.player_name ?? "Spieler" };
}

const fmt = (n: number | null | undefined) => (n == null ? "–" : fmtNum(n));
const span = (a: number | null, b: number | null) => (a === b ? `${a}` : `${a} bis ${b}`);

export default async function PlayerPage({ params }: Props) {
  const { summary, managers, events, games } = await load((await params).key);

  if (!summary) {
    return (
      <div className="cell flex flex-col items-start gap-3 p-5">
        <p>Diesen Spieler gibt es nicht.</p>
        <Link href="/players" className="btn">Zu allen Spielern</Link>
      </div>
    );
  }

  const owners = [...managers].sort((a, b) => (b.starter_points ?? 0) - (a.starter_points ?? 0) || b.weeks_rostered - a.weeks_rostered);
  const maxPoints = Math.max(1, ...owners.map((m) => m.starter_points ?? 0));
  const bestGames = games.filter((g) => g.is_starter).sort((a, b) => b.points - a.points).slice(0, 5);
  const top = summary.top_manager;
  const moves = summary.adds + summary.drops + summary.trades;

  return (
    <div className="space-y-14 sm:space-y-20">
      <div>
        <nav aria-label="Pfad" className="-mt-2 mb-2">
          <Link href="/players" className="more">Zurück zu allen Spielern</Link>
        </nav>

        <header className="relative -mx-4 overflow-hidden sm:mx-0 sm:rounded-[var(--radius-card)]"
          style={top ? { background: MANAGER_COLORS[top], color: MANAGER_INK[top] } : { background: "var(--color-paper-3)" }}>
          <div className="grid grid-cols-[1fr_8.5rem] items-end sm:grid-cols-[1fr_20rem] lg:grid-cols-[1fr_26rem]">
            <div className="min-w-0 py-5 pl-4 sm:p-8">
              <h1 className="display-title text-3xl [hyphens:auto] sm:text-5xl lg:text-6xl">{summary.player_name}</h1>
              <p className="mt-3 flex flex-wrap gap-x-4 font-semibold">
                <span>{summary.position ?? "–"}</span>
                {summary.latest_team && <span>{summary.latest_team}</span>}
                {summary.first_season && <span className="tabular-nums">In der Liga {span(summary.first_season, summary.last_season)}</span>}
              </p>
              <p className="score mt-6 text-5xl sm:text-6xl">{fmt(summary.starter_points)}</p>
              <p className="mt-2 text-sm font-semibold">Punkte als Starter, alle Manager zusammen</p>
              {top && (
                <p className="mt-4 flex flex-wrap items-center gap-2">
                  Am längsten bei
                  <Link href={`/manager/${top}`} className="inline-flex min-h-11 items-center gap-2 font-bold underline underline-offset-4">
                    <Helmet id={top} size={26} mono />{top}
                  </Link>
                  <span className="tabular-nums">{summary.top_manager_weeks} Wochen</span>
                </p>
              )}
            </div>
            <PlayerCutout p={summary} eager className="h-44 sm:h-72 lg:h-80" textClass="mb-6 text-6xl" />
          </div>
        </header>

        <div className="mt-6 grid grid-cols-3 gap-x-4 gap-y-6 sm:grid-cols-4 sm:gap-x-6 lg:grid-cols-7">
          <StatTile label="Starts" value={fmtInt(summary.starts)} />
          <StatTile label="Ø pro Start" value={fmt(summary.avg_start)} />
          <StatTile label="Bestes Spiel" value={fmt(summary.best_start)} />
          <StatTile label="Saisons" value={fmtInt(summary.seasons)} />
          <StatTile label="Manager" value={fmtInt(summary.managers)} />
          <StatTile label="Gedraftet" value={`${summary.times_drafted}×`} />
          <StatTile label="Moves" value={fmtInt(moves)} hint={<>{summary.adds} {summary.adds === 1 ? "Add" : "Adds"}, {summary.drops} {summary.drops === 1 ? "Drop" : "Drops"}<br />{summary.trades} {summary.trades === 1 ? "Trade" : "Trades"}</>} />
        </div>
      </div>

      <Career events={events} games={games} />

      <section>
        <h2 className="section-title">Bei wem er wie viel geholt hat</h2>
        {owners.length === 0 ? <p className="mt-4 text-muted">Er stand noch in keinem Kader.</p> : (
          <ol className="mt-5 border-t-2 border-ink">
            {owners.map((m) => (
              <li key={m.manager_id} className="grid gap-x-8 gap-y-2 border-b border-rule py-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:items-center">
                <div className="flex items-center gap-3">
                  <ManagerName id={m.manager_id} size={24} className="min-h-11 w-28 shrink-0 font-bold" />
                  <div className="h-4 min-w-0 flex-1" aria-hidden>
                    <div className="h-full min-w-[3px]" style={{ width: `${(Math.max(0, m.starter_points ?? 0) / maxPoints) * 100}%`, background: MANAGER_COLORS[m.manager_id] }} />
                  </div>
                  <span className="score w-24 shrink-0 text-right text-2xl">{fmt(m.starter_points)}</span>
                </div>
                <dl className="grid grid-cols-3 gap-x-3 gap-y-1 text-sm sm:grid-cols-5">
                  {[
                    ["Wochen im Kader", fmtInt(m.weeks_rostered)],
                    ["Starts", fmtInt(m.starts)],
                    ["Ø pro Start", fmt(m.avg_start)],
                    ["Bestes Spiel", fmt(m.best_start)],
                    ["Saisons", m.first_season === m.last_season ? `${m.first_season}` : `${m.first_season} bis ${m.last_season}`],
                  ].map(([label, value]) => (
                    <div key={label}>
                      <dt className="text-xs text-muted">{label}</dt>
                      <dd className="font-semibold tabular-nums">{value}</dd>
                    </div>
                  ))}
                </dl>
              </li>
            ))}
          </ol>
        )}
      </section>

      <section>
        <h2 className="section-title">Seine besten Spiele</h2>
        {bestGames.length === 0 ? <p className="mt-4 text-muted">Er wurde noch nie aufgestellt.</p> : (
          <ol className="mt-5 grid gap-x-6 border-t-2 border-ink sm:grid-cols-5">
            {bestGames.map((g) => (
              <li key={`${g.season_year}-${g.week}`} className="flex items-center justify-between gap-4 border-b border-rule py-3 sm:block">
                <p className="score text-3xl sm:text-4xl">{fmt(g.points)}</p>
                <div className="max-sm:text-right sm:mt-2">
                  <ManagerName id={g.manager_id} size={20} className="min-h-11 font-semibold" />
                  <p className="text-sm tabular-nums text-muted">{g.season_year}, Woche {g.week}</p>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
