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

export default function Rules() {
  return (
    <div className="max-w-2xl space-y-4">
      <ul className="cell divide-y divide-border-light">
        {POINTS.map((t, i) => (
          <li key={i} className="flex gap-4 px-4 py-3 text-sm text-text-secondary sm:px-5">
            <span className="measured w-4 shrink-0 text-text-muted">{i + 1}</span>
            <span>{t}</span>
          </li>
        ))}
      </ul>
      <div className="cell-accent space-y-1 p-4 text-sm text-text-secondary sm:p-5">
        <p className="font-medium text-ink">Beispiel</p>
        <p>
          Ein Spieler mit Bye in Runde 1 bringt 0 Punkte. Bleibt er in Runde 2 im Team, zählen seine Punkte ×2,
          in Runde 3 ×4 und im Super Bowl ×8.
        </p>
      </div>
    </div>
  );
}
