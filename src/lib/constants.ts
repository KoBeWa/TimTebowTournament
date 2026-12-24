export const LEAGUE_NAME = "Tim Tebow Tournament";
export const LEAGUE_FOUNDED = 2015;
export const CURRENT_SEASON = 2026;
 
export const MANAGERS = [
  "Benni",
  "Erik",
  "Juschka",
  "Kessi",
  "Marv",
  "Ritz",
  "Simi",
  "Tommy",
] as const;
 
export type ManagerId = (typeof MANAGERS)[number];
 
// The mock draft runs in the weeks before the NFL draft (late April). Outside that window the
// page shows a short notice and the game is hidden from the navigation. To reopen it, see
// "Mock draft" in AGENTS.md.
export const MOCK_DRAFT_OPEN = false;

export const SEASONS = Array.from(
  { length: CURRENT_SEASON - LEAGUE_FOUNDED + 1 },
  (_, i) => LEAGUE_FOUNDED + i
);
 
// One fixed colour per manager: helmet, end zone and chart series. `ink` is the text colour on top of it.
export const MANAGER_COLORS: Record<string, string> = {
  Benni: "#2f86ff", Erik: "#f07a13", Juschka: "#0fa9a4", Kessi: "#e6b000",
  Marv: "#e0479e", Ritz: "#3f9a24", Simi: "#8a63f0", Tommy: "#d8353b",
};
export const MANAGER_INK: Record<string, string> = {
  Benni: "#0a1238", Erik: "#0a1238", Juschka: "#0a1238", Kessi: "#0a1238",
  Marv: "#0a1238", Ritz: "#0a1238", Simi: "#ffffff", Tommy: "#ffffff",
};

export type NavIconName =
  | "home" | "tv" | "table" | "history" | "ranking" | "award" | "target" | "swords" | "players" | "draft" | "moves" | "odds" | "live" | "projection" | "challenge" | "review";
export type NavLink = { label: string; href: string; desc?: string; icon?: NavIconName };
export type NavGroup = { label: string; icon: "calendar" | "trophy" | "users" | "shirt"; links: NavLink[] };

// Navigation: four groups by what you are looking for
export const NAV_GROUPS: NavGroup[] = [
  {
    label: "Saison",
    icon: "calendar",
    links: [
      { label: "Gamecenter", href: "/gamecenter", icon: "tv", desc: "Matchups und Lineups jeder Woche" },
      { label: "Playoff-Chancen", href: "/playoffs", icon: "odds", desc: "Chancen und Path to Playoffs" },
      { label: "Live-Prognose", href: "/playoffs/live", icon: "live", desc: "Playoff-Chancen während des Spieltags" },
      { label: `Tabelle ${CURRENT_SEASON}`, href: `/history/${CURRENT_SEASON}`, icon: "table", desc: "Standings und Playoffs" },
      { label: "Rückblick", href: "/rueckblick", icon: "review", desc: "Deine Saison in acht Karten" },
      { label: "Playoff-Challenge", href: "/playoff-challenge", icon: "challenge", desc: "NFL-Playoffs mit eigenem Team" },
    ],
  },
  {
    label: "Liga",
    icon: "trophy",
    links: [
      { label: "History", href: "/history", icon: "history", desc: "Ewige Tabelle und alle Seasons" },
      { label: "Rankings", href: "/rankings", icon: "ranking", desc: "Wer draftet, managt und coacht am besten" },
      { label: "Projektionen", href: "/projections", icon: "projection", desc: "Wer die Projektion schlägt" },
      { label: "Trophy Room", href: "/trophies", icon: "award", desc: "Rekorde und Achievements" },
      ...(MOCK_DRAFT_OPEN ? [{ label: "Mock Draft", href: "/mock-draft", icon: "target" as const, desc: "Den NFL Draft tippen" }] : []),
    ],
  },
  {
    label: "Spieler",
    icon: "shirt",
    links: [
      { label: "Spieler", href: "/players", icon: "players", desc: "Alle Spieler und ihre Historie" },
      { label: "Drafts", href: "/drafts", icon: "draft", desc: "Beste und schlechteste Picks" },
      { label: "Transactions", href: "/transactions", icon: "moves", desc: "Waiver und Trades" },
    ],
  },
  {
    label: "Manager",
    icon: "users",
    links: [
      { label: "Head to Head", href: "/h2h", icon: "swords", desc: "Direkter Vergleich zweier Manager" },
      ...MANAGERS.map((m) => ({ label: m, href: `/manager/${m}` })),
    ],
  },
];
