import type { Metadata } from "next";
import { supabase } from "@/lib/supabase";
import Link from "next/link";
import PageHeader from "@/components/ui/PageHeader";
import ManagerName from "@/components/ui/ManagerName";
import Helmet from "@/components/manager/Helmet";
import { MANAGER_COLORS } from "@/lib/constants";
import RecordTabs from "./RecordTabs";
import RecordChart from "../RecordChart";
import RecordRaceChart, { type RecordHistory } from "../RecordRaceChart";
import { fmtPeriod, fmtVal, higherWins, recordDescription, type TimelineEntry } from "../recordUtils";
import { notFound } from "next/navigation";
import { recordLabel as germanLabel, RECORD_LABELS } from "../labels";
import { CATEGORY_NAMES, RECORD_CATEGORY } from "../categories";

type RankingRow = { manager: string; value: number };

async function getOwnerRanking(recordKey: string): Promise<RankingRow[] | null> {
  const { data } = await supabase
    .from("record_owner_values")
    .select("manager_id, current_value")
    .eq("record_key", recordKey);
  if (!data || data.length === 0) return null;
  return data.map((r) => ({ manager: r.manager_id, value: Number(r.current_value ?? 0) }));
}

// ============================================================
// MATCHUP RECORD LINK HELPERS
// ============================================================

const MATCHUP_RECORDS = new Set([
  "most_matchup_points", "fewest_matchup_points",
  "biggest_blowout", "narrowest_win",
  "highest_combined_score", "lowest_combined_score",
  "highest_points_share", "lowest_points_share",
  "most_playoff_matchup_pts", "fewest_playoff_matchup_pts",
  "biggest_playoff_blowout", "narrowest_playoff_win",
  "highest_playoff_combined", "lowest_playoff_combined",
]);

// "Seit Woche 15 der Saison 2026, also seit einer Woche."
function heldSince({ from_year, from_week, weeks_held }: TimelineEntry) {
  const from = from_week > 0 ? `Woche ${from_week} der Saison ${from_year}` : `der Saison ${from_year}`;
  return `Seit ${from}, also seit ${weeks_held === 1 ? "einer Woche" : `${weeks_held} Wochen`}.`;
}

// ============================================================
// PAGE COMPONENT
// ============================================================

// These two have no holder yet, so there is no page to link to
const WITHOUT_TIMELINE = new Set(["most_200plus_games", "wire_to_wire_champion"]);

// Records are generated on first visit and then served as static pages, revalidated with the layout
export function generateStaticParams() {
  return [];
}

export async function generateMetadata({ params }: { params: Promise<{ record_key: string }> }): Promise<Metadata> {
  return { title: germanLabel((await params).record_key, "Rekord") };
}

// The records before and after this one in its category, by German name
function neighbours(key: string) {
  const category = RECORD_CATEGORY[key] ?? "Milestones";
  const keys = Object.keys(RECORD_CATEGORY).filter((k) => RECORD_CATEGORY[k] === category && RECORD_LABELS[k] && !WITHOUT_TIMELINE.has(k))
    .sort((a, b) => germanLabel(a).localeCompare(germanLabel(b), "de"));
  const i = keys.indexOf(key);
  return { category, prev: keys[i - 1], next: keys[i + 1] };
}

