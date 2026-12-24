// What the page knows about each achievement: its drawing and how to read its value.
import type { IconName } from "./icons";

const ICONS: Record<string, IconName> = {
  champion: "cup", runner_up: "medal", third_place: "medal",
  season_title: "crown", season_points_title: "flame", season_allplay_title: "shield", triple_crown: "crown", grand_slam: "crown",
  back_to_back_champ: "cup", phoenix_award: "flame", draft_king: "target", optimus_prime: "clipboard", heavyweight_champion: "shield",
  cupcake_champion: "cup", fortune_favored: "dice", against_the_odds: "dice", silverback_to_back: "medal",
  lady_luck: "dice", cursed: "dice", diamond_season: "gem", gold_season: "star", silver_season: "star", bronze_season: "star",
  iron_season: "scale", wood_season: "scale", clay_season: "scale", average_joe: "scale", even_steven: "scale",
  peak_performance: "flame", massacre: "bolt", firing_squad: "bolt", double_up: "bolt", bully: "bolt",
  thread_the_needle: "target", small_victory: "target", micro_victory: "target", heartbreaker: "dove",
  the_shootout: "flame", the_general: "clipboard", the_tactician: "clipboard", the_mascot: "clipboard", the_mastermind: "target",
  top_draft_pick: "star", the_cupcake: "shield", the_gauntlet: "shield", season_high_scores_5: "flame",
  top_half_75pct: "shield", top_half_100pct: "shield", winning_record_streak: "shield",
};

export function achievementIcon(key: string, blunder: boolean): IconName {
  if (ICONS[key]) return ICONS[key];
  if (blunder) return "trash";
  return key.endsWith("_draft") ? "target" : "star";
}

const de = (n: number, digits = 2) => n.toLocaleString("de-DE", { maximumFractionDigits: digits });
const points = (n: number) => `${de(n)} Punkte`;
const signed = (n: number) => `${n > 0 ? "+" : ""}${de(n)}`;

const FORMATS: Record<string, (n: number) => string> = {
  season_points_title: points, peak_performance: points, the_shootout: points, the_dud_bowl: points, spoiled_goods: points, true_lowlight: points,
  massacre: (n) => `${points(n)} Abstand`, the_bye_week: (n) => `${points(n)} Abstand`,
  heartbreaker: (n) => `${points(n)} Abstand`, thread_the_needle: (n) => `${points(n)} Abstand`,
  micro_victory: (n) => `${points(n)} Abstand`, micro_defeat: (n) => `${points(n)} Abstand`,
  small_victory: (n) => `${points(n)} Abstand`, small_defeat: (n) => `${points(n)} Abstand`,
  season_allplay_title: (n) => `${de(n * 100, 0)} % All-Play`, average_joe: (n) => `${de(n * 100, 0)} % All-Play`,
  firing_squad: (n) => `${de(n)} % der Punkte`,
  double_up: (n) => `${de(n)}-mal so viel`, doubled_up: (n) => `${de(n * 100, 0)} % davon`,
  bully: (n) => `${de(n, 0)} Siege`, bullied: (n) => `${de(n, 0)} Niederlagen`,
  lady_luck: (n) => `${signed(n)} Siege Glück`, cursed: (n) => `${signed(n)} Siege Glück`,
  fortune_favored: (n) => `${signed(n)} Siege Glück`, against_the_odds: (n) => `${signed(n)} Siege Glück`,
  top_half_75pct: (n) => `${de(n)} % der Wochen`, top_half_100pct: (n) => `${de(n)} % der Wochen`, bottom_half_75pct: (n) => `${de(n)} % der Wochen`,
  the_cupcake: (n) => `${de(n)} Gegnerschnitt`, the_gauntlet: (n) => `${de(n)} Gegnerschnitt`,
  cupcake_champion: (n) => `${de(n)} Gegnerschnitt`, heavyweight_champion: (n) => `${de(n)} Gegnerschnitt`,
  season_high_scores_5: (n) => `${de(n, 0)} Wochenbestwerte`, winning_record_streak: (n) => `${de(n, 0)} Saisons in Folge`,
  even_steven: (n) => `${de(n)} Punkte Differenz`,
};

export function achievementValue(key: string, raw: string): string {
  const n = Number(raw);
  if (!Number.isFinite(n)) return raw;
  return FORMATS[key]?.(n) ?? de(n);
}

export function achievementText(key: string, description: string): string {
  // The stored sentence names six seasons, but shorter runs are awarded too
  if (key === "winning_record_streak") return "Mehrere Saisons in Folge mit positiver Bilanz abgeschlossen.";
  return description.replace(/\s+[—–]\s+/g, ", ").replace(" (Grade4)", "").replace("0–100", "0 bis 100");
}
