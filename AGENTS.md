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
- `src/board/`: the home screen: activity cards, the player's status, the "your turn" dialog, the admin's evening
  controls, and the pure functions saying where a player is (`places.ts`)
- `src/components/`: the app shell and shared UI (`ui.tsx`)
- `src/pages/`: one component per screen
- `src/theme/`: the branding (colours, name, logo) and how it is applied
- `src/lib/`: small helpers with no screen of their own (server time, durations)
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

### Branding and colours (BLOCKER)

The admin sets the arcade's name, main colour and logo (`/api/branding`), and every screen must follow them.

- Anything that carries the arcade's identity uses the **theme tokens** from `src/index.css`: `bg-brand`,
  `text-on-brand`, `bg-brand-strong` (hover, active), `bg-brand-soft` (tinted backgrounds), `bg-brand-muted`,
  `text-brand-strong` (links), `ring-brand-muted`, `outline-brand`, `accent-brand`.
- **Never** write a fixed colour (`bg-blue-600`, `#2563eb`, an inline `style` colour) for a brand element.
  Neutral greys (Tailwind's `zinc` scale) and status colours (red for errors) are not brand colours and stay
  fixed.
- Text on a brand surface is always `text-on-brand`: its colour is chosen for contrast with the admin's colour.
- New shades are derived from `--color-brand` in `index.css` with `color-mix()`, never added as fixed values.
- The name and logo come from `useBranding()`; show them with `BrandMark`.
- To preview a colour on part of a page only, set `brandStyle(colour)` on a container.

### End-to-end tests

- They run against a real installation, which may be in use: a test **never assumes a fresh installation** and
  **puts back what it changes** (the branding as it found it, its activities switched off).
- A test never ends an evening it did not start: it refuses to run while one is running unless told otherwise
  (`ALLOW_ENDING_SESSION=1`, on a test stack).
- Wait for the screen a step needs (its heading, its region) before typing: route changes render as transitions,
  so the previous screen can still be showing.
- Use roles and labels (`getByRole('article', { name })`, `getByLabel`) rather than CSS classes, so tests follow
  what players see.

### Code style

- TypeScript strict mode; no `any`. Explicit types at module boundaries.
- Prettier formats everything (`npm run format`); `npm run format:check` must pass.
- Comments explain why, not what.

## Commands

| Command                                | What it does                                                                                                                                     |
| -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| `npm run dev`                          | Dev server on http://localhost:5173, forwarding `/api` to http://localhost:8080 (`VITE_API_TARGET` overrides)                                    |
| `npm run build`                        | Type check, then production build into `dist/`                                                                                                   |
| `npm run typecheck`                    | Type check only                                                                                                                                  |
| `npm run format` / `format:check`      | Format with Prettier / check formatting                                                                                                          |
| `npm run api:types`                    | Regenerate `src/api/schema.d.ts` from the backend at http://localhost:8080                                                                       |
| `npm run e2e`                          | Both end-to-end tests in Chromium against the running stack (`BASE_URL`, default http://localhost). Needs `npx playwright install chromium` once |
| `npm run e2e:foundation` / `e2e:queue` | One of them: login, registration and branding / the queue screens with three players and the admin                                               |

## Ready to merge

`npm run build`, `npm run format:check` and `npm run e2e` (against a stack built from the same commits) pass.
Screens are checked at phone width (390 px) as well as on a desktop.
