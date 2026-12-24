const POINTS = [
  "Du stellst vor jeder Playoff-Runde acht Spieler auf: QB, zwei RB, zwei WR, TE, K und DEF.",
  "Es gibt vier Runden: Wild Card, Divisional, Conference und Super Bowl.",
  "Es zählen die Half-PPR-Punkte von Sleeper, live während der Spiele.",
  "Jeder Spieler wird einzeln gesperrt, sobald sein Spiel beginnt. Die anderen Slots bleiben bis zu ihrem Anpfiff offen.",
  "Behältst du einen Spieler in aufeinanderfolgenden Runden, zählen seine Punkte ×2, dann ×4, dann ×8. Der Slot ist egal. Nimmst du ihn raus, startet er wieder bei ×1.",
  "Teams mit Bye in Runde 1 (Seed 1) kannst du schon in Runde 1 aufstellen. Der Spieler bringt 0 Punkte und zählt in Runde 2 doppelt.",
  "Ausgeschiedene Spieler musst du ersetzen.",
  "Die Aufstellungen der anderen siehst du erst, wenn das Spiel des Spielers begonnen hat.",
];

const STEPS = [
  { round: "Wild Card", mult: "×1", size: "text-2xl sm:text-3xl", h: "h-12" },
  { round: "Divisional", mult: "×2", size: "text-3xl sm:text-4xl", h: "h-16" },
  { round: "Conference", mult: "×4", size: "text-4xl sm:text-5xl", h: "h-24" },
  { round: "Super Bowl", mult: "×8", size: "text-5xl sm:text-6xl", h: "h-32" },
];

/** The one rule that decides the game, as a staircase: the same player, four rounds in a row */
export function Ladder({ className = "" }: { className?: string }) {
  return (
    <ol aria-label="Ein Spieler, der vier Runden bleibt" className={`grid grid-cols-4 items-end gap-1 ${className}`}>
      {STEPS.map((s) => (
        <li key={s.round} className="min-w-0 text-center">
          <span className={`flex items-center justify-center rounded-t-[var(--radius-card)] border-x border-t-4 border-rule-2 border-t-ink ${s.h}`}>
            <span className={`score ${s.size}`}>{s.mult}</span>
          </span>
          <span className="block border-t border-rule-2 py-1.5 text-xs text-muted sm:text-sm">{s.round}</span>
        </li>
      ))}
    </ol>
  );
}

export default function Rules() {
  return (
    <div className="grid gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,24rem)]">
      <ol className="border-t-2 border-ink">
        {POINTS.map((t, i) => (
          <li key={i} className="flex gap-4 border-b border-rule py-3">
            <span className="score w-6 shrink-0 text-xl text-muted">{i + 1}</span>
            <span className="max-w-[62ch]">{t}</span>
          </li>
        ))}
      </ol>
      <section className="lg:order-first lg:col-start-2 lg:row-start-1">
        <h2 className="section-title">Behalten lohnt sich</h2>
        <Ladder className="mt-5" />
        <p className="mt-4 text-sm text-muted">
          Ein Spieler mit Bye in Runde 1 bringt 0 Punkte. Bleibt er in Runde 2 im Team, zählen seine Punkte ×2,
          in Runde 3 ×4 und im Super Bowl ×8.
        </p>
      </section>
    </div>
  );
}
