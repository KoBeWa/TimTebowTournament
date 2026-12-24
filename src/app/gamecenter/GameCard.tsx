"use client";

import { useId, useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import { FieldStrip } from "@/components/field/Field";
import ManagerName from "@/components/ui/ManagerName";
import { marginSpot, type ManagerWeekStats, type MatchupWithStats, type PreviewGame } from "@/lib/gamecenter";
import { fmtNum, fmtPctPoints, fmtSigned, fmtSignedPctPoints } from "@/lib/format";

const tone = (n: number | null) => (n === null || n === 0 ? "" : n > 0 ? "text-ok" : "text-bad");

type Row = { label: string; value: (s: ManagerWeekStats) => string; tone?: (s: ManagerWeekStats) => string };

const WEEK_ROWS: Row[] = [
  { label: "Wochenrang", value: (s) => `${s.pts_rank}.` },
  { label: "Punkteanteil", value: (s) => fmtPctPoints(s.pts_share_pct) },
  { label: "Zum eigenen Schnitt", value: (s) => fmtSignedPctPoints(s.pts_vs_team_avg_pct), tone: (s) => tone(s.pts_vs_team_avg_pct) },
  { label: "Zum Ligaschnitt", value: (s) => fmtSignedPctPoints(s.pts_vs_league_avg_pct), tone: (s) => tone(s.pts_vs_league_avg_pct) },
];
const SEASON_ROWS: Row[] = [
  { label: "Coach-Score", value: (s) => (s.coach_score !== null ? fmtNum(s.coach_score) : "offen") },
  { label: "Coach-Rang", value: (s) => (s.coach_rank !== null ? `${s.coach_rank}.` : "offen") },
  { label: "Luck", value: (s) => (s.luck !== null ? fmtSigned(s.luck) : "offen"), tone: (s) => tone(s.luck) },
];

function Details({ m }: { m: MatchupWithStats }) {
  const group = (head: string, rows: Row[]) => (
    <tbody>
      <tr><th colSpan={3} scope="colgroup" className="pb-1 pt-3 text-center text-xs">{head}</th></tr>
      {rows.map((r) => (
        <tr key={r.label} className="border-t border-rule">
          <td className={`measured w-[30%] py-1.5 ${r.tone?.(m.statsA) ?? ""}`}>{r.value(m.statsA)}</td>
          <th scope="row" className="py-1.5 text-center">{r.label}</th>
          <td className={`measured w-[30%] py-1.5 text-right ${r.tone?.(m.statsB) ?? ""}`}>{r.value(m.statsB)}</td>
        </tr>
      ))}
    </tbody>
  );
  return (
    <table className="w-full text-sm">
      <caption className="sr-only">{`Werte von ${m.manager_a} (links) und ${m.manager_b} (rechts)`}</caption>
      {group("Diese Woche", WEEK_ROWS)}
      {group(`Saison ${m.season_year}`, SEASON_ROWS)}
    </table>
  );
}

function TeamRow({ id, value, lead, sub }: { id: string; value: string; lead: boolean; sub?: string }) {
  return (
    <span className="flex items-center justify-between gap-3">
      <span className="flex min-w-0 flex-col">
        <ManagerName id={id} plain size={34} className={`gap-3 text-xl ${lead ? "font-bold" : "text-muted"}`} />
        {sub && <span className="text-sm text-muted">{sub}</span>}
      </span>
      <span className={`score shrink-0 text-4xl sm:text-5xl ${lead ? "" : "text-muted"}`}>{value}</span>
    </span>
  );
}

const CARD = "flex min-w-0 flex-col border-t-2 border-ink pt-3";
const LINK = "mt-2 block space-y-2 py-1 hover:bg-surface-2";

export function GameCard({ m }: { m: MatchupWithStats }) {
  const [open, setOpen] = useState(false);
  const panel = useId();
  const diff = m.score_a - m.score_b;
  const winner = diff > 0 ? m.manager_a : diff < 0 ? m.manager_b : null;
  const verdict = winner ? `${winner} gewinnt um ${fmtNum(Math.abs(diff), Math.abs(diff) < 0.1 ? 2 : 1)} Punkte` : "Unentschieden";
  const href = `/gamecenter/${m.season_year}/${m.week}?a=${m.manager_a}&b=${m.manager_b}`;
  return (
    <article className={CARD}>
      {m.title && <h2 className="section-title">{m.title}</h2>}
      <Link href={href} className={LINK} aria-label={`${m.manager_a} ${fmtNum(m.score_a)} zu ${fmtNum(m.score_b)} ${m.manager_b}, zum Spiel`}>
        <TeamRow id={m.manager_a} value={fmtNum(m.score_a)} lead={diff >= 0} />
        <TeamRow id={m.manager_b} value={fmtNum(m.score_b)} lead={diff <= 0} />
        <FieldStrip a={m.manager_a} b={m.manager_b} pos={marginSpot(m.score_a, m.score_b)} label={verdict} className="h-9" />
      </Link>
      <p className="mt-1 text-sm text-muted">{verdict}</p>
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <Link href={href} className="more">Aufstellungen und Verlauf</Link>
        <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-controls={panel}
          className="flex min-h-11 items-center gap-1 text-sm font-semibold text-muted hover:text-ink">
          {open ? "Weniger" : "Details"}
          <ChevronDown size={16} aria-hidden className={open ? "rotate-180" : ""} />
        </button>
      </div>
      <div id={panel} hidden={!open}>{open && <Details m={m} />}</div>
    </article>
  );
}

export function PreviewCard({ p }: { p: PreviewGame }) {
  const pos = Math.round(p.win_prob_a * 100);
  const label = `Siegchance: ${p.manager_a} ${pos} Prozent, ${p.manager_b} ${100 - pos} Prozent`;
  return (
    <article className={CARD}>
      {p.title && <h2 className="section-title">{p.title}</h2>}
      <div className="mt-3 space-y-2">
        <TeamRow id={p.manager_a} value={`${pos} %`} lead={pos >= 50} sub={`${fmtNum(p.proj_a)} erwartete Punkte`} />
        <TeamRow id={p.manager_b} value={`${100 - pos} %`} lead={pos <= 50} sub={`${fmtNum(p.proj_b)} erwartete Punkte`} />
        <FieldStrip a={p.manager_a} b={p.manager_b} pos={pos} label={label} className="h-9" />
      </div>
      <Link href={`/h2h?a=${p.manager_a}&b=${p.manager_b}`} className="more mt-1 self-start">Alle Duelle der beiden</Link>
    </article>
  );
}