export default async function RecordDetailPage({
  params,
}: {
  params: Promise<{ record_key: string }>;
}) {
  const { record_key } = await params;

  const [{ data: timelineRaw }, rawRanking, { data: history }] = await Promise.all([
    supabase
      .from("record_timeline")
      .select("id, period_id, record_key, record_label, manager_id, record_value, from_year, from_week, to_year, to_week, is_current, weeks_held")
      .eq("record_key", record_key)
      .order("period_id", { ascending: true }),
    getOwnerRanking(record_key),
    supabase.rpc("record_history", { p_record_key: record_key }),
  ]);

  if (!timelineRaw?.length) notFound();
  const timeline = timelineRaw as TimelineEntry[];

  const currentHolder = timeline.find((t) => t.is_current);
  const recordLabel = germanLabel(record_key, timeline[0]?.record_label);
  const original = timeline[0]?.record_label;
  const { category, prev, next } = neighbours(record_key);
  const higher = higherWins(record_key, timeline, (rawRanking ?? []).map((r) => ({ current_value: r.value })));
  const isMatchupRecord = MATCHUP_RECORDS.has(record_key);

  const ranking = rawRanking
    ? rawRanking.sort((a, b) => higher ? b.value - a.value : a.value - b.value)
    : null;

  // For matchup records, fetch matchup links for timeline entries with specific weeks
  const matchupLinks: Record<number, { season: number; week: number; a: string; b: string }> = {};
  if (isMatchupRecord) {
    // One query per entry, all at once
    await Promise.all(timeline.filter((entry) => entry.from_week > 0 && entry.from_week <= 16).map(async (entry) => {
      const { data: matchup } = await supabase
        .from("weekly_matchups")
        .select("season_year, week, manager_a, manager_b")
        .eq("season_year", entry.from_year)
        .eq("week", entry.from_week)
        .or(`manager_a.eq.${entry.manager_id},manager_b.eq.${entry.manager_id}`)
        .limit(1);
      if (matchup?.[0]) {
        matchupLinks[entry.id] = {
          season: matchup[0].season_year,
          week: matchup[0].week,
          a: matchup[0].manager_a,
          b: matchup[0].manager_b,
        };
      }
    }));
  }

  const max = Math.max(1, ...(ranking ?? []).map((r) => Math.abs(r.value)));

  return (
    <div className="space-y-10">
      <div>
        <PageHeader
          title={recordLabel}
          crumbs={[{ label: "Alle Rekorde", href: `/trophies/records?cat=${encodeURIComponent(category)}` }]}
          description={recordDescription(record_key, recordLabel, higher)}
        />

        {currentHolder && (
          <section aria-label="Aktueller Rekordhalter" className="turf -mx-4 flex flex-wrap items-center gap-x-10 gap-y-5 px-4 py-6 sm:mx-0 sm:px-8">
            <div className="flex min-w-0 items-center gap-4">
              <Helmet id={currentHolder.manager_id} size={96} className="h-auto w-16 [--helmet-mask:var(--color-chalk)] sm:w-24" />
              <p>
                <Link href={`/manager/${currentHolder.manager_id}`} className="display-title block text-4xl underline-offset-8 hover:underline sm:text-5xl">{currentHolder.manager_id}</Link>
                <span className="mt-1 block text-sm text-muted">hält den Rekord.</span>
              </p>
            </div>
            <p className="score text-6xl sm:ml-auto sm:text-7xl">{fmtVal(Number(currentHolder.record_value))}</p>
            <p className="w-full text-muted">
              {heldSince(currentHolder)}
              {original && original !== recordLabel && ` Im Regelwerk: ${original}.`}
            </p>
          </section>
        )}
      </div>

      <section>
        <h2 className="section-title mb-4">Das Rennen um den Rekord</h2>
        {history
          ? <RecordRaceChart history={history as RecordHistory} label={recordLabel} higher={higher} />
          : <RecordChart periods={timeline} label={recordLabel} />}
      </section>

      <RecordTabs
        ranking={ranking ? (
          <ol className="border-t-2 border-ink">
            {ranking.map((row, i) => {
              const isCurrent = currentHolder?.manager_id === row.manager;
              const medalClass = i === 0 ? "text-gold" : i === 1 ? "text-silver" : i === 2 ? "text-bronze" : "text-muted";
              return (
                <li key={row.manager} className="grid min-h-14 grid-cols-[1.5rem_8.5rem_1fr_auto] items-center gap-3 border-b border-rule sm:grid-cols-[2rem_12rem_1fr_7rem]">
                  <span className={`score text-xl ${medalClass}`}>{i + 1}</span>
                  <span className="min-w-0">
                    <ManagerName id={row.manager} size={26} className="min-h-11 font-semibold" />
                    {isCurrent && <span className="block text-xs text-signal">Rekordhalter</span>}
                  </span>
                  <span aria-hidden className="h-3 bg-paper-3">
                    <span className="block h-full" style={{ width: `${(Math.abs(row.value) / max) * 100}%`, background: MANAGER_COLORS[row.manager] }} />
                  </span>
                  <span className="score text-right text-xl">{fmtVal(row.value)}</span>
                </li>
              );
            })}
          </ol>
        ) : (
          <p className="border-t-2 border-ink py-6 text-muted">Für diesen Rekord gibt es noch keine Rangliste.</p>
        )}
        history={
          <ol className="border-t-2 border-ink">
            {[...timeline].reverse().map((entry) => {
              const link = matchupLinks[entry.id];
              return (
                <li key={entry.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-rule py-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 font-semibold">
                      <ManagerName id={entry.manager_id} size={26} className="min-h-11" />
                      {entry.is_current && <span className="text-xs text-signal">Aktuell</span>}
                    </div>
                    <p className="text-sm text-muted">{fmtPeriod(entry)}, {entry.weeks_held} {entry.weeks_held === 1 ? "Woche" : "Wochen"} gehalten</p>
                  </div>
                  <div className="ml-auto flex items-center gap-4">
                    <span className="score text-2xl">{fmtVal(Number(entry.record_value))}</span>
                    {link && <Link href={`/gamecenter/${link.season}/${link.week}?a=${link.a}&b=${link.b}`} className="btn">Zum Spiel</Link>}
                  </div>
                </li>
              );
            })}
          </ol>
        }
      />

      <nav aria-label={`Weitere Rekorde: ${CATEGORY_NAMES[category]}`} className="grid gap-x-10 border-t-2 border-ink sm:grid-cols-2">
        {prev ? <Link href={`/trophies/records/${prev}`} prefetch={false} className="block py-3"><span className="block text-sm text-muted">Vorheriger Rekord</span><span className="more">{germanLabel(prev)}</span></Link> : <span />}
        {next && <Link href={`/trophies/records/${next}`} prefetch={false} className="block py-3 sm:text-right"><span className="block text-sm text-muted">Nächster Rekord</span><span className="more">{germanLabel(next)}</span></Link>}
      </nav>
    </div>
  );
}
