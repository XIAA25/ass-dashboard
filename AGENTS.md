# ass-dashboard

## Instruction priority

Follow explicit user instructions first, then this AGENTS.md, then relevant skills and global defaults. Keep
non-conflicting rules and platform/tool constraints.

Frontend of **the ASS** (Arcade Scheduling System). A single-page app that players open on their phones and the
admin on any screen. It talks to the backend ([ass-orchestrator](https://github.com/XIAA25/ass-orchestrator))
only through its HTTP API, served from the same origin (`/api`).

## Ownership first

This project exists because the previous version was vibe coded and its owner could not maintain it. Every change
must be explainable line by line. Propose the approach before implementing non-trivial work. Work in small,
independently testable increments. Product specs, the glossary and open questions live in the stack repository
(`../docs/` when checked out inside `arcade-scheduling-system`): read the feature's spec before building it, and
use the glossary's terms in code and on screen.

## Stack

React 19 + TypeScript + Vite + Tailwind CSS 4 + TanStack Query 5 + React Router, Node 22 or newer. The stack
follows the reference project's dashboards. Read versions from `package.json`.

## Structure

- `src/main.tsx`, `src/App.tsx`: entry and routes
- `src/api/`: the HTTP layer and one file per backend area (`auth.ts`, `branding.ts`, ...)
- `src/auth/`: the login gate and admin-only routes
- `src/board/`: the home screen: activity rows, the player's status, the "your turn" popup, the admin's evening
  controls, and the pure functions saying where a player is (`places.ts`)
- `src/achievements/`: how an achievement is worded, and how a player's list is sorted
- `src/gacha/`: the gacha's chances as people read and type them, how long a pull's build-up is, how its
  capsule is drawn, what its recap holds, how many items a rarity should have, searching and sorting a collection,
  gifts with the notice about them, and pictures from the web for a new item
- `src/dinner/`: the dinner poll: voting, ordering, the order list, the admin's restaurants
- `src/components/`: the app shell; `src/components/ui/`: the component set of DESIGN.md
- `src/pages/`: one component per screen, with the popups only that screen opens; `src/pages/settings/`: the tabs of the
  admin's settings
- `src/theme/`: the branding (colours, name, logo) and each player's theme (light, dark, device), and how they
  are applied
- `src/lib/`: small helpers with no screen of their own (server time, durations, waiting until typing stops)
- `e2e/`: end-to-end tests in a real browser against the running stack

## Rules

### API

- **Types come from the backend.** `npm run api:types` regenerates `src/api/schema.d.ts` from the running
  backend's OpenAPI document. Never edit that file by hand. Expose the types a screen uses through
  `src/api/types.ts`, making always-present fields required there (see `AllRequired`); a field the backend can
  leave empty keeps `| null`.
- **The request code is hand-written** (`src/api/client.ts`): relative `/api` URLs, cookies sent by the browser,
  one refresh-and-retry on 401. Do not add a generated or third-party HTTP client.
- **Server state lives in TanStack Query**, never copied into component state. A mutation's response replaces
  the cached data (`setQueryData`) or invalidates it.
- **Error wording is central**: show `toUserMessage(error)` (`src/api/errors.ts`). The backend's `detail` is
  written for players.
- **Timers use the server's time** (`now` in the board and queue views), never the device's clock alone.
- **Hiding a button is comfort, not security**: the backend checks every permission again.

### Design system (BLOCKER)

**[DESIGN.md](DESIGN.md) is the design reference**: principles, tokens, components, layout, words. A screen that
needs something it does not describe extends DESIGN.md first, then the code.

- Build screens from `src/components/ui/` only; do not restyle a component from the outside. Every page starts with
  `Page`, and its parts are `Section`s.
- Light and flat: sections are set apart by space, lines are only for the rows of a list, at most one outlined button per
  screen or popup and never a filled one, font weights 400 and 500 only. Go through the checklist in DESIGN.md before
  adding something to a screen, and read its "Never" list.
- Colours only through the tokens of `src/index.css`: neutrals (`bg`, `surface`, `surface-2`, `border`,
  `border-strong`, `outline`, `fg`, `fg-muted`, `fg-subtle`), brand (`primary`, `on-primary`, `primary-hover`,
  `primary-soft`, `primary-ink`, and the same for `secondary`), status (`success`, `warning`, `danger` and their
  `-soft`). **Never** a fixed colour (`bg-blue-600`, `#2563eb`, an inline `style` colour).
- `primary` is for what a player can add, join or choose, `secondary` for information (DESIGN.md, principle 8).
- Text on a brand surface is `text-on-primary` / `text-on-secondary` (chosen for contrast). Brand colours used
  as text on a surface are `text-primary-ink` / `text-secondary-ink`.
- New shades are derived in `index.css` with `color-mix()` from the raw variables, never added as fixed values.
- Both themes must work: check new screens in light and dark. A container can preview other colours or another
  theme with `brandVariables(...)` and `data-theme` (the branding page does).
- The name and logo come from `useBranding()`; show them with `BrandMark`.

### End-to-end tests

- Prefer the **test stack** (`e2e/compose.e2e.yml` in the stack repository: dashboard on port 8081), started with
  `docker compose -p ass-e2e -f docker-compose.yml -f e2e/compose.e2e.yml up --build -d` from the stack root,
  then `BASE_URL=http://localhost:8081 npm run e2e`. It has its own database: nothing in use is touched.
- On a real installation, which may be in use, a test **never assumes a fresh installation** and **puts back
  what it changes** (the branding as it found it, its activities switched off).
- A test never ends an evening it did not start: it refuses to run while one is running unless told otherwise
  (`ALLOW_ENDING_SESSION=1`, on a test stack).
- The dinner test starts a poll, which messages players on Discord: it refuses http://localhost outside CI
  (`ALLOW_DINNER_POLL=1` overrides).
- Wait for the screen a step needs (its heading, its region) before typing: route changes render as transitions,
  so the previous screen can still be showing.
- Use roles and labels (`getByRole('article', { name })`, `getByLabel`) rather than CSS classes, so tests follow
  what players see.

### Code style

- TypeScript strict mode; no `any`. Explicit types at module boundaries.
- Sums that a browser test can't check exactly have a unit test beside them (`*.test.mjs`), run by Node itself: no test
  library. A file it tests imports with the `.ts` extension.
- Prettier formats everything (`npm run format`); `npm run format:check` must pass.
- Comments explain why, not what.

## Commands

| Command                                                                                                                                                                                                                                                                                                                                                                                                                                                       | What it does                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run dev`                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Dev server on http://localhost:5173, forwarding `/api` to http://localhost:8080 (`VITE_API_TARGET` overrides)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `npm run build`                                                                                                                                                                                                                                                                                                                                                                                                                                               | Type check, then production build into `dist/`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `npm run typecheck`                                                                                                                                                                                                                                                                                                                                                                                                                                           | Type check only                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `npm test`                                                                                                                                                                                                                                                                                                                                                                                                                                                    | The unit tests, with Node's own test runner                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `npm run format` / `format:check`                                                                                                                                                                                                                                                                                                                                                                                                                             | Format with Prettier / check formatting                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `npm run api:types`                                                                                                                                                                                                                                                                                                                                                                                                                                           | Regenerate `src/api/schema.d.ts` from the backend at http://localhost:8080                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `npm run e2e`                                                                                                                                                                                                                                                                                                                                                                                                                                                 | Every end-to-end test in Chromium against the running stack (`BASE_URL`, default http://localhost). Needs `npx playwright install chromium` once                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `npm run e2e:foundation` / `e2e:activities` / `e2e:achievements` / `e2e:unlocks` / `e2e:prestige` / `e2e:leaderboard` / `e2e:given` / `e2e:unlock-notice` / `e2e:coins` / `e2e:items` / `e2e:pulls` / `e2e:creations` / `e2e:gifts` / `e2e:queue` / `e2e:admin-queue` / `e2e:activity-order` / `e2e:discord` / `e2e:meta-game` / `e2e:join` / `e2e:backup` / `e2e:passwords` / `e2e:ban` / `e2e:dinner` / `e2e:long-queue` / `e2e:navigation` / `e2e:sorting` | One of them: login, registration, branding and settings / the Activities page / the admin's achievements / unlocking them and the player's page / prestiging and its settings / the leaderboards, other players' pages, secret achievements and hidden items / achievements the admin gives by hand / the notice about new unlocks / what cycles pay, giving coins and the admin pages in the sidebar / the admin's items and rarities, and what the board says an activity pays / pulling, the collection, waiting creations and the gacha settings / the page that creates items from them, and their author / what the admin gives players, and the notice about it / the queue screens with three players and the admin / the admin's actions on players / a player's own order / turning Discord messages on and off / switching the meta-game on and off / the QR code that opens the dashboard, scanned from a screenshot / downloading a backup / changing and resetting a password / banning and unbanning a player / the dinner poll / the one line of a row with twelve people waiting / the sidebar, the bottom bar, the Account page and the settings' tabs / sorting each section of the achievements |

## Ready to merge

`npm run build`, `npm test`, `npm run format:check` and `npm run e2e` (against a stack built from the same commits) pass.
Screens are checked at phone width (390 px) and on a desktop, in the light and the dark theme.
