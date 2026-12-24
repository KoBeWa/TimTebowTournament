"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Tabs from "@/components/ui/Tabs";
import Helmet from "@/components/manager/Helmet";
import { MANAGERS, MANAGER_COLORS, MANAGER_INK } from "@/lib/constants";
import { isNegativeRecord } from "@/lib/classifications";
import { CATEGORIES, CATEGORY_NAMES, type Category } from "./categories";

export type RecordRow = { key: string; label: string; original: string; category: Category; holder: string; value: string; since: number };
type Tone = "all" | "good" | "bad";

const PAGE = 30;
const TONES = [{ key: "all", label: "Alle" }, { key: "good", label: "Ruhm" }, { key: "bad", label: "Blamage" }] as const;
const norm = (s: string) => s.toLocaleLowerCase("de").normalize("NFD").replace(/[̀-ͯ]/g, "");

export default function RecordsExplorer({ rows }: { rows: RecordRow[] }) {
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState<Category | "all">("all");
  const [holder, setHolder] = useState<string | null>(null);
  const [tone, setTone] = useState<Tone>("all");
  const [limit, setLimit] = useState(PAGE);
  const read = useRef(false);

  // The filters are read from the address once, so that going back restores the list
  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const key = p.get("key");
    if (key && rows.some((r) => r.key === key)) { window.location.replace(`/trophies/records/${key}`); return; }
    // after the first paint of the static list
    queueMicrotask(() => {
      setQuery(p.get("q") ?? "");
      const c = p.get("cat");
      if (c && (CATEGORIES as readonly string[]).includes(c)) setCat(c as Category);
      const h = p.get("holder");
      if (h && (MANAGERS as readonly string[]).includes(h)) setHolder(h);
      const t = p.get("tone");
      if (t === "good" || t === "bad") setTone(t);
      read.current = true;
    });
  }, [rows]);

  useEffect(() => {
    if (!read.current) return;
    const p = new URLSearchParams();
    if (query) p.set("q", query);
    if (cat !== "all") p.set("cat", cat);
    if (holder) p.set("holder", holder);
    if (tone !== "all") p.set("tone", tone);
    const qs = p.toString();
    window.history.replaceState(null, "", qs ? `?${qs}` : window.location.pathname);
  }, [query, cat, holder, tone]);

  const words = norm(query).split(/\s+/).filter(Boolean);
  const base = rows.filter((r) => {
    if (tone !== "all" && isNegativeRecord(r.key) !== (tone === "bad")) return false;
    const text = norm(`${r.label} ${r.original} ${r.holder} ${CATEGORY_NAMES[r.category]}`);
    return words.every((w) => text.includes(w));
  });
  const inCat = base.filter((r) => cat === "all" || r.category === cat);
  const found = inCat.filter((r) => !holder || r.holder === holder)
    .sort((a, b) => (cat === "all" ? CATEGORIES.indexOf(a.category) - CATEGORIES.indexOf(b.category) : 0));
  const counts = MANAGERS.map((m) => ({ m, n: inCat.filter((r) => r.holder === m).length }));
  const ordered = [...counts].sort((a, b) => b.n - a.n);
  const reset = () => { setQuery(""); setCat("all"); setHolder(null); setTone("all"); setLimit(PAGE); };
  const pick = (m: string) => { setHolder(holder === m ? null : m); setLimit(PAGE); };
  const shown = found.slice(0, limit);

  return (
    <div className="space-y-8">
      {/* who owns the record book: one strip, a piece per manager */}
      <section aria-label="Rekorde nach Manager">
        <div aria-hidden className="flex h-12 w-full overflow-hidden rounded-card bg-paper-3">
          {ordered.filter((c) => c.n > 0).map(({ m, n }) => (
            <button key={m} type="button" tabIndex={-1} onClick={() => pick(m)} title={`${m}: ${n}`}
              className="flex min-w-0 items-center justify-center overflow-hidden border-r-2 border-paper last:border-r-0"
              style={{ flexGrow: n, flexBasis: 0, background: MANAGER_COLORS[m], color: MANAGER_INK[m], opacity: holder && holder !== m ? 0.25 : 1 }}>
              <span className="score text-xl">{n / inCat.length > 0.08 ? n : ""}</span>
            </button>
          ))}
        </div>
        <ul className="mt-3 grid grid-cols-4 gap-2 md:grid-cols-8">
          {counts.map(({ m, n }) => (
            <li key={m}>
              <button type="button" aria-pressed={holder === m} onClick={() => pick(m)}
                className={`flex min-h-14 w-full flex-col items-center justify-center gap-0.5 rounded-card border-b-4 py-1.5 hover:bg-surface-2 ${holder === m ? "border-accent bg-surface-3" : "border-transparent"}`}>
                <Helmet id={m} size={28} />
                <span className="text-sm font-semibold leading-tight">{m} <span className="font-normal tabular-nums text-muted">{n}</span></span>
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
          <input type="search" value={query} onChange={(e) => { setQuery(e.target.value); setLimit(PAGE); }}
            placeholder="Rekord suchen, etwa Blowout oder Kicker" aria-label="Rekord suchen" className="w-full sm:w-96" />
          <Tabs size="sm" tabs={TONES} value={tone} onChange={(t) => { setTone(t); setLimit(PAGE); }} label="Ruhm oder Blamage" />
        </div>
        <Tabs size="sm" label="Kategorie" value={cat} onChange={(c) => { setCat(c); setLimit(PAGE); }}
          tabs={[{ key: "all" as const, label: "Alle", count: base.length },
            ...CATEGORIES.map((c) => ({ key: c, label: CATEGORY_NAMES[c], count: base.filter((r) => r.category === c).length }))]} />

        <p className="text-sm text-muted" role="status">
          {found.length} {found.length === 1 ? "Rekord" : "Rekorde"}{holder ? ` bei ${holder}` : ""}
          {(query || holder || cat !== "all" || tone !== "all") && <button type="button" className="more ml-4" onClick={reset}>Filter zurücksetzen</button>}
        </p>

        {found.length === 0 ? (
          <p className="border-t-2 border-ink py-8 text-muted">Dazu gibt es keinen Rekord. Versuche ein anderes Wort oder setze die Filter zurück.</p>
        ) : (
          <ul className="grid gap-x-10 border-t-2 border-ink md:grid-cols-2">
            {shown.map((r) => (
              <li key={r.key} className="border-b border-rule">
                <Link href={`/trophies/records/${r.key}`} prefetch={false} className="grid min-h-[4.5rem] grid-cols-[2.25rem_1fr_auto] items-center gap-3 py-2 hover:bg-surface-2">
                  <Helmet id={r.holder} size={34} />
                  <span className="min-w-0">
                    <span className="block font-semibold leading-snug">{r.label}</span>
                    <span className="block text-sm text-muted">{r.holder} seit {r.since}</span>
                  </span>
                  <span className={`score text-right text-2xl ${isNegativeRecord(r.key) ? "text-bad" : ""}`}>{r.value}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
        {found.length > limit && (
          <button type="button" className="btn w-full sm:w-auto" onClick={() => setLimit(limit + PAGE * 2)}>
            Mehr zeigen, noch {found.length - limit}
          </button>
        )}
      </section>
    </div>
  );
}
