import Link from "next/link";
import { CURRENT_SEASON, MANAGER_COLORS, MANAGER_INK } from "@/lib/constants";
import Helmet from "@/components/manager/Helmet";
import Stars from "@/components/manager/Stars";
import { FieldStrip } from "@/components/field/Field";
import { fmtNum } from "@/lib/format";
import PlayerPhoto from "../manager/PlayerPhoto";
import type { Pic, Review, Rival, WeekGame } from "./data";

export type Tone = "own" | "turf" | "chalk" | "orange";

const ORDINAL = ["", "erste", "zweite", "dritte", "vierte", "fünfte", "sechste", "siebte", "achte"];
const MOST = ["", "die meisten", "die zweitmeisten", "die drittmeisten", "die viertmeisten", "die fünftmeisten", "die sechstmeisten", "die zweitwenigsten", "die wenigsten"];
const TIMES = ["keinmal", "einmal", "zweimal", "dreimal", "viermal"];
const times = (n: number) => TIMES[n] ?? `${n}-mal`;
const record = (r: { wins: number; losses: number; ties?: number }) => `${r.wins}-${r.losses}${r.ties ? `-${r.ties}` : ""}`;
const versus = (g: WeekGame) => `${fmtNum(g.score)} zu ${fmtNum(g.other)} gegen ${g.opponent}`;
const pct = (v: number) => (v > 0 && v < 0.01 ? "unter 1 %" : v < 1 && v > 0.99 ? "über 99 %" : `${Math.round(v * 100)} %`);
const signed = (v: number) => `${v > 0 ? "+" : v < 0 ? "−" : ""}${fmtNum(Math.abs(v))}`;

/** What the first and the last card call the season's outcome */
function outcome(r: Review): { big: string; head: string } {
  if (r.finalRank === 1) return { big: "1.", head: `Du bist Champion ${CURRENT_SEASON}.` };
  if (r.finalRank) return { big: `${r.finalRank}.`, head: `Am Ende wurdest du ${ORDINAL[r.finalRank]}.` };
  if (r.pending) {
    const final = r.pending.title === "Finale";
    return {
      big: `${r.regRank}.`,
      head: final ? `Du stehst im Finale gegen ${r.pending.opponent}.` : `Es wartet noch das ${r.pending.title} gegen ${r.pending.opponent}.`,
    };
  }
  return { big: `${r.regRank}.`, head: `Du liegst auf Platz ${r.regRank}.` };
}

