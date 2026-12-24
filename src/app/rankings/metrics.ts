import { fmtNum, fmtPctPoints, fmtSigned } from "@/lib/format";

export type RankingRow = {
  manager_id: string;
  avg_draft: number;
  avg_manager_pct: number;
  avg_coach: number;
  avg_sos: number;
  total_luck: number;
  top_score_pct: number;
  current_records: number;
  achievements: number;
  avg_points_share: number;
  avg_pf_season: number;
};

export type MetricKey = keyof Omit<RankingRow, "manager_id">;

export type Metric = {
  key: MetricKey;
  label: string;
  hint: string;
  /** what the two ends of the scale mean; the right end is where the value is highest */
  ends: [string, string];
  /** false where a high value is neither good nor bad */
  quality: boolean;
  format: (v: number) => string;
};

export const METRICS: Metric[] = [
  { key: "avg_pf_season", label: "Punkte je Saison", hint: "Punkte in der Regular Season, im Schnitt je Saison.", ends: ["wenig", "viel"], quality: true, format: (v) => fmtNum(v) },
  { key: "avg_draft", label: "Draft", hint: "Die Note im Schnitt über alle Picks, wie bei den Drafts.", ends: ["schwach", "stark"], quality: true, format: (v) => fmtSigned(v, 2) },
  { key: "avg_manager_pct", label: "Manager-Score", hint: "So viel von den möglichen Punkten stand wirklich in der Aufstellung.", ends: ["schwach", "stark"], quality: true, format: (v) => fmtPctPoints(v, 2) },
  { key: "avg_coach", label: "Coach", hint: "Aufstellung zu 60 % und Waiver zu 40 %, je Saison von 0 bis 100.", ends: ["schwach", "stark"], quality: true, format: (v) => fmtNum(v) },
  { key: "avg_points_share", label: "Punkteanteil", hint: "Anteil an allen Punkten der Liga, im Schnitt je Saison.", ends: ["klein", "groß"], quality: true, format: (v) => fmtPctPoints(v, 2) },
  { key: "top_score_pct", label: "Top Score %", hint: "Wie oft eines der zwei besten Ergebnisse der Woche.", ends: ["selten", "oft"], quality: true, format: (v) => fmtPctPoints(v) },
  { key: "total_luck", label: "Glück", hint: "Siege mehr oder weniger, als All Play erwarten ließ.", ends: ["Pech", "Glück"], quality: false, format: (v) => fmtSigned(v, 2) },
  { key: "avg_sos", label: "Gegner (SOS)", hint: "So viele Punkte machten die Gegner im Schnitt.", ends: ["leichte Gegner", "schwere Gegner"], quality: false, format: (v) => fmtNum(v, 2) },
  { key: "current_records", label: "Rekorde", hint: "Ligarekorde, die gerade bei ihm liegen.", ends: ["wenige", "viele"], quality: true, format: (v) => String(v) },
  { key: "achievements", label: "Achievements", hint: "Alle gesammelten Achievements.", ends: ["wenige", "viele"], quality: true, format: (v) => String(v) },
];
