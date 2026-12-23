# Futuristic Digital Ecosystem Design

**Status:** Approved for implementation under V7 (2026-12-23). The user explicitly approved securing the current site first, then migrating features one at a time into Vite/TypeScript/React. Routine design review is not a blocking step.

## Intent

Turn the current Faraday Tech portal into a secure, polished learning and activities platform where students and staff can learn, play, compete, and use virtual trading and auction simulations. Keep existing accounts, records, site features, Game Points, FARADS conversion, leaderboards, and role-specific workflows. Improve the system in reviewable stages and verify behavior before each release.

## Goals

- Close the current public access and whole-document write paths without exposing service credentials or losing data.
- Build a reusable design system and a futuristic sci-fi interface that remains readable, accessible, responsive, and configurable.
- Introduce a modern, modular Vite + TypeScript + React application and migrate one feature area at a time while the existing site remains available.
- Make Arcade results, Game Points, FARADS conversion, trading, auctions, and activity completion authoritative and transactional on the server.
- Preserve existing features until an equivalent replacement has passed role-based regression checks.
- Use Sentry, GitHub, Supabase, Vercel, Figma, Linear, PostHog, and Context7 where their project connections and callable tools are available.

## Non-goals

- No one-shot rewrite or production cutover before feature parity and review.
- No real-money trading; trading prices and balances are virtual and clearly labelled simulated.
- No destructive migration, account deletion, auth architecture change, or role change in this design.
- No use of frontend feature flags as authorization.
- No sensitive session replay until masking, consent, retention, and access controls have been configured and reviewed.
- No default autoplay or cursor/particle effects that obstruct touch, keyboard, or reduced-motion use.

## Anti-goals

- A neon skin that lowers text contrast or makes controls harder to find.
- Rewards that can be minted or converted only in browser state.
- A second full implementation of the same feature during migration.
- A release that removes legacy features or silently changes student data, balances, permissions, or authentication.
- Instrumentation that records passwords, special codes, private account fields, or sensitive form contents.

## Current system and constraints

- The repository is a static, single-page site. The main page is about 5 MB with inline JavaScript; a separate tracked `app.js` is not loaded by the inspected public page. There is no package manifest, lockfile, migration directory, automated build workflow, or project test suite.
- The public deployment and sitemap point to GitHub Pages. The local `main` branch is two commits ahead of `origin/main`, so production’s exact source revision is unknown.
- Supabase is active. `public.app_data` is one JSON row containing data for many users and features. Browser code reads it before sign-in, subscribes to row-wide Realtime events, caches it locally, and calls a broad save RPC. Current RLS and grants expose this path. A local audit and draft access-control SQL are in `docs/website-audit-2026-12-23.md`.
- Supabase dashboard backup status is not verifiable through the available connector; the dashboard required a sign-in. A backup is a hard prerequisite to any production access-control cutover. The Supabase CLI is not installed.
- Sentry returned no project and Vercel returned no project. GitHub is available and the repository connection has admin access.
- The plugin directory reports Figma, Linear, PostHog, and Context7 as installed, but no callable tools for them are exposed in this session. Their account/project data and writable surfaces are therefore unverified. Figma file key is also not yet known.
- Existing Supabase Auth and the username login bridge remain in place for this design. Authentication changes require a separate reviewed design and approval.

## Approaches considered

### 1. Keep the current static app and only refactor it

This keeps the current deployment and avoids a framework migration. It is the smallest first change, but the single-page file remains the long-term architecture and feature modules will continue to depend on a broad shared client state.

### 2. Replace the site in one framework rebuild

This creates a clean Vite/TypeScript/React application, but it creates a high-risk parity and data migration event. A Vercel project was not returned, and authenticated flows and backups are not verified.

### 3. Phased hybrid migration — selected

Keep the live static site available while securing its backend paths. Establish typed, role-checked server API contracts. Then build the Vite/TypeScript/React application and migrate features in slices that use those same APIs. Move the canonical deployment only after parity, authorization, responsive, and regression checks pass. This entails temporary maintenance of two frontends, but avoids repeating backend security work and avoids a cutover before user data and feature behavior are verified.

## Proposed product and visual direction

