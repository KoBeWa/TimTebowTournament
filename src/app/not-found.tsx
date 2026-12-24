import Link from "next/link";
import { Ball } from "@/components/field/Field";
import OpenSearch from "@/components/search/OpenSearch";

const WAYS = [
  { href: "/gamecenter", label: "Gamecenter", desc: "Jede Woche, jedes Spiel" },
  { href: "/history", label: "History", desc: "Ewige Tabelle und alle Champions" },
  { href: "/players", label: "Spieler", desc: "Wer wann für wen gespielt hat" },
  { href: "/trophies/records", label: "Alle Rekorde", desc: "Die Bestmarken der Liga" },
];

// yard lines every 80 units, far beyond both edges of the 800 wide drawing
const LINES = Array.from({ length: 30 }, (_, i) => -800 + i * 80);

export default function NotFound() {
  return (
    <div className="space-y-10">
      <section className="turf -mx-4 -mt-7 overflow-hidden sm:mx-0 sm:mt-0">
        {/* The pass is thrown, falls short of the receiver and stays on the grass */}
        <svg viewBox="0 0 800 300" className="h-48 w-full overflow-hidden sm:h-72" role="img"
          aria-label="Ein Pass fliegt über das Feld und landet vor seinem Ziel auf dem Rasen">
          {/* the field runs on past the drawing, however wide the panel is */}
          {LINES.map((x, i) => i % 2 === 0 && <rect key={x} x={x} width="80" height="300" fill="var(--color-turf-2)" />)}
          {LINES.map((x) => <path key={x} d={`M${x} 0V300`} stroke="var(--color-chalk)" strokeOpacity="0.45" strokeWidth="2" />)}
          <path d="M-800 232H1600" stroke="var(--color-chalk)" strokeOpacity="0.6" strokeWidth="10" strokeDasharray="2 14" />
          <circle cx="214" cy="222" r="17" fill="none" stroke="var(--color-chalk)" strokeWidth="5" />
          <path d="M224 204C300 20 420 20 494 212" fill="none" stroke="var(--color-chalk)" strokeWidth="4" strokeDasharray="4 13" strokeLinecap="round" />
          <path d="M578 204l34 34m0-34-34 34" stroke="var(--color-chalk)" strokeWidth="6" strokeLinecap="round" />
          <g transform="translate(496 224) rotate(64)"><Ball size={1.15} /></g>
          <path d="M470 252l-14 12M500 260v18M526 250l14 12" stroke="var(--color-accent)" strokeWidth="5" strokeLinecap="round" />
        </svg>
        <div className="px-4 pb-7 pt-5 sm:px-8 sm:pb-9">
          <h1 className="display-title text-3xl sm:text-5xl">Unvollständiger Pass</h1>
          <p className="mt-3 max-w-[58ch] text-base text-muted">
            Diese Seite gibt es nicht. Der Link ist veraltet oder vertippt, der Ball geht zurück an die Anspiellinie.
          </p>
          <div className="mt-6 flex flex-wrap gap-2">
            <Link href="/" className="btn-primary">Zur Startseite</Link>
            <OpenSearch>Seite suchen</OpenSearch>
          </div>
        </div>
      </section>
      <nav aria-label="Andere Ziele">
        <h2 className="section-title">Nächster Spielzug</h2>
        <ul className="mt-5 grid gap-x-10 border-t-2 border-ink md:grid-cols-2">
          {WAYS.map((w) => (
            <li key={w.href} className="border-b border-rule">
              <Link href={w.href} className="flex min-h-16 flex-col justify-center py-2 hover:bg-surface-2">
                <span className="font-bold">{w.label}</span>
                <span className="text-sm text-muted">{w.desc}</span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
