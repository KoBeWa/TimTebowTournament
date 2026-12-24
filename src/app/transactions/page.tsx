import type { Metadata } from "next";
import { supabase } from "@/lib/supabase";
import { fetchAll, type PlayerInfo } from "@/lib/players";
import TransactionDashboard from "./TransactionDashboard";
import type { Faces, FaTxRow, VTxRow } from "./shared";

export const metadata: Metadata = { title: "Transactions" };

const VTX_COLS = "season_year,transaction_id,transaction_type,team_name,transaction_week,transaction_at,add_players,add_positions,drop_players,drop_positions,gain_value,loss_value,net_value,scored_value,is_meaningful";
const FATX_COLS = "season_year,team_name,transaction_type,item_direction,player_id,player_name,position,nfl_team,item_value,transaction_week";

// Page through everything in a stable order; a fixed number of ranges silently drops rows once the table grows
async function getAllVtx(): Promise<VTxRow[]> {
  const rows = await fetchAll<VTxRow>((from, to) => supabase.from("v_transaction_values").select(VTX_COLS)
    .order("season_year").order("transaction_id").order("team_name").range(from, to));
  return rows.map(r => ({
    ...r,
    gain_value:   Number(r.gain_value),
    loss_value:   Number(r.loss_value),
    net_value:    Number(r.net_value),
    scored_value: r.scored_value != null ? Number(r.scored_value) : null,
  }));
}

async function getAllFatx(): Promise<FaTxRow[]> {
  const rows = await fetchAll<FaTxRow>((from, to) => supabase.from("fa_transactions").select(FATX_COLS)
    .order("id").range(from, to));
  return rows.map(r => ({ ...r, item_value: Number(r.item_value) }));
}

// Photos: the transaction tables use their own spellings ("Kyle Pitts Sr."), so go by the player id first
async function getFaces(fatx: FaTxRow[]): Promise<Faces> {
  const info = await fetchAll<PlayerInfo>((from, to) => supabase.from("mv_player_summary")
    .select("player_key, player_name, position, headshot").order("player_key").range(from, to));
  const byKey = new Map(info.map((p) => [p.player_key, p]));
  const byName = new Map(info.map((p) => [p.player_name, p]));
  const faces: Faces = {};
  for (const r of fatx) {
    const p = (r.player_id ? byKey.get(r.player_id) : undefined) ?? byName.get(r.player_name);
    if (p) faces[r.player_name] = { key: p.player_key, headshot: p.headshot, position: p.position };
  }
  return faces;
}

export default async function TransactionsPage() {
  const [vtx, fatx] = await Promise.all([getAllVtx(), getAllFatx()]);
  const faces = await getFaces(fatx);
  // the id was only needed for the photos, no reason to send it to the browser
  return <TransactionDashboard vtx={vtx} fatx={fatx.map((r) => ({ ...r, player_id: null }))} faces={faces} />;
}
