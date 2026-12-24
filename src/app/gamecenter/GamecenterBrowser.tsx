"use client";

import { useEffect, useState } from "react";
import { SEASONS } from "@/lib/constants";
import Tabs from "@/components/ui/Tabs";
import { loadSeasonWeeks, loadWeekView, weekName, type WeekView } from "@/lib/gamecenter";
import { fmtNum } from "@/lib/format";
import WeekStrip from "./WeekStrip";
import { GameCard, PreviewCard } from "./GameCard";

const YEARS = [...SEASONS].reverse().map((s) => ({ key: s, label: s }));

/** One line that says what happened this week */
function headline({ weeks, week, matchups, preview }: WeekView) {
  if (week === weeks.upcoming) return preview.length > 0 ? "Noch nicht gespielt. So stehen die Chancen." : "";
  if (matchups.length === 0) return "";
  const best = matchups
    .flatMap((m) => [{ id: m.manager_a, s: m.score_a }, { id: m.manager_b, s: m.score_b }])
    .sort((x, y) => y.s - x.s)[0];
  const close = [...matchups].sort((x, y) => Math.abs(x.score_a - x.score_b) - Math.abs(y.score_a - y.score_b))[0];
  return `${best.id} holte mit ${fmtNum(best.s)} die meisten Punkte. Am engsten war ${close.manager_a} gegen ${close.manager_b}.`;
}

export default function GamecenterBrowser({ initial }: { initial: WeekView }) {
  const [view, setView] = useState(initial);
  // What the reader asked for; null week means the latest one of that season
  const [want, setWant] = useState<{ season: number; week: number | null; attempt: number }>(
    { season: initial.weeks.season, week: initial.week, attempt: 0 });
  const [error, setError] = useState(false);

  // The address names the week (/gamecenter/2019?w=7, or ?s=2019 in older links), also after going back
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const s = Number(window.location.pathname.split("/")[2] ?? q.get("s")), w = Number(q.get("w"));
    if (!s && !w) return;
    queueMicrotask(() => setWant((o) => {
      const season = SEASONS.includes(s) ? s : o.season;
      return { season, week: w || (season === o.season ? o.week : null), attempt: 0 };
    }));
  }, []);

  const loading = want.season !== view.weeks.season || (want.week !== null && want.week !== view.week);

  useEffect(() => {
    if (!loading) return;
    let cancelled = false;
    (async () => {
      const weeks = want.season === view.weeks.season ? view.weeks : await loadSeasonWeeks(want.season);
      const next = await loadWeekView(weeks, want.week);
      if (cancelled) return;
      setView(next);
      setWant((o) => ({ ...o, week: next.week }));
      setError(false);
    })().catch(() => { if (!cancelled) setError(true); });
    return () => { cancelled = true; };
  }, [want, view, loading]);

  const choose = (season: number, week: number | null) => {
    setError(false);
    setWant((o) => ({ season, week, attempt: o.attempt }));
    window.history.replaceState(null, "", `/gamecenter/${season}${week === null ? "" : `?w=${week}`}`);
  };

  const { weeks, week, matchups, preview } = view;
  const coming = week === weeks.upcoming;
  const count = coming ? preview.length : matchups.length;

  return (
    <div className="space-y-10 sm:space-y-12">
      <section className="turf -mx-4 -mt-7 px-4 pb-5 pt-6 sm:mx-0 sm:mt-0 sm:px-8 sm:pt-8">
        <p className="text-base font-semibold text-muted">Gamecenter</p>
        <h1 className="display-title mt-1 text-4xl sm:text-5xl" aria-live="polite">{weekName(week, weeks.regWeeks)}{week > weeks.regWeeks ? "" : ","} {weeks.season}</h1>
        <p className="mt-3 min-h-12 max-w-[62ch] text-base text-muted sm:min-h-6">{headline(view)}</p>
        <div className="mt-5">
          <Tabs tabs={YEARS} value={want.season} onChange={(s) => choose(s, null)} label="Saison" />
        </div>
        <div className="mt-3">
          {(weeks.upcoming ?? weeks.latest) > 0 && <WeekStrip weeks={weeks} week={week} onChange={(w) => choose(weeks.season, w)} />}
        </div>
      </section>

      {error ? (
        <div className="cell flex flex-col items-start gap-3 p-5" role="alert">
          <p>Die Spiele konnten nicht geladen werden.</p>
          <button type="button" className="btn" onClick={() => { setError(false); setWant((o) => ({ ...o, attempt: o.attempt + 1 })); }}>
            Erneut versuchen
          </button>
        </div>
      ) : (
        <section aria-busy={loading} className={loading ? "opacity-50" : ""}>
          {count === 0 ? (
            <p className="max-w-[62ch] text-muted">
              Für diese Saison gibt es noch keine Spiele. Sie erscheinen hier nach dem ersten Spieltag.
            </p>
          ) : (
            <>
              <p className="mb-6 max-w-[68ch] text-sm text-muted">
                {coming
                  ? "Der Ball zeigt die Siegchance: 100 Yards sind 100 %. Je näher er an der Endzone des Gegners liegt, desto besser."
                  : "Auf dem Feld ist ein Punkt ein Yard: Der Ball startet an der Mittellinie und rückt um den Vorsprung Richtung Endzone des Verlierers."}
              </p>
              <div className="grid grid-cols-1 items-start gap-x-12 gap-y-10 md:grid-cols-2">
                {coming
                  ? preview.map((p) => <PreviewCard key={p.manager_a} p={p} />)
                  : matchups.map((m) => <GameCard key={`${m.season_year}-${m.week}-${m.manager_a}`} m={m} />)}
              </div>
            </>
          )}
        </section>
      )}
    </div>
  );
}
