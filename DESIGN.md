# Design: Das blaue Feld

The locked system. Read it before any UI work; change it on purpose, the file is the rule.

## Idea
The league is named after Tim Tebow, so the site is a painted football field in Florida blue and orange.
The field is not decoration, it is the chart: **100 yards are 100 %**. A win probability is where the ball
lies, playoff odds are yards gained, a head to head is territory. Managers have helmets, end zones and
championship stars instead of logos. Everything around the field stays quiet and flat.

There is a day game (light) and a night game (Flutlicht, dark). Both follow the same tokens; every view must
work in both.

## Tokens (`src/app/tokens.css`, all Tailwind utilities)
- Ground `paper`, sheet `paper-2`, well `paper-3`, pointer/selected `surface-2`
- Text `ink`, `ink-2`, `muted`, `faint` (`text-muted`, never opacity, for secondary text)
- Lines `rule`, `rule-2`; a section opens with `border-t-2 border-ink`
- Field `turf`, `turf-2`, `turf-deep`, `chalk`, `chalk-2`. The class `.turf` sets the ground **and**
  re-scopes ink, muted, rule, ok, bad for content on blue. `.turf-mown` adds the mown bands, `.yardlines` a line
  every 10 % (colour via `--yard-line`).
- Orange is **the line to gain**: the current selection, the cut line, the ball position, the one primary action.
  As a fill `accent` with `accent-ink` on it; as text only `signal`. Never decoration.
- `ok` / `bad` are win and loss, better and worse. `cool` is a projection. `gold`, `silver`, `bronze` are places and titles.
- `MANAGER_COLORS` / `MANAGER_INK` (text on it): helmets, end zones, banners, chart series, fills of a block that
  *belongs* to that manager. Never as text colour on the ground.

## Type
- **Anybody** (`font-display`, width axis 50 to 150 %): `.display-title` for page titles and names on the field,
  `.section-title` for section heads, `.score` for scoreboard figures (scores, key figures). Nothing else.
- **Archivo** (body, width axis 62 to 125 %): everything else. Figures in tables and text: `tabular-nums` or `.measured`.
  Dense tables on phones may use `[font-stretch:85%]`.
- There is no mono face. Sentence case everywhere; capitals only for names painted in an end zone.
- Body 16px, secondary 14px, 12px only for axis labels and table heads.

## Shared parts (use them, do not rebuild them)
- `Field`, `FieldStrip`, `Ball` (`components/field/Field.tsx`): two managers and a position 0 to 100 seen from `a`
- `Helmet` (`mono` on the manager's own colour, `flip` for the right side), `Stars` (titles), `Rafters` (banners)
- `ManagerName` (helmet + name + link; `plain` inside another link; `flip`; `size`)
- `RaceChart` + `raceLines` (places week by week), `PageHeader`, `Tabs`, `StatTile`
- `.btn`, `.btn-primary` (one per view), `.more` (underlined text link)
- `src/lib/season.ts`: `getSeasonState()`, `getFinals()`, `playoffTitle()`; number formats in `src/lib/format.ts`

## Layout
- Content sits on the open ground. A `.cell` (sheet with an edge) is for tables that scroll, forms and choices, not for
  every block; never a card in a card, never a grid of equal cards by habit. Radius 4px, no shadow, no gradient, no blur.
- Every page leads with the picture that answers its question; the full table comes after it. Pick the form from the
  subject: a draft is a board, playoffs are a bracket, a trophy room is a shelf, a season is a race.
- One lead element per page. `.turf` at most once per view as a large area (the header does not count).
- Sections: `space-y-14 sm:space-y-20`. Text blocks max 62ch. Everything left aligned; figures right aligned in tables.
- Long lists: show the part that matters, then "Mehr zeigen" or a filter. No page longer than about five screens on a phone.
- Phones first: 390px without horizontal page scroll; wide tables scroll inside `.cell overflow-x-auto` with a sticky first column,
  or hide secondary columns with `hidden md:table-cell`. Names are never cut to "Jus…".

## Behaviour
- One moment of motion: the ball drives to its spot once, on load (`Field`). Otherwise only answers to an action,
  120 to 220 ms. `prefers-reduced-motion` ends everything at once.
- Every tap target 44px on touch, visible focus, real buttons and links, tabs with arrow keys (`Tabs` does it).
- Charts: SVG with a text alternative, readable values without hover, direct labels (helmet + name) instead of a legend.
- Loading keeps the old content dimmed or shows a skeleton; an error says what failed and offers "Erneut versuchen";
  an empty view says what will appear and when.

## Words
German, sentence case, plain and short, as one friend explains it to another. No eyebrow labels above heads, no middle dots
between facts, no dashes in sentences, no arrows in links, no emoji. Links say where they lead ("Alle Rekorde").
Results are written "121,8 zu 100,4", records "10-4".

## Exports
Fonts are self-hosted in `src/app/fonts/` (SIL OFL).

## Words
One word per thing on every page: Regular Season (weeks 1 to 14), Playoffs, Finale, Champion, Sacko, Achievements and Blunders
(both together: Badges), Rekorde, Projektion (expected points), Live-Prognose (odds during a game day).

## Notes from the build
- The signs + − × come from Archivo (`unicode-range` in `layout.tsx`): Anybody draws them too small.
- `RaceChart` shows the last eight weeks on phones.
- `ManagerName` links answer in a 44 px band on touch screens without making table rows taller.
- Player names from the draft and pickup tables go through `cleanName` (`src/app/drafts/shared.ts`), record labels through `recordLabel` (`src/app/trophies/records/labels.ts`).