- Use an accessible sci-fi HUD visual language: dark navy/blue base, restrained neon accents, clear panels, readable type, visible focus, and compact status indicators. Proposed default theme is **Cyber Blue**, to retain the current site’s blue identity.
- Provide the twelve requested themes: Cyberpunk Neon, Cyber Blue, Matrix Green, Galactic Space, Holographic, Midnight Black, Arctic White, Crimson Technology, Quantum Purple, Emerald Tech, Solar Flare, and Minimal Professional.
- Theme controls cover primary/secondary/accent colors, background, gradients, cards, borders, text, buttons, and glow. Custom backgrounds use validated image sources. Preview, reset, and saved preference are part of the settings flow.
- Motion is optional and respects `prefers-reduced-motion`. Cursor trails and particle layers are disabled on touch devices and have a simple off switch. Sound starts muted until a user action unlocks audio; volume, music selection, pause, and mute persist as preferences.
- Motion includes short menu/page transitions, hover feedback, click ripples, and loading states; users can reduce or disable effects. Audio cues cover controls, menus, notifications, login/logout, achievements, and optional background/game music; mute and volume remain available at all times.
- Mobile layouts prioritize touch navigation and stacked content; wide tables scroll within their own area. Games and auction controls need touch-safe targets and a keyboard path.

## Architecture and behavior

### Migration boundary

The current page remains a fallback during route-by-route migration. The new frontend is built as a separate app and does not point directly at `public.app_data`. Shared backend contracts become the compatibility seam. Existing accounts and records remain in place during the first stages; moving JSON records into normalized tables is a separate design decision if typed operations over the current schema prove insufficient.

### Backend access and privacy

- Browser roles do not read or write the shared `app_data` table or invoke the whole-document save RPC after cutover.
- The existing authenticated session is verified server-side. Student, teacher, administrator, and developer access is determined from trusted auth metadata and linked-account records, not client fields.
- Read APIs return named projections. Student responses contain the caller’s private data plus only intentionally shareable directory fields. Staff responses are limited to their duties. Privacy filtering happens before data leaves the server.
- Writes are typed operations for profile/preferences, transfers, store/auction actions, classroom records, moderation, announcements, and other existing features. Each operation validates ownership/role, values and bounds, concurrency, and idempotency within the transaction.
- Realtime messages contain scoped events or refresh signals, never the full shared row. Local cache stores only an expiring per-user projection and is cleared on logout.
- Existing legacy password handling is not removed as part of this work. Removing it requires complete migration and recovery planning plus separately approved authentication changes.

### Arcade and virtual economy

- Preserve individual and overall leaderboards, Top Gamer rankings, player profiles, achievements, progress, Game Points, and the conversion rate of 1 Game Point = 2 FARADS.
- The server creates an expiring game run/seed. It verifies answer events for quiz-style games or deterministic replay data for build/code games. The browser cannot choose a trusted score or mint a new authoritative run ID.
- An accepted run, Game Points award, daily cap check, and leaderboard entry are idempotent and committed atomically.
- Conversion is a server transaction that deducts Game Points and credits exactly two FARADS per point. Duplicate requests and concurrent conversions cannot double-award or create a negative balance.
- Old Arcade result RPCs are inspected and retired only after production callers have been identified and an equivalent flow is verified.

### Trading, auctions, and activities

- Trading uses virtual balances and clearly labelled simulated assets/prices, with atomic buy/sell, portfolio, P&L, history, charts, simulated market events, and replay-safe transaction IDs.
- Auction operations validate listing images/descriptions, starting/current prices, minimum increments, timed deadlines, bid history, winner determination, completed results, balance reservations/deductions, duplicate requests, and staff moderation on the server.
- The Activities Hub lists eligibility, instructions, objectives, completion criteria, progress, and results. Activities are complete only after server verification.
- These new features follow the security/API foundation and existing data requirements; they do not replace the current School Store, Live Auction, or Classroom features.

### Design, observability, and delivery integrations

- Figma: create/reuse an editable design system and prototype representative dashboard, mobile navigation, Arcade, trading, and auction views before implementing their layouts. Match code to approved components and tokens.
- GitHub: keep work reviewable in a dedicated branch and pull requests. Avoid pushing the current uncommitted changes into unrelated history.
- Supabase: verify backup/recovery, test role boundaries in an isolated environment, preserve migrations and records, and review advisors after each database change.
- Vercel: use preview deployments and production cutover only if a project is connected or its creation is separately approved. Keep GitHub Pages available until cutover.
- Sentry: attach the correct production project and release/source maps before relying on issue or performance results. No Sentry project was returned in the audit.
- PostHog: define minimal event names for navigation, feature adoption, game runs/completion, and simulation actions. New Arcade, theme, mobile, trading, and auction releases may use gradual flags/experiments. Exclude credentials, private account contents, and raw form text. Replay stays disabled until the privacy controls are verifiable.
- Linear: track milestones and issues only after the team/project tools become callable; do not mark work done without verification.
- Context7: retrieve current documentation for the selected framework, SDK, and platform APIs immediately before implementing version-sensitive code.

