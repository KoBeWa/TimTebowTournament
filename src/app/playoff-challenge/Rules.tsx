export default function Rules() {
  return (
    <div className="cell max-w-3xl space-y-6 p-5 text-base text-text-secondary sm:p-6">
      <section className="space-y-2">
        <h2 className="text-lg font-medium tracking-[-0.01em] text-ink">Ablauf</h2>
        <p>
          Jeder mit einem Account kann mitspielen. Du registrierst dich, wählst einen Teamnamen und stellst vor jeder Playoff-Runde
          dein Team auf: Quarterback, zwei Running Backs, zwei Wide Receiver, einen Tight End, einen Kicker und eine Defense.
        </p>
        <p>Es gibt vier Runden: Wild Card, Divisional, Conference Finals und den Super Bowl.</p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-medium tracking-[-0.01em] text-ink">Punkte</h2>
        <p>
          Gezählt werden die Half-PPR-Punkte von Sleeper. Kicker und Defense punkten nach dem Sleeper-Standard.
          Die Punkte laufen während der Spiele live mit.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-medium tracking-[-0.01em] text-ink">Multiplikator</h2>
        <p>
          Lässt du einen Spieler in aufeinanderfolgenden Runden in deinem Team, zählen seine Punkte mit jeder weiteren Runde doppelt so viel:
          in der ersten Runde einfach, in der zweiten doppelt, in der dritten vierfach und in der vierten achtfach.
          Auf welchem Slot er steht, spielt keine Rolle. Nimmst du ihn zwischendurch raus, fängt er bei einfach wieder an.
        </p>
        <p>
          Beispiel: Du stellst in Woche 1 einen Spieler auf, dessen Team ein Bye hat. Er bringt 0 Punkte. Bleibt er in Woche 2 im Team,
          zählen seine Punkte doppelt, in Woche 3 vierfach.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-lg font-medium tracking-[-0.01em] text-ink">Sperren und Bye</h2>
        <p>
          Du kannst dein Team in jeder Runde ändern. Jeder Spieler wird einzeln gesperrt, sobald sein Spiel beginnt.
          Wer schon gesperrt ist, bleibt auf seinem Slot, die übrigen Slots kannst du bis zu ihrem Anpfiff weiter ändern.
        </p>
        <p>
          Spieler von Teams mit Bye in der Wild-Card-Runde (Seed 1) kannst du schon in Runde 1 aufstellen, um den Multiplikator
          früher zu starten. Ausgeschiedene Teams kannst du nicht mehr wählen, der Slot muss neu besetzt werden.
        </p>
        <p>
          Die Aufstellungen der anderen siehst du erst, wenn das Spiel des jeweiligen Spielers begonnen hat.
          Wenn für die nächste Runde die Spiele feststehen, übernimmt das System dein Team automatisch.
        </p>
      </section>
    </div>
  );
}
