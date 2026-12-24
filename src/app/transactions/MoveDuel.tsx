import { PlayerCutout } from "@/components/PlayerAvatar";
import ManagerName from "@/components/ui/ManagerName";
import { MANAGER_COLORS, MANAGER_INK } from "@/lib/constants";
import { facePlayer, fmt, PlayerChip, splitNames, valTone, type Faces, type VTxRow } from "./shared";

function Move({ row, faces, best }: { row: VTxRow | undefined; faces: Faces; best: boolean }) {
  const title = best ? "Der genialste Waiver-Move" : "Der dümmste Waiver-Move";
  if (!row) {
    return (
      <div className="cell p-5">
        <h2 className="section-title">{title}</h2>
        <p className="mt-3 text-muted">Für diese Auswahl gibt es noch keinen bewerteten Move.</p>
      </div>
    );
  }
  const added = splitNames(row.add_players);
  const dropped = splitNames(row.drop_players);
  // the same figure the two top ten lists are ordered by
  const value = best ? row.scored_value ?? 0 : row.gain_value;
  const color = MANAGER_COLORS[row.team_name];
  return (
    <article className="cell flex flex-col overflow-hidden">
      <div className="flex items-end justify-between gap-2" style={{ background: color, color: MANAGER_INK[row.team_name] }}>
        <h2 className="section-title self-start p-4 sm:p-5">{title}</h2>
        <PlayerCutout p={facePlayer(added[0] ?? "?", faces)} eager className="h-32 w-32 shrink-0 sm:h-44 sm:w-48" />
      </div>
      <div className="flex flex-1 flex-col p-4 sm:p-5">
        <p className={`score text-5xl sm:text-6xl ${valTone(value)}`}>{fmt(value)}</p>
        <div className="mt-2 text-lg font-bold">
          {added.map((n) => <PlayerChip key={n} name={n} faces={faces} size={32} />)}
        </div>
        <p className="flex flex-wrap items-center gap-x-2 text-sm text-muted">
          geholt von <ManagerName id={row.team_name} className="min-h-11 font-semibold text-ink" />
          <span className="tabular-nums">{row.season_year}, Woche {row.transaction_week}</span>
        </p>
        <div className="mt-auto border-t border-rule pt-3">
          {dropped.length ? (
            <>
              <p className="text-sm text-muted">Dafür abgegeben</p>
              {dropped.map((n) => <PlayerChip key={n} name={n} faces={faces} size={32} className="font-semibold" />)}
              <p className="mt-1 text-sm text-muted">
                Wert des Abgegebenen <span className="tabular-nums">{fmt(row.loss_value)}</span>, unterm Strich{" "}
                <b className={`tabular-nums ${valTone(row.net_value)}`}>{fmt(row.net_value)}</b>
              </p>
            </>
          ) : <p className="text-sm text-muted">Dafür musste niemand gehen.</p>}
        </div>
      </div>
    </article>
  );
}

export default function MoveDuel({ best, worst, faces }: { best?: VTxRow; worst?: VTxRow; faces: Faces }) {
  return (
    <div className="grid gap-4 md:grid-cols-2 md:gap-5">
      <Move row={best} faces={faces} best />
      <Move row={worst} faces={faces} best={false} />
    </div>
  );
}
