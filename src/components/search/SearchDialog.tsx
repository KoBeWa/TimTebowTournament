"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BookOpen, CalendarDays, Search, Trophy, X } from "lucide-react";
import { supabase } from "@/lib/supabase";
import { playerHref } from "@/lib/players";
import Helmet from "@/components/manager/Helmet";
import PlayerAvatar from "@/components/PlayerAvatar";
import { MANAGER_HITS, PAGES, duelHit, likeTerm, staticGroups, words, type Group, type Hit } from "./search";

const RECENT_KEY = "ttt-search-recent";
const DEBOUNCE = 200;
const KINDS = new Set(["page", "season", "duel", "manager", "record", "player"]);
const EXAMPLES = ["Mahomes", "simi erik", "2019", "Draft"];

function readRecent(): Hit[] {
  try {
    const list: unknown = JSON.parse(localStorage.getItem(RECENT_KEY) ?? "[]");
    if (!Array.isArray(list)) return [];
    return (list as Hit[]).filter((h) => h && KINDS.has(h.kind) && typeof h.href === "string" && h.href.startsWith("/") && typeof h.title === "string").slice(0, 5);
  } catch {
    return [];
  }
}
function writeRecent(list: Hit[]) {
  try { localStorage.setItem(RECENT_KEY, JSON.stringify(list)); } catch { /* private mode: no history */ }
}

async function queryDatabase(q: string): Promise<Group[]> {
  // Years, the filler words and very short input never name a player or a record
  const all = words(q);
  const year = all.some((t) => /^20\d\d$/.test(t));
  const terms = all.filter((t) => !/^(20\d\d|gegen|vs\.?)$/i.test(t) && !(year && /^(saison|season|tabelle|draft|drafts|gamecenter|trades|waiver)$/i.test(t)));
  if (terms.join("").length < 2) return [];
  let players = supabase.from("mv_player_summary").select("player_key, player_name, position, headshot, starts, first_season, last_season");
  let records = supabase.from("record_timeline").select("record_key, record_label, manager_id").eq("is_current", true);
  for (const t of terms) {
    players = players.ilike("player_name", likeTerm(t));
    records = records.ilike("record_label", likeTerm(t));
  }
  const [p, r] = await Promise.all([
    players.order("starter_points", { ascending: false, nullsFirst: false }).limit(6),
    records.order("record_label").limit(6),
  ]);
  const failed = p.error ?? r.error;
  if (failed) throw new Error(failed.message);
  return [
    {
      label: "Spieler",
      hits: (p.data ?? []).map((x): Hit => ({
        kind: "player", href: playerHref(x.player_key), title: x.player_name,
        sub: [x.position, x.first_season === x.last_season ? x.first_season : `${x.first_season} bis ${x.last_season}`].filter(Boolean).join(", "),
        player: { player_name: x.player_name, position: x.position, headshot: x.headshot },
      })),
    },
    {
      label: "Rekorde",
      hits: (r.data ?? []).map((x): Hit => ({
        kind: "record", href: `/trophies/records/${x.record_key}`, title: x.record_label, sub: `Hält ${x.manager_id}`, managers: [x.manager_id],
      })),
    },
  ].filter((g) => g.hits.length);
}

function Mark({ hit }: { hit: Hit }) {
  if (hit.player) return <span className="flex w-12 shrink-0 justify-center"><PlayerAvatar p={hit.player} size={40} /></span>;
  if (hit.managers) {
    return (
      <span className="flex w-12 shrink-0 items-center justify-center">
        {hit.managers.map((m, i) => <Helmet key={m} id={m} size={hit.managers!.length > 1 ? 22 : 30} flip={i === 1} />)}
      </span>
    );
  }
  const Icon = hit.kind === "season" ? CalendarDays : hit.kind === "record" ? Trophy : BookOpen;
  return <span className="flex w-12 shrink-0 items-center justify-center text-muted"><Icon size={20} aria-hidden /></span>;
}