function Head({ children }: { children: React.ReactNode }) {
  return <h2 className="display-title rb-head">{children}</h2>;
}
function Text({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <p className={`max-w-[34ch] text-lg leading-snug sm:text-2xl ${className}`}>{children}</p>;
}
function Photo({ p, className, ring }: { p: Pic; className: string; ring?: boolean }) {
  return <PlayerPhoto name={p.name} headshot={p.headshot} sleeperId={p.sleeperId} team={p.team} className={`${className} ${ring ? "outline outline-4 outline-current" : ""}`} />;
}
// Two columns on wide screens, a column on phones
function Split({ children }: { children: React.ReactNode }) {
  return <div className="grid w-full items-center gap-6 sm:gap-10 lg:grid-cols-2 lg:gap-16">{children}</div>;
}

function RecordCard({ r }: { r: Review }) {
  const o = outcome(r);
  return (
    <Split>
      <div>
        <div className="flex items-center gap-4">
          <Helmet id={r.id} mono size={88} />
          <Stars n={r.titles} size={20} className="!text-current" />
        </div>
        <div className="mt-5"><Head>{r.id}, das war dein Jahr.</Head></div>
        <Text className="mt-4">{o.head}</Text>
      </div>
      <div>
        <p className="score rb-mega whitespace-nowrap">{record(r)}</p>
        <Text className="mt-4">
          {r.wins} Siege in der Regular Season, Tabellenplatz {r.regRank}. Mit {fmtNum(r.points)} Punkten hast du {MOST[r.pointsRank]} gemacht.
        </Text>
      </div>
    </Split>
  );
}

function Week({ g, label, note }: { g: WeekGame; label: string; note: string }) {
  return (
    <div>
      <h3 className="text-base font-bold sm:text-lg">{label}, Woche {g.week}</h3>
      <p className="score rb-big mt-1">{fmtNum(g.score)}</p>
      <p className="mt-1 text-base sm:text-lg">
        {g.score > g.other ? "Sieg" : g.score < g.other ? "Niederlage" : "Unentschieden"}, {versus(g)}. {note}
      </p>
    </div>
  );
}

function WeeksCard({ r }: { r: Review }) {
  return (
    <div className="w-full">
      <Head>Ganz oben und ganz unten.</Head>
      <div className="mt-6 grid gap-6 sm:mt-10 sm:gap-10 md:grid-cols-2">
        <Week g={r.best} label="Dein Feuerwerk" note={r.bestOfLeague ? "Niemand in der Liga hat in diesem Jahr mehr gemacht." : ""} />
        <div className="border-t-4 border-current pt-5 md:border-l-4 md:border-t-0 md:pl-10 md:pt-0">
          <Week g={r.worst} label="Dein Totalausfall" note={r.worstOfLeague ? "Weniger hat in diesem Jahr keiner geschafft." : r.worst.score > r.worst.other ? "Gereicht hat es trotzdem." : ""} />
        </div>
      </div>
    </div>
  );
}

function StarCard({ r }: { r: Review }) {
  const s = r.star;
  if (!s) return <Head>Für diese Saison gibt es noch keine Aufstellungen.</Head>;
  return (
    <Split>
      <Photo p={s} ring className="aspect-square h-auto w-[min(62vw,32dvh,24rem)] justify-self-center" />
      <div>
        <p className="text-base font-bold sm:text-lg">Dein Spieler des Jahres</p>
        <div className="mt-1"><Head>{s.name}</Head></div>
        <p className="score rb-big mt-3">{fmtNum(s.points)}</p>
        <Text className="mt-2">
          Punkte in {s.starts} Starts für dich, das sind {Math.round(s.share * 100)} % von allem, was deine Aufstellung geholt hat.
          {s.bestOfLeague && " Kein Manager hatte einen stärkeren Spieler."}
        </Text>
      </div>
    </Split>
  );
}

function DraftRow({ p, label, children }: { p: Pic; label: string; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-4 border-t-4 border-current py-4 sm:gap-6 sm:py-5">
      <Photo p={p} className="h-20 w-20 sm:h-28 sm:w-28" />
      <div className="min-w-0">
        <h3 className="text-sm font-bold sm:text-base">{label}</h3>
        <p className="display-title text-2xl sm:text-4xl">{p.name}</p>
        <p className="mt-1 text-sm leading-snug sm:text-lg">{children}</p>
      </div>
    </li>
  );
}

function DraftCard({ r }: { r: Review }) {
  const { pick, bust, waiver } = r;
  return (
    <div className="w-full max-w-3xl">
      <Head>Deine Griffe.</Head>
      <ul className="mt-5 sm:mt-8">
        {pick && (
          <DraftRow p={pick} label="Bester Pick im Draft">
            Runde {pick.round}, Pick {pick.overall}, und dann {fmtNum(pick.points)} Punkte in der Saison.
          </DraftRow>
        )}
        {bust && (
          <DraftRow p={bust} label="Größter Fehlgriff">
            Runde {bust.round}, Pick {bust.overall}, am Ende {fmtNum(bust.points)} Punkte. Darüber reden wir nicht.
          </DraftRow>
        )}
        {waiver && (
          <DraftRow p={waiver} label="Bester Fund auf dem Waiver">
            Geholt in Woche {waiver.week}, seitdem {fmtNum(waiver.points)} Punkte
            {waiver.dropped && waiver.net > 0 ? `, ${fmtNum(waiver.net)} mehr als ${waiver.dropped}` : ""}.
          </DraftRow>
        )}
      </ul>
      {!waiver && <Text>Auf dem Waiver hast du dieses Jahr die Finger still gehalten.</Text>}
    </div>
  );
}

function LuckCard({ r }: { r: Review }) {
  const { luck, luckTable } = r;
  const head = luck.rank === 1 ? "Kein anderer hat so viel Glück gehabt."
    : luck.rank === luckTable.length ? "Kein anderer hat so viel Pech gehabt."
    : luck.value >= 0.75 ? "Das Glück war auf deiner Seite."
    : luck.value <= -0.75 ? "Da war Pech im Spiel."
    : "Du hast bekommen, was du verdient hast.";
  const max = Math.max(1, ...luckTable.map((l) => Math.abs(l.value)));
  return (
    <Split>
      <div>
        <Head>{head}</Head>
        <p className="score rb-mega mt-3">{signed(luck.value)}</p>
        <Text className="mt-2">
          Mit deinen Punkten wären {fmtNum(luck.expected)} Siege normal gewesen, du hast {luck.actual}. Gegen alle sieben anderen jede Woche
          stünde es {luck.apWins} zu {luck.apLosses}.
        </Text>
      </div>
      <div>
        <h3 className="mb-2 text-base font-bold">Glück in der Liga, in Siegen</h3>
        <ul>
          {luckTable.map((l) => (
            <li key={l.id} className={`flex items-center gap-2 py-[3px] text-sm sm:py-1 sm:text-base ${l.id === r.id ? "font-bold" : ""}`}>
              <span className="w-20 shrink-0">{l.id === r.id ? "Du" : l.id}</span>
              <span aria-hidden className="relative h-3.5 flex-1 sm:h-5">
                <span className="absolute inset-y-[-3px] left-1/2 w-0.5 bg-current" />
                <span className={`absolute inset-y-0 border-2 border-current ${l.id === r.id ? "bg-current" : ""}`}
                  style={{ width: `${(Math.abs(l.value) / max) * 50}%`, left: l.value >= 0 ? "50%" : undefined, right: l.value < 0 ? "50%" : undefined }} />
              </span>
              <span className="w-10 shrink-0 text-right tabular-nums">{signed(l.value)}</span>
            </li>
          ))}
        </ul>
      </div>
    </Split>
  );
}

function OddsLine({ odds, tip }: { odds: Review["odds"]; tip: number | null }) {
  const x = (i: number) => (i / Math.max(1, odds.length - 1)) * 600;
  const y = (p: number) => 10 + (1 - p) * 220;
  const points = odds.map((o, i) => `${x(i)},${y(o.pct)}`).join(" ");
  return (
    <figure className="w-full max-w-[min(100%,71dvh)]">
      <svg viewBox="-14 0 628 240" className="h-auto max-h-[27dvh] w-full" role="img"
        aria-label={`Playoff-Chance nach jeder Woche: ${odds.map((o) => `Woche ${o.week} ${pct(o.pct)}`).join(", ")}`}>
        <g stroke="currentColor" strokeWidth="1.5">
          <path d={`M0 ${y(0)}H600M0 ${y(1)}H600`} />
          <path d={`M0 ${y(0.5)}H600`} strokeDasharray="3 9" />
          {tip !== null && <path d={`M${x(tip)} ${y(1)}V${y(0)}`} strokeDasharray="3 6" />}
        </g>
        <polyline points={points} fill="none" stroke="currentColor" strokeWidth="5" strokeLinejoin="round" strokeLinecap="round" />
        {tip !== null && (
          <>
            <path d={`M${x(tip - 1)} ${y(odds[tip - 1].pct)}L${x(tip)} ${y(odds[tip].pct)}`} stroke="currentColor" strokeWidth="14" strokeLinecap="round" />
            <circle cx={x(tip)} cy={y(odds[tip].pct)} r="12" fill="currentColor" />
          </>
        )}
      </svg>
      <figcaption className="mt-1 flex justify-between gap-3 text-sm">
        <span>Woche {odds[0].week}</span><span className="text-center">Playoff-Chance, oben 100 %, gestrichelt 50 %</span><span>Woche {odds.at(-1)!.week}</span>
      </figcaption>
    </figure>
  );
}

function TipCard({ r }: { r: Review }) {
  const { odds, tip } = r;
  if (odds.length === 0) return <Head>Für diese Saison gibt es noch keine Playoff-Chancen.</Head>;
  const last = odds.at(-1)!.pct;
  if (!tip) {
    return (
      <div className="w-full">
        <Head>{last >= 0.5 ? "Um deine Playoffs musste sich nie jemand sorgen." : "Bei den Playoffs hat sich nie viel bewegt."}</Head>
        <Text className="mt-3">In keiner Woche haben sich deine Chancen um mehr als acht Punkte verschoben.</Text>
        <div className="mt-6"><OddsLine odds={odds} tip={null} /></div>
      </div>
    );
  }
  const before = odds[tip.index - 1].pct, after = odds[tip.index].pct;
  const g = tip.game;
  return (
    <div className="w-full">
      <Head>{after > before ? `Woche ${odds[tip.index].week} war dein Durchbruch.` : `In Woche ${odds[tip.index].week} ist deine Saison gekippt.`}</Head>
      <p className="score rb-big mt-3">{pct(before)} <span className="font-body text-xl font-bold sm:text-3xl">auf</span> {pct(after)}</p>
      <Text className="mt-2">
        {after > before ? "In keiner anderen Woche haben deine Playoff-Chancen so einen Satz nach oben gemacht" : "In keiner anderen Woche sind deine Playoff-Chancen so abgestürzt"}
        {g ? `, nach dem ${versus(g)}.` : "."}
      </Text>
      <div className="mt-5 sm:mt-8"><OddsLine odds={odds} tip={tip.index} /></div>
    </div>
  );
}

function allTime(v: Rival) {
  return v.allWins === v.allLosses ? `steht es ${v.allWins} zu ${v.allLosses}`
    : v.allWins > v.allLosses ? `führst du ${v.allWins} zu ${v.allLosses}` : `liegst du ${v.allWins} zu ${v.allLosses} hinten`;
}

function VictimCard({ r }: { r: Review }) {
  const { victim, nemesis } = r;
  if (!victim) return <Head>In diesem Jahr hast du niemanden geschlagen. Nächstes Jahr wird besser.</Head>;
  return (
    <Split>
      <div>
        <p className="text-base font-bold sm:text-lg">Dein Lieblingsopfer</p>
        <div className="mt-2 flex items-center gap-4">
          <Helmet id={victim.id} size={110} flip className="h-auto w-20 sm:w-28" />
          <h2 className="display-title whitespace-nowrap text-5xl sm:text-6xl lg:text-7xl">{victim.id}</h2>
        </div>
        <Text className="mt-4">
          {times(victim.wins).replace(/^./, (c) => c.toUpperCase())} geschlagen{victim.losses > 0 ? `, ${times(victim.losses)} verloren` : ""}.
          {victim.margin > 0 ? ` Unterm Strich ${fmtNum(victim.margin)} Punkte mehr als ${victim.id}.` : ""} Seit 2015 {allTime(victim)}.
        </Text>
      </div>
      <div>
        <FieldStrip a={r.id} b={victim.id} pos={(victim.allWins / Math.max(1, victim.allWins + victim.allLosses)) * 100} className="h-16 sm:h-24"
          label={`Alle Duelle von ${r.id} gegen ${victim.id}: ${victim.allWins} zu ${victim.allLosses}`} />
        {nemesis && (
          <div className="mt-6 flex items-center gap-4 border-t-4 border-current pt-5">
            <Helmet id={nemesis.id} size={52} />
            <p className="text-base leading-snug sm:text-xl">
              Wehgetan hat dir {nemesis.id}: {times(nemesis.losses)} verloren.
            </p>
          </div>
        )}
      </div>
    </Split>
  );
}

function BadgesCard({ r }: { r: Review }) {
  const good = r.badges.filter((b) => !b.bad).reduce((s, b) => s + b.count, 0);
  const bad = r.badges.filter((b) => b.bad).reduce((s, b) => s + b.count, 0);
  const shown = r.badges.slice(0, 6);
  // many badges: names only on phones, so the card still fits one screen
  const crowded = shown.length > 3;
  return (
    <div className="w-full">
      <Head>
        {r.badges.length === 0 ? "Deine Vitrine blieb dieses Jahr leer." : bad === 0 ? "Nur Ruhm, keine Schande." : good === 0 ? "Nur Blunders, kein Ruhm." : "Ruhm und Schande."}
      </Head>
      {r.badges.length > 0 && (
        <Text className="mt-3">
          {[good > 0 && `${good} ${good === 1 ? "Achievement" : "Achievements"}`, bad > 0 && `${bad} ${bad === 1 ? "Blunder" : "Blunders"}`].filter(Boolean).join(" und ")} in {CURRENT_SEASON}.
        </Text>
      )}
      <ul className={`mt-5 grid gap-2 sm:mt-8 sm:grid-cols-2 sm:gap-3 lg:grid-cols-3 ${crowded ? "grid-cols-2" : ""}`}>
        {shown.map((b) => (
          <li key={b.key} className={`rounded-[var(--radius-card)] border-[3px] border-current px-3 py-2.5 sm:px-4 sm:py-3 ${b.bad ? "border-dashed" : ""}`}>
            <h3 className="display-title text-base sm:text-xl">{b.label}{b.count > 1 && <span className="tabular-nums"> {b.count}-mal</span>}</h3>
            <p className={`mt-1 text-sm leading-snug ${crowded ? "max-sm:sr-only" : ""}`}>{b.bad && <span className="font-bold">Blunder. </span>}{b.description}</p>
            {crowded && <p aria-hidden className="mt-0.5 text-sm font-bold sm:hidden">{b.bad ? "Blunder" : "Achievement"}</p>}
          </li>
        ))}
      </ul>
      <p className="mt-3">
        <Link href={`/trophies/${r.id}`} className="inline-flex min-h-11 items-center font-bold underline underline-offset-4">
          {r.badges.length > shown.length ? `${r.badges.length - shown.length} weitere in deiner Trophäensammlung` : "Deine Trophäensammlung"}
        </Link>
      </p>
    </div>
  );
}

/** The season in a few lines, for the share sheet */
export function shareText(r: Review) {
  return `${r.id}, Saison ${CURRENT_SEASON}: Bilanz ${record(r)}, ${fmtNum(r.points)} Punkte, beste Woche ${fmtNum(r.best.score)}${r.star ? `, Spieler des Jahres ${r.star.name}` : ""}.`;
}

// Everything on one picture, made for a screenshot
function SummaryCard({ r }: { r: Review }) {
  const o = outcome(r);
  const tiles: [string, string][] = [
    ["Bilanz", record(r)],
    [r.finalRank ? "Endplatz" : "Regular Season", r.finalRank ? o.big : `${r.regRank}.`],
    ["Punkte", fmtNum(r.points, 0)],
    ["Beste Woche", fmtNum(r.best.score)],
    ["Glück in Siegen", signed(r.luck.value)],
    ["Badges", String(r.badges.reduce((s, b) => s + b.count, 0))],
  ];
  const lines: [string, string | undefined][] = [
    ["Spieler des Jahres", r.star?.name],
    ["Bester Pick", r.pick?.name],
    ["Bester Waiver", r.waiver?.name],
    ["Lieblingsopfer", r.victim?.id],
  ];
  return (
    <div className="mx-auto w-full max-w-xl rounded-[var(--radius-card)] border-4 border-current p-4 sm:p-7">
      <div className="flex items-center gap-4">
        <Helmet id={r.id} mono size={72} className="h-auto w-14 sm:w-[4.5rem]" />
        <div className="min-w-0 flex-1">
          <Stars n={r.titles} size={14} className="!text-current" />
          <h2 className="display-title whitespace-nowrap text-3xl sm:text-4xl">{r.id}</h2>
          <p className="text-sm font-bold">Tim Tebow Tournament {CURRENT_SEASON}</p>
        </div>
        {r.star && <Photo p={r.star} ring className="h-16 w-16 shrink-0 sm:h-24 sm:w-24" />}
      </div>
      <dl className="mt-4 grid grid-cols-3 gap-x-3 gap-y-3 border-t-4 border-current pt-3">
        {tiles.map(([label, value]) => (
          <div key={label} className="flex flex-col-reverse justify-end">
            <dt className="text-xs sm:text-sm">{label}</dt>
            <dd className="score text-3xl sm:text-4xl">{value}</dd>
          </div>
        ))}
      </dl>
      <dl className="mt-4 border-t-4 border-current pt-2 text-sm sm:text-base">
        {lines.filter(([, v]) => v).map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 py-0.5">
            <dt>{label}</dt><dd className="text-right font-bold">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export const CARDS: { title: string; tone: Tone; Card: (props: { r: Review }) => React.ReactNode }[] = [
  { title: "Deine Bilanz", tone: "own", Card: RecordCard },
  { title: "Beste und schlechteste Woche", tone: "turf", Card: WeeksCard },
  { title: "Spieler des Jahres", tone: "chalk", Card: StarCard },
  { title: "Draft und Waiver", tone: "orange", Card: DraftCard },
  { title: "Glück und Pech", tone: "own", Card: LuckCard },
  { title: "Der Kipppunkt", tone: "turf", Card: TipCard },
  { title: "Lieblingsopfer", tone: "chalk", Card: VictimCard },
  { title: "Badges", tone: "orange", Card: BadgesCard },
  { title: "Alles auf einen Blick", tone: "own", Card: SummaryCard },
];

export const ownColors = (id: string) => ({ "--own": MANAGER_COLORS[id], "--own-ink": MANAGER_INK[id] }) as React.CSSProperties;
