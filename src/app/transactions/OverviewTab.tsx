import StatTile from "@/components/ui/StatTile";
import { fmtInt } from "@/lib/format";

export interface ChartPoint { label: string; name: string; transactions: number; trades: number; season?: number }
export interface OwnerStats { waiverPct: string; tradePct: string; waiverN: number; tradeN: number }

// Activity per season or week: columns for all moves, the trades counted in their own row underneath
function Activity({ data, onSeason }: { data: ChartPoint[]; onSeason: (season: number) => void }) {
  const max = Math.max(1, ...data.map((d) => d.transactions));
  const cols = { gridTemplateColumns: `repeat(${Math.max(1, data.length)}, minmax(0, 1fr))` };
  const dense = data.length > 13;
  return (
    <div>
      <ol className="grid gap-x-0.5 sm:gap-x-2" style={cols}>
        {data.map((d) => {
          const body = (
            <>
              <span className="flex h-44 flex-col justify-end border-b-2 border-ink sm:h-56">
                <span className={`mb-1 block text-center font-bold tabular-nums ${dense ? "text-2xs sm:text-sm" : "text-xs sm:text-base"}`}>{d.transactions}</span>
                <span className="block bg-cool group-hover:bg-accent" style={{ height: `${(d.transactions / max) * 85}%` }} />
              </span>
              <span className={`mt-1.5 block text-center tabular-nums text-muted ${dense ? "text-2xs sm:text-sm" : "text-xs sm:text-sm"}`}>{d.label}</span>
              <span className={`mt-1 block text-center font-bold tabular-nums ${dense ? "text-2xs sm:text-sm" : "text-sm"} ${d.trades ? "text-signal" : "text-muted"}`}>{d.trades}</span>
            </>
          );
          const name = `${d.name}: ${d.transactions} Transaktionen, davon ${d.trades} Trades`;
          return (
            <li key={d.name} className="min-w-0">
              {d.season
                ? <button type="button" className="group block w-full" aria-label={`${name}. Saison auswählen`} onClick={() => onSeason(d.season!)}>{body}</button>
                : <span role="img" aria-label={name} className="block">{body}</span>}
            </li>
          );
        })}
      </ol>
      <p className="mt-3 text-sm text-muted">
        Säulen zeigen alle Transaktionen, die untere Zahlenreihe die <span className="font-semibold text-signal">Trades</span> darin.
      </p>
    </div>
  );
}

export default function OverviewTab({ waiverCount, tradeCount, totalCount, ownerStats, chartData, chartTitle, onSeason }: {
  waiverCount: number;
  tradeCount: number;
  totalCount: number;
  ownerStats: OwnerStats | null;
  chartData: ChartPoint[];
  chartTitle: string;
  onSeason: (season: number) => void;
}) {
  return (
    <div className="space-y-10">
      <section>
        <h2 className="section-title mb-5">{chartTitle}</h2>
        {chartData.length ? <Activity data={chartData} onSeason={onSeason} /> : <p className="text-muted">In dieser Auswahl gab es noch keine Transaktion.</p>}
      </section>

      <div className="grid grid-cols-3 gap-x-4 gap-y-6 sm:gap-x-6">
        <StatTile label="Waiver-Moves" value={fmtInt(waiverCount)} hint="Adds und Add/Drops" />
        <StatTile label="Trades" value={fmtInt(tradeCount)} hint="jeder einmal gezählt" />
        <StatTile label="Zusammen" value={fmtInt(totalCount)} hint="Waiver plus Trades" />
      </div>

      {ownerStats && (
        <div className="grid grid-cols-2 gap-x-6 gap-y-6">
          <StatTile label="Waiver-Trefferquote" value={ownerStats.waiverPct} hint={`Anteil positiver Moves, ${ownerStats.waiverN} gesamt`} />
          <StatTile label="Trade-Gewinnquote" value={ownerStats.tradePct} hint={`Anteil gewonnener Seiten, ${ownerStats.tradeN} gesamt`} />
        </div>
      )}
    </div>
  );
}
