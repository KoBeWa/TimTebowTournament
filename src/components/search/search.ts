import { CURRENT_SEASON, MANAGERS, NAV_GROUPS, SEASONS } from "@/lib/constants";

// Everything the search can answer without a request, plus the text helpers for the two database queries

export type Kind = "page" | "season" | "duel" | "manager" | "record" | "player";
export type Hit = {
  kind: Kind;
  href: string;
  title: string;
  sub?: string;
  /** manager(s) whose helmet stands in front */
  managers?: string[];
  player?: { player_name: string; position: string | null; headshot: string | null };
};
export type Group = { label: string; hits: Hit[] };

export const fold = (s: string) => s.toLowerCase().replace(/ß/g, "ss").normalize("NFD").replace(/[̀-ͯ]/g, "");

export const words = (q: string) => q.trim().split(/[\s,]+/).filter(Boolean);

/** `%` and `_` are wildcards for ilike, `\` escapes them; PostgREST also reads `*` as `%` */
export const likeTerm = (word: string) => `%${word.replace(/’/g, "'").replace(/\*/g, "").replace(/[\\%_]/g, "\\$&")}%`;

type Page = Hit & { keys: string };
const page = (href: string, title: string, sub: string, extra = ""): Page =>
  ({ kind: "page", href, title, sub, keys: fold(`${title} ${sub} ${extra}`) });

const EXTRA_WORDS: Record<string, string> = {
  "/gamecenter": "spiele ergebnisse aufstellung matchup woche",
  "/playoffs": "odds chancen szenarien",
  "/history": "geschichte ewige tabelle champions meister",
  "/trophies": "pokale titel erfolge",
  "/players": "spielerliste",
  "/drafts": "picks",
  "/transactions": "waiver trades zugaenge",
  "/h2h": "vergleich duell gegen",
  "/playoff-challenge": "nfl tippspiel",
  "/rueckblick": "wrapped saison karten",
};

export const PAGES: Page[] = [
  page("/", "Startseite", "Die laufende Woche", "start home"),
  ...NAV_GROUPS.flatMap((g) => g.links.filter((l) => !l.href.startsWith("/manager/"))
    .map((l) => page(l.href, l.label, l.desc ?? g.label, `${g.label} ${EXTRA_WORDS[l.href] ?? ""}`))),
  page("/trophies/records", "Alle Rekorde", "Wer welchen Rekord der Liga hält", "record bestmarken"),
];

const managerHit = (m: string): Hit => ({ kind: "manager", href: `/manager/${m}`, title: m, sub: "Profil", managers: [m] });
export const MANAGER_HITS = MANAGERS.map(managerHit);
export const duelHit = (a: string, b: string): Hit =>
  ({ kind: "duel", href: `/h2h?a=${a}&b=${b}`, title: `${a} gegen ${b}`, sub: "Alle Duelle der beiden", managers: [a, b] });

type SeasonKind = { words: string[]; hit: (y: number) => Hit | null };
const season = (href: string, title: string, sub: string): Hit => ({ kind: "season", href, title, sub });
const SEASON_KINDS: SeasonKind[] = [
  { words: ["saison", "season", "tabelle", "history"], hit: (y) => season(`/history/${y}`, `Saison ${y}`, "Tabelle und Playoffs") },
  { words: ["draft", "drafts"], hit: (y) => season(`/drafts/${y}`, `Draft ${y}`, "Alle Picks") },
  { words: ["gamecenter", "spiele", "woche"], hit: (y) => season(`/gamecenter/${y}`, `Gamecenter ${y}`, "Jede Woche, jedes Spiel") },
  // the waiver wire of the running season is written after it ends
  { words: ["transactions", "transaktionen", "trades", "waiver"], hit: (y) => (y < CURRENT_SEASON ? season(`/transactions/${y}`, `Transactions ${y}`, "Waiver und Trades") : null) },
];

function seasonHits(tokens: string[]): Hit[] {
  const year = tokens.find((t) => /^20\d{0,2}$/.test(t) && t.length >= 3);
  if (!year) return [];
  const years = SEASONS.filter((y) => String(y).startsWith(year)).reverse();
  const rest = tokens.filter((t) => t !== year);
  const named = SEASON_KINDS.filter((k) => rest.some((t) => t.length >= 3 && k.words.some((w) => w.startsWith(t))));
  if (rest.length && !named.length) return [];
  const kinds = named.length ? named : year.length === 4 ? SEASON_KINDS : SEASON_KINDS.slice(0, 1);
  return years.flatMap((y) => kinds.flatMap((k) => k.hit(y) ?? [])).slice(0, 8);
}

const FILLER = new Set(["gegen", "vs", "vs.", "und", "-", "h2h"]);

/** Duels, managers, seasons and pages for what is typed: no request needed */
export function staticGroups(q: string): Group[] {
  const tokens = words(fold(q));
  if (!tokens.length) return [];
  const names = tokens.filter((t) => !FILLER.has(t));
  const matches = names.map((t) => MANAGERS.filter((m) => fold(m).startsWith(t)));
  const allManagers = names.length > 0 && matches.every((m) => m.length > 0);
  const found = allManagers ? [...new Set(matches.flat())] : [];

  let duels: Hit[] = [];
  if (allManagers && names.length === 2) {
    duels = matches[0].flatMap((a) => matches[1].filter((b) => b !== a).map((b) => duelHit(a, b))).slice(0, 4);
  } else if (found.length === 1 && (tokens.some((t) => FILLER.has(t)) || names[0].length >= 3)) {
    duels = MANAGERS.filter((m) => m !== found[0]).map((m) => duelHit(found[0], m));
  }

  const pages = PAGES.filter((p) => tokens.every((t) => p.keys.split(/[\s-]+/).some((w) => w.startsWith(t)))).slice(0, 6);
  const trophies = found.length === 1
    ? [{ kind: "manager", href: `/trophies/${found[0]}`, title: `Trophäen von ${found[0]}`, sub: "Titel und Rekorde", managers: [found[0]] } satisfies Hit]
    : [];

  const groups: Group[] = [
    { label: "Duelle", hits: duels },
    { label: "Manager", hits: [...found.map(managerHit), ...trophies] },
    { label: "Saisons", hits: seasonHits(tokens) },
    { label: "Seiten", hits: pages },
  ];
  // Someone who typed one name wants the profile first, two names the duel
  if (found.length === 1 && names.length === 1) [groups[0], groups[1]] = [groups[1], groups[0]];
  return groups.filter((g) => g.hits.length);
}
