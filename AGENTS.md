<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

# Working on this project

## Delegate to cheaper agents
The lead model plans, decides and reviews. Hand the rest to the agents in `.claude/agents/`:
- `ttt-expert` (mid-size model): ask it how the project, the sync or the database works instead of
  reading the code yourself. It answers with a summary and file references.
- `ttt-helper` (small model): mechanical edits, searches, running type check and lint, summarising
  logs and diffs.
Research across many files, audits and page-by-page rewrites also go to a mid-size model agent with
a written brief. Keep design decisions, anything touching the production database, and the final
review of a change with the lead model.

## Design system
`DESIGN.md` is the locked system ("Das blaue Feld"). Read it before any UI work. In short:
- The football field is the chart: 100 yards are 100 %. Use `Field` and `FieldStrip`, `Helmet`, `Stars`, `Rafters`, `RaceChart`.
- Tokens only (`src/app/tokens.css`), no hex values in pages; every view works by day and by night (`data-theme` on `<html>`).
- `.display-title`, `.section-title`, `.score` are Anybody; everything else is Archivo with tabular figures. No mono face.
- Orange (`accent`, as text `signal`) marks the selection, the cut line, the ball and the one primary action.
- Every page uses `PageHeader` (the home page is the exception), every tab or segmented control `Tabs`, manager names `ManagerName`.
- Content on the open ground; `.cell` only for tables that scroll, forms and choices.
- Navigation groups live in `NAV_GROUPS` (`src/lib/constants.ts`): a blue header with four sections, the pages of the current
  section in the row below it, on phones a tab bar with sheets.
- Every control is at least 44px tall on touch screens. Every action answers at once.
- German, sentence case, plain words. No eyebrows, no dashes in sentences, no emoji.

## Mock draft
The game runs before the NFL draft in late April and is closed the rest of the year
(`MOCK_DRAFT_OPEN = false` in `src/lib/constants.ts`: the page shows a notice and the navigation
hides it). The game lives in `src/app/mock-draft/MockDraftPage.tsx` and `MockDraftApp.tsx`.
To reopen it for a new year:
1. Load the new draft order, results table, team needs and prospects. The page reads
   `nfl_draft_order_2026`, `nfl_draft_results_2026` and `mock_drafts.draft_year = 2026`; switch these
   to the new year in `MockDraftPage.tsx`.
2. Writes from the browser are switched off in the database while the game is closed (anon has
   only SELECT on `mock_drafts` and `mock_draft_picks`). Reopening needs write access again; do it
   per mock draft (for example a secret edit token per mock, checked in an RPC function), not with
   an open `ALL ... USING (true)` policy, so nobody can overwrite someone else's mock.
3. Set `MOCK_DRAFT_OPEN = true` and add `export const dynamic = "force-dynamic";` to
   `src/app/mock-draft/page.tsx`. The page still uses the older styling; bring it to `DESIGN.md`
   when reopening.
