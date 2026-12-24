import Link from "next/link";
import ManagerName from "@/components/ui/ManagerName";
import { FieldStrip } from "@/components/field/Field";
import { fmtNum } from "@/lib/format";
import { advances, playoffTitle, type SeasonState } from "@/lib/season";

type Match = {
  title: string; a: string | null; b: string | null;
  /** played: final score. upcoming: win chance of a */
  scoreA?: number; scoreB?: number; winner?: string; probA?: number; week: number;
  /** stands in for a team that is not known yet */
  placeholder?: [string, string];
};

/** Semi-finals, final and place games of a season whose regular season is over, from what is played and what is projected */
function bracket(s: SeasonState) {
  const semiWeek = s.regWeeks + 1, finalWeek = s.regWeeks + 2;
  const seeds = new Map(s.standings.map((t) => [t.manager_id, t.reg_rank]));
  const at = (week: number): Match[] => {
    const previous = s.games.filter((g) => g.week === week - 1);
    const played = s.games.filter((g) => g.week === week).map((g) => ({
      title: playoffTitle(g.manager_a, g.manager_b, week, semiWeek, seeds, s.playoffTeams, previous).title,
      a: g.manager_a, b: g.manager_b, scoreA: g.score_a, scoreB: g.score_b, winner: advances(g, seeds), week,
    }));
    if (played.length) return played;
    return s.next.filter((f) => f.week === week).map((f) => ({ title: f.title ?? "", a: f.a, b: f.b, probA: f.probA, week }));
  };
  const semis = at(semiWeek), ends = at(finalWeek);
  const tbd = (title: string, x: string, y: string): Match => ({ title, a: null, b: null, week: finalWeek, placeholder: [x, y] });
  const pick = (title: string, x: string, y: string) => ends.find((m) => m.title === title) ?? tbd(title, x, y);
  return {
    semis: semis.filter((m) => m.title === "Halbfinale"),
    consolation: semis.filter((m) => m.title !== "Halbfinale"),
    final: pick("Finale", "Sieger Halbfinale 1", "Sieger Halbfinale 2"),
    third: pick("Spiel um Platz 3", "Verlierer Halbfinale 1", "Verlierer Halbfinale 2"),
    fifth: pick("Spiel um Platz 5", "Sieger Trostrunde 1", "Sieger Trostrunde 2"),
    seventh: pick("Spiel um Platz 7", "Verlierer Trostrunde 1", "Verlierer Trostrunde 2"),
  };
}

function Card({ m, season, seeds, lead, label }: {
  m: Match; season: number; seeds: Map<string, number>; lead?: boolean; label?: string;
}) {
  const played = m.scoreA != null && m.scoreB != null;
  const known = m.a && m.b;
  const pos = m.probA == null ? null : Math.round(m.probA * 100);
  const sides = [
    { id: m.a, score: m.scoreA, chance: pos, won: played && m.winner === m.a, hold: m.placeholder?.[0] },
    { id: m.b, score: m.scoreB, chance: pos == null ? null : 100 - pos, won: played && m.winner === m.b, hold: m.placeholder?.[1] },
  ];
  const href = !known ? null : played ? `/gamecenter/${season}/${m.week}?a=${m.a}&b=${m.b}` : `/h2h?a=${m.a}&b=${m.b}`;
  return (
    <div className={lead ? "cell-accent p-4 sm:p-5" : "cell p-3 sm:p-4"}>
      {label && <h3 className={lead ? "display-title mb-3 text-2xl sm:text-3xl" : "mb-1.5 text-sm font-bold"}>{label}</h3>}
      <ul>
        {sides.map((t, i) => (
          <li key={i} className="flex min-h-11 items-center justify-between gap-3">
            {t.id ? (
              <span className="flex min-w-0 items-center gap-2">
                <ManagerName id={t.id} size={lead ? 40 : 28} className={`min-h-11 ${lead ? "text-xl font-bold sm:text-2xl" : ""} ${played && !t.won ? "text-muted" : "font-bold"}`} />
                <span className="text-xs tabular-nums text-muted" title={`Platz ${seeds.get(t.id)} nach der Regular Season`}>{seeds.get(t.id)}.</span>
              </span>
            ) : <span className="text-sm text-muted">{t.hold}</span>}
            {t.score != null ? (
              <span className={`score text-2xl ${t.won ? "" : "text-muted"}`}>{fmtNum(t.score)}</span>
            ) : t.chance != null ? <span className={`score ${lead ? "text-3xl" : "text-xl"}`}>{t.chance} %</span> : null}
          </li>
        ))}
      </ul>
      {pos != null && m.a && m.b && (
        <FieldStrip a={m.a} b={m.b} pos={pos} className={`mt-2 ${lead ? "h-10" : "h-6"}`} label={`Siegchance: ${m.a} ${pos} Prozent, ${m.b} ${100 - pos} Prozent`} />
      )}
      {href && <Link href={href} className="more mt-1">{played ? "Aufstellungen ansehen" : "Alle Duelle der beiden"}</Link>}
    </div>
  );
}