## Stages and acceptance criteria

### Stage 0 — production recovery and baseline

- Project owner verifies a current recoverable Supabase backup and records the restore point.
- Establish the production source revision and target hosting project; connect the missing service tools or record them as unavailable.
- Baseline existing routes, account roles, feature behavior, data projection requirements, and representative desktop/tablet/mobile layouts.
- **Pass:** rollback path and required accounts/roles are understood. No production schema or permission change happens before this gate.

### Stage 1 — secure current site and API contracts

- Replace raw `app_data` reads, bulk save, and row-wide realtime with role-scoped server paths and typed writes.
- Close dynamic HTML sinks from untrusted stored fields and validate file/image sources.
- Keep existing Auth model and all records. Generate and test a database migration in an isolated environment; production ACL cutover requires a verified backup and exact review.
- **Pass:** anonymous and unauthorized role tests deny protected reads/writes; allowed roles can still complete required workflows; no browser payload exposes service-role credentials or unfiltered private fields.

### Stage 2 — app foundation and visual system

- Create the new Vite/TypeScript/React app, route shell, module boundaries, typed service client, common form/dialog/table/card/loading/error components, theme tokens, and responsive navigation.
- Implement theme selection, live preview, reset, persistence, accessible contrast, reduced motion, and audio controls.
- **Pass:** all twelve themes work on representative screens; preferences persist; keyboard, touch, viewport, mute, and reduced-motion behaviors pass checks.

### Stage 3 — migrate existing feature slices

- Migrate sign-in/dashboard, profile/directory, School Store/transfer, Live Auction, Class/Quizzes, Video, notifications, Classroom Hub, and staff/admin areas in testable slices.
- Keep the legacy site available until every existing feature and role has equivalent behavior.
- **Pass:** role-by-role regression matrix passes; no feature or record is removed; each slice has a reviewed preview.

### Stage 4 — Arcade integrity and progression

- Implement server-created runs, verified scoring, Game Points ledger, exact 2:1 conversion, idempotency and safe progress persistence.
- Improve Arcade cards, categories, controls, loading/empty/error states, and responsive game layout within the approved design system.
- **Pass:** manual cheating cases, expired/duplicate runs, retry races, concurrent conversion, privacy and leaderboard accuracy tests pass.

### Stage 5 — simulated trading, auction and activities

- Build transactional virtual trading and auction operations, then the eligibility-driven Activities Hub.
- **Pass:** negative balances, duplicate transactions, fake bids, expired auctions, unauthorized edits, and invalid completions are rejected; successful simulation flows are verified end-to-end.

### Stage 6 — instrumentation, controlled release, and cutover

- Connect Sentry/PostHog projects and Linear tasks when callable. Use privacy-reviewed event collection, masked replay only if approved, and feature flags only for rollout—not authorization.
- Compare preview results on 320px, 375px, 768px, 1024px, 1440px, and large desktop widths; use supported browser checks and production metrics after release.
- **Pass:** preview parity, security, tests, runtime monitoring and rollback are reviewed. Production hosting cutover requires a separate release go-ahead.

## Open implementation decisions for the plan

- Which Supabase role/account projections are allowed for the directory and staff pages; derive the initial proposal from current UI and confirm with the owner before data leaves the server differently.
- Whether Vercel project creation is allowed if no project appears after connection troubleshooting.
- Whether a user-provided Figma file should be reused or a new file created once Figma tools are callable. The V5 request authorizes design deliverables, but no target file is currently available.
- Exact performance budgets and PostHog retention values after the project and organization settings are visible.

## Review focus

- Anonymous page load and stale browser sessions must not receive private projections after Stage 1.
- Cross-role and cross-account reads/writes must fail even when client state or API payload is forged.
- Duplicate/retried server requests must not duplicate points, FARADS, auction deductions, trades, or activity completion.
- Failed deploys or API changes must leave existing accounts, records, balances, and the fallback site intact.
- Theme, cursor, animation, audio, and mobile controls must not block keyboard access, motion-sensitive users, or touch interaction.
