# V7 React Migration Shell

## Goal

Prepare an isolated, buildable React/TypeScript frontend without changing the root GitHub Pages entry point or taking over authentication/data behavior before the server API is ready.

## Current stage

- [x] Create `frontend/` with Vite 8, React 19, and TypeScript 7.
- [x] Keep the legacy site at the repository root as the current deployment entry point.
- [x] Add the responsive workspace shell and all twelve approved theme palettes.
- [x] Persist only an allow-listed theme choice in a versioned local-storage record; use Cyber Blue for invalid, missing, blocked, or unreadable preferences.
- [x] Check text, muted-text, accent, and primary-button contrast for all palettes.
- [x] Clearly identify that the preview has no live account session and hand off to the current portal for existing features.
- [x] Run tests, lint, typecheck, and a static production build.
- [ ] Review desktop/tablet/mobile behavior in a browser. **Blocked:** local browser preview access was rejected by the computer-use URL policy and cannot be reached through an alternate browser route.

## Migration boundary

The React preview currently owns only its shell, navigation selection, and theme preference. It does not call Supabase, load the shared `app_data` row, accept credentials, or reimplement current account features. It is built as a nested static artifact so the current root page stays available. Do not publish or switch the canonical entry point until the new pages have passed browser, role, data, and feature-parity checks.

## Next sequence

1. Resolve the P0 shared-row exposure by replacing the browser read/write path with authenticated, role-scoped server contracts. First verify a recoverable backup; no production grants or RLS changes before that gate.
2. Keep the existing username login bridge and account roles. Add contract tests around the existing session, account-link, and role claims before the React app consumes them.
3. Migrate one feature route at a time, starting with public/profile and directory projections, then classroom, store/marketplace, and Arcade. Each route must use the server API, preserve current data and behavior, and pass its role-specific regression checks.
4. Add Sentry and privacy-reviewed PostHog instrumentation only after the correct projects are connected. Do not record credentials or private account fields.
5. Compare route parity, accessibility, performance, and responsive behavior before changing deployment output. Keep the old entry point available for rollback.

## Verification results

- `npm test`: 5 theme tests pass, including palette contrast, versioned persistence, corrupted input, and storage denial.
- `npm run lint`: pass.
- `npm run build`: TypeScript project check and Vite production build pass. Gzipped output: 72.53 kB JavaScript and 4.00 kB CSS.
- Browser rendering, tablet/mobile layout, real authentication, database reads/writes, and deployment are unverified.
