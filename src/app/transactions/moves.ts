import type { VTxRow } from "./shared";

// Waiver moves ranked: the best by what the pickup was worth (scored_value), the worst by the value added (gain_value)
export function rankMoves(rows: VTxRow[], n = 10) {
  const meaningful = rows.filter(r => r.transaction_type !== "trade" && r.is_meaningful && r.scored_value != null);
  const withAdd = rows.filter(r => r.transaction_type !== "trade" && r.add_players != null);
  return {
    best: [...meaningful].sort((a, b) => (b.scored_value ?? 0) - (a.scored_value ?? 0)).slice(0, n),
    worst: [...withAdd].sort((a, b) => a.gain_value - b.gain_value).slice(0, n),
  };
}
