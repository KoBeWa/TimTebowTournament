// Formatting and grading helpers shared by the draft pages
import { fmtSigned } from "@/lib/format";

export function sign(n: number) {
  return fmtSigned(n, 2);
}

/** The source data has commas where periods belong ("Jr," "T,J,") and lost some hyphens. Display only. */
export function cleanName(name: string) {
  return name.replace(/,/g, ".").replace("AmonRa", "Amon-Ra").replace("SmithNjigba", "Smith-Njigba").replace("CroskeyMerritt", "Croskey-Merritt");
}

/** A pick is good from +5, weak from -5 (the grade is measured against what the pick slot promised) */
export type Tone = "ok" | "even" | "bad";
export const toneOf = (grade: number | null): Tone => (grade === null ? "even" : grade >= 5 ? "ok" : grade <= -5 ? "bad" : "even");
export const TONE_TEXT: Record<Tone, string> = { ok: "text-ok", even: "text-ink-2", bad: "text-bad" };
export const TONE_TILE: Record<Tone, string> = { ok: "border-ok bg-ok-soft", even: "border-rule-2 bg-paper-2", bad: "border-bad bg-bad-soft" };

/** "3.02": round and place within the round */
export const pickLabel = (round: number, overall: number) => `${round}.${String(overall - (round - 1) * 8).padStart(2, "0")}`;

/** First and last part for two line tiles; a defense is "Defense" plus its nickname */
export function nameParts(name: string, position: string): [string, string] {
  const words = cleanName(name).split(" ");
  if (position === "DST") return ["Defense", words.at(-1) === "Team" ? words[0] : words.at(-1)!];
  return [words[0], words.slice(1).join(" ")];
}