/** Mounted only while open: a native modal dialog, so focus is trapped and Escape closes */
export default function SearchDialog({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [recent, setRecent] = useState<Hit[]>(readRecent);
  const [remote, setRemote] = useState<{ q: string; groups: Group[]; failed: boolean }>({ q: "", groups: [], failed: false });
  const [attempt, setAttempt] = useState(0);
  const [picked, setPicked] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const q = query.trim();

  const dialogRef = useCallback((el: HTMLDialogElement | null) => {
    if (el && !el.open) { el.showModal(); inputRef.current?.focus(); }
  }, []);

  // read while rendering: showModal and the input focus run before any effect
  const [opener] = useState(() => document.activeElement as HTMLElement | null);
  useEffect(() => {
    const root = document.documentElement;
    const overflow = root.style.overflow;
    root.style.overflow = "hidden";
    return () => { root.style.overflow = overflow; opener?.focus?.({ preventScroll: true }); };
  }, [opener]);

  useEffect(() => {
    if (!q) return;
    let stale = false;
    const timer = setTimeout(() => {
      queryDatabase(q).then(
        (groups) => { if (!stale) setRemote({ q, groups, failed: false }); },
        () => { if (!stale) setRemote({ q, groups: [], failed: true }); },
      );
    }, DEBOUNCE);
    // an answer that arrives after the next keystroke is dropped
    return () => { stale = true; clearTimeout(timer); };
  }, [q, attempt]);

  const loading = !!q && remote.q !== q;
  const groups = useMemo<Group[]>(() => {
    if (!q) {
      const suggestions = [PAGES.find((p) => p.href === "/gamecenter")!, PAGES.find((p) => p.href === "/playoffs")!,
        PAGES.find((p) => p.href === "/trophies/records")!, duelHit("Simi", "Erik")];
      return [
        { label: "Zuletzt geöffnet", hits: recent },
        { label: "Vorschläge", hits: suggestions.filter((s) => !recent.some((r) => r.href === s.href)) },
        { label: "Manager", hits: MANAGER_HITS },
      ].filter((g) => g.hits.length);
    }
    // old database answers stay, dimmed, until the new ones are here
    const seen = new Set<string>(); // "2026" finds the season table both as a season and as a page
    return [...staticGroups(q), ...remote.groups]
      .map((g) => ({ ...g, hits: g.hits.filter((h) => !seen.has(h.href) && !!seen.add(h.href)) }))
      .filter((g) => g.hits.length);
  }, [q, recent, remote.groups]);

  const flat = groups.flatMap((g) => g.hits);
  const active = Math.min(picked, flat.length - 1);
  const nothing = !!q && !loading && !remote.failed && flat.length === 0;

  useEffect(() => {
    document.getElementById(`suche-${active}`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  const remember = (hit: Hit) => {
    writeRecent([hit, ...recent.filter((r) => r.href !== hit.href)].slice(0, 5));
    onClose();
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (flat.length) setPicked((active + (e.key === "ArrowDown" ? 1 : -1) + flat.length) % flat.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const hit = flat[active];
      if (hit) { remember(hit); router.push(hit.href); }
    } else if (e.key === "Escape") {
      // a search field would only clear itself on the first Escape
      e.preventDefault();
      onClose();
    }
  };

  let index = -1;
  return (
    <dialog ref={dialogRef} aria-label="Suche" onClose={onClose} onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
      className="m-0 h-dvh max-h-none w-full max-w-none overflow-hidden bg-paper-2 p-0 text-ink backdrop:bg-turf-deep/70 sm:mx-auto sm:mt-[10dvh] sm:h-auto sm:max-h-[76dvh] sm:max-w-[38rem] sm:rounded-[var(--radius-card)] sm:border sm:border-rule-2">
      <div className="flex h-full flex-col sm:max-h-[76dvh]">
        <div className="turf flex shrink-0 items-center gap-2 px-3 py-3">
          <div className="relative min-w-0 flex-1">
            <Search size={18} aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-turf-deep" />
            <input ref={inputRef} type="search" role="combobox" aria-expanded={flat.length > 0} aria-controls="suche-liste" aria-autocomplete="list"
              aria-activedescendant={flat.length ? `suche-${active}` : undefined} aria-label="Seiten, Manager, Saisons, Spieler und Rekorde suchen"
              placeholder="Spieler, Manager, Saison, Rekord" autoComplete="off" autoCorrect="off" spellCheck={false} enterKeyHint="go" value={query}
              onChange={(e) => { setQuery(e.target.value); setPicked(0); }} onKeyDown={onKeyDown}
              className="h-12 w-full !border-0 !bg-white !pl-10 !text-base !text-turf-deep placeholder:!text-turf-deep/70 [&::-webkit-search-cancel-button]:hidden" />
          </div>
          <button type="button" onClick={onClose} aria-label="Suche schließen"
            className="flex size-11 shrink-0 items-center justify-center rounded-[var(--radius-pill)] hover:bg-turf-2">
            <X size={20} aria-hidden />
          </button>
        </div>

        <p aria-live="polite" className="sr-only">{q && !loading ? (flat.length === 1 ? "1 Treffer" : `${flat.length} Treffer`) : ""}</p>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)]">
          {!q && (
            <div className="flex flex-wrap items-center gap-2 px-4 pt-3 text-sm text-muted">
              <span>Zum Beispiel</span>
              {EXAMPLES.map((x) => (
                <button key={x} type="button" className="btn" onClick={() => { setQuery(x); setPicked(0); inputRef.current?.focus(); }}>{x}</button>
              ))}
            </div>
          )}

          <div id="suche-liste" role="listbox" aria-label="Treffer" className={loading ? "transition-opacity [&_[data-remote]]:opacity-60" : ""}>
            {groups.map((g) => (
              <div key={g.label} role="group" aria-label={g.label} data-remote={g.label === "Spieler" || g.label === "Rekorde" ? "" : undefined} className="px-2 pt-3">
                <div className="flex min-h-8 items-center justify-between gap-3 border-b-2 border-ink px-2">
                  <span aria-hidden className="text-sm font-bold">{g.label}</span>
                  {g.label === "Zuletzt geöffnet" && (
                    <button type="button" onClick={() => { writeRecent([]); setRecent([]); setPicked(0); inputRef.current?.focus(); }}
                      className="-my-1 min-h-11 text-sm text-muted underline underline-offset-4 hover:text-ink">Verlauf löschen</button>
                  )}
                </div>
                <div role="presentation" className={g.label === "Manager" && !q ? "grid grid-cols-4 gap-1 pt-1" : ""}>
                  {g.hits.map((hit) => {
                    const i = ++index, on = i === active;
                    const tile = g.label === "Manager" && !q;
                    return (
                      <Link key={hit.href} id={`suche-${i}`} href={hit.href} role="option" aria-selected={on} tabIndex={-1} prefetch={false}
                        onClick={() => remember(hit)} onMouseMove={() => { if (!on) setPicked(i); }}
                        className={tile
                          ? `flex min-h-16 flex-col items-center justify-center gap-1 rounded-[var(--radius-card)] text-sm font-semibold ${on ? "bg-surface-2 shadow-[inset_0_-4px_0_var(--color-accent)]" : ""}`
                          : `flex min-h-14 items-center gap-3 border-b border-rule px-2 py-2 last:border-b-0 ${on ? "bg-surface-2 shadow-[inset_4px_0_0_var(--color-accent)]" : ""}`}>
                        {tile ? <><Helmet id={hit.title} size={30} />{hit.title}</> : (
                          <>
                            <Mark hit={hit} />
                            <span className="min-w-0 flex-1">
                              <span className="block font-semibold">{hit.title}</span>
                              {hit.sub && <span className="block text-sm text-muted">{hit.sub}</span>}
                            </span>
                          </>
                        )}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>

          {loading && <p role="status" className="px-4 py-4 text-sm text-muted">Suche Spieler und Rekorde</p>}
          {!loading && !!q && remote.failed && (
            <div role="alert" className="flex flex-wrap items-center gap-3 px-4 py-4 text-sm">
              <span className="text-bad">Spieler und Rekorde konnten nicht geladen werden.</span>
              <button type="button" className="btn" onClick={() => { setRemote({ q: "", groups: [], failed: false }); setAttempt((a) => a + 1); inputRef.current?.focus(); }}>Erneut versuchen</button>
            </div>
          )}
          {nothing && (
            <div className="px-4 py-10">
              <p className="section-title">Nichts gefunden</p>
              <p className="mt-2 text-muted">Zu „{q}“ gibt es keinen Treffer. Versuch einen Nachnamen, ein Jahr ab 2015 oder zwei Manager.</p>
            </div>
          )}
          <div className="h-3" />
        </div>
      </div>
    </dialog>
  );
}