export default function Bracket({ state }: { state: SeasonState }) {
  const b = bracket(state);
  if (!b.semis.length) return null;
  const seeds = new Map(state.standings.map((t) => [t.manager_id, t.reg_rank]));
  const semisPlayed = b.semis.every((m) => m.scoreA != null);
  const card = (m: Match, label: string, lead?: boolean) => <Card m={m} season={state.year} seeds={seeds} label={label} lead={lead} />;

  const heading = state.champion ? `${state.champion} ist Champion ${state.year}`
    : semisPlayed && b.final.a ? `Jetzt kommt das Finale: ${b.final.a} gegen ${b.final.b}`
    : `Die Playoffs ${state.year}`;

  return (
    <section aria-labelledby="bracket-head" className="space-y-6">
      <div>
        <h2 id="bracket-head" className="section-title">{heading}</h2>
        <p className="mt-2 max-w-[62ch] text-muted">
          {state.champion ? "Die Saison ist gespielt." : semisPlayed ? "Die Halbfinals sind gespielt." : "Die Halbfinals stehen an, die Chance in Prozent ist die Siegchance."}
          {" "}Die kleine Zahl neben dem Namen ist der Platz nach der Regular Season.
        </p>
      </div>
      {/* From lg: semi-finals on the left, joined by a chalk bracket to the final */}
      <div className="grid gap-4 lg:grid-cols-[1fr_3rem_1.25fr] lg:gap-0">
        <div className="order-2 grid content-center gap-4 sm:grid-cols-2 lg:order-1 lg:grid-cols-1">
          {b.semis.map((m, i) => <div key={i}>{card(m, `Halbfinale ${i + 1}`)}</div>)}
        </div>
        <div aria-hidden className="order-2 hidden lg:flex lg:items-center">
          <span className="h-1/2 w-1/2 border-y-2 border-r-2 border-rule-2" />
          <span className="w-1/2 border-t-2 border-rule-2" />
        </div>
        <div className="order-1 flex flex-col justify-center gap-4 lg:order-3">
          {card(b.final, state.champion ? "Finale" : `Finale, Woche ${b.final.week}`, true)}
        </div>
      </div>
      <div>
        <h3 className="mb-3 border-t-2 border-ink pt-3 text-base font-bold">Die Plätze 3 bis 8</h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {card(b.third, "Spiel um Platz 3")}
          {card(b.fifth, "Spiel um Platz 5")}
          {card(b.seventh, "Spiel um Platz 7, der Verlierer wird Sacko")}
        </div>
        {b.consolation.some((m) => m.a) && (
          <ul className="mt-4 grid gap-x-10 border-t border-rule sm:grid-cols-2">
            {b.consolation.map((m) => (
              <li key={m.a} className="border-b border-rule">
                <Link href={m.scoreA != null ? `/gamecenter/${state.year}/${m.week}?a=${m.a}&b=${m.b}` : `/h2h?a=${m.a}&b=${m.b}`} className="flex min-h-11 flex-wrap items-center justify-between gap-x-4 py-2 text-sm hover:bg-surface-2">
                  <span className="text-muted">Trostrunde</span>
                  <span className="tabular-nums">
                    {m.scoreA != null ? `${m.a} ${fmtNum(m.scoreA)} zu ${fmtNum(m.scoreB!)} ${m.b}` : `${m.a} gegen ${m.b}`}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
