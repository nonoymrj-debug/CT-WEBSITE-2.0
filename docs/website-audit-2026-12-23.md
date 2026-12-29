# Website audit and staged security remediation

**Audit date:** 2026-12-23 (Asia/Manila)

**Scope:** Repository and connected GitHub, Supabase, Sentry, and Vercel integrations; public site at GitHub Pages; unauthenticated desktop and mobile inspection.

**Status:** V7 implementation is underway on local branch `codex/v7-ecosystem`. A local stored-XSS mitigation pass and an isolated Vite/React migration preview are implemented. The production database was not changed; the P0 public data-access and whole-row write paths remain open pending a recoverable backup and a compatible server API. Authenticated workflows and the database cutover remain unverified.

## 1. Overall website health

The site is a large single-page portal with working public sign-in presentation, a broad set of classroom and account features, and Arcade leaderboards backed by Supabase. It has a serious data-exposure and integrity problem: the shared `public.app_data` row is directly readable and writable by the `anon` role, and the bulk save RPC permits whole-document replacement. The public page requests this row before sign-in. The same client-held data drives private profile fields, balances, marketplace state, classroom records, and administrative data.

The most urgent work is to remove all browser access to the shared row and bulk save RPC, then replace it with authenticated, role-checked server operations that return only data each feature needs. Turning on RLS by itself would not solve the data model problem; the row contains many users and many kinds of data.

## 2. Prioritized findings

| ID | Priority | Affected area | Evidence and cause | Impact | Recommended solution | Status |
|---|---|---|---|---|---|---|
| S-01 | **P0** | Supabase `public.app_data`, site startup | Supabase reports RLS disabled and four permissive policies, including `ALL` for `public` and `SELECT` for `anon, authenticated`. `index.html:2212` calls `.from('app_data').select('*')` during `loadAllData()` before sign-in and caches the returned document in local storage. | Any visitor can read a row containing account, balance, profile, classroom, and application state. The legacy login bridge also reads a legacy password field from this row. | Move reads to a server path that authenticates the session and emits role-specific projections. Revoke browser table access only after the client no longer depends on it. | Confirmed; production unchanged |
| S-02 | **P0** | `save_faraday_app_data(jsonb,bigint)` and all bulk-save callers | `index.html:2369-2375` builds and sends complete client state. The function accepts any JSON object, checks only a shared revision, and updates all account and global fields. Execute is granted to `anon` and `authenticated`; table policies permit writes. | Anonymous or signed-in callers can alter other accounts, balances, records, permissions stored in JSON, and game economy state. Revision checking prevents some stale overwrites; it is not authorization. | Replace with narrow authenticated server operations. Check the verified Auth user, linked account, role, ownership, allowed fields, and invariants inside the transaction. Remove direct table grants and the bulk RPC from browser roles at cutover. | Confirmed; no migration applied |
| S-03 | **P0** | Data-driven HTML renderers across the portal | Before this branch’s changes, account, avatar, inventory, shop, lesson, quiz, transaction and notification values reached `innerHTML`; some IDs were embedded in inline JavaScript. HTML escaping alone did not make a quoted handler argument safe. | With S-02, attacker-controlled stored markup could execute in a visitor’s session. No payload was run. | Escape by output context, allow only same-site/HTTPS/raster image URLs, and encode string arguments used by remaining legacy handlers. Continue converting handlers to delegated events as each feature migrates. | Local mitigation implemented for audited profile/directory, shop/cart/receipt/history, lesson/quiz, staff selectors, announcements, notifications and patch-note sinks. 8 regression checks pass, including isolated hostile render inputs; production exposure remains open |
| A-01 | **P1** | Arcade leaderboard submission | `ft-arcade-submit` verifies JWT, student role, account link, active game, score range, and UUID. It then normalizes the client-supplied `source_score/source_max`. A client can supply a maximum score and new UUID; the server does not verify gameplay events or a server-issued run. | Scores can be forged despite the Edge Function checks. UUID deduplication does not stop a forged new run. | Have the server create a run token, seed and expiry, then validate signed answer events or replay deterministic actions server-side. Record one result idempotently and award points in the same transaction. | Confirmed design gap; exploit not executed |
| A-02 | **P1** | Game Points and FARADS | `ftAddGamePoints()` changes points in browser state and uses local storage for its daily cap. `ftConvertGamePoints()` changes the user balance client-side before bulk save. The displayed conversion is 1 Game Point = 2 FARADS, but the backend does not enforce the economy. Active Arcade record RPC results currently award zero FARADS; an older 1:1 path exists in the database. | Browser edits, replay, concurrency, or direct RPC access can alter balances or bypass intended caps. The stated conversion and Arcade rewards are not a single authoritative ledger flow. | Move point awards and conversion to authenticated, idempotent server transactions. Preserve the stated 2:1 conversion and test existing balances before cutover. Review the older result RPC before revoking it. | Confirmed; no values modified |
| A-03 | **P1** | Account sign-in and password migration | `ft-username-login` uses service-role access to read `app_data.accounts`; the legacy migration path compares `acct.pass` before moving an account into Supabase Auth. Login throttling is keyed by username. | Legacy password material remains in the shared app-data model until migration is complete. Distributed attempts across different usernames are not covered by a global or network-level threshold. | Complete migration only with an approved account-recovery plan. Add layered throttling and monitoring at the login endpoint without exposing account existence. | Confirmed code path; do not change auth architecture without approval |
| A-04 | **P1** | Privacy and directory | Privacy flags are checked by front-end rendering, but the full data row is downloaded to the browser first. | Hiding a balance in the UI does not protect the underlying field from a visitor who can inspect the response or cached data. | Return a public directory projection with privacy applied on the server; keep private account and staff fields out of student responses. | Confirmed architecture gap |
| T-01 | **P2** | Data model and concurrency | One JSON row covers accounts, grades/lessons/quizzes, shop, auction, moderation, announcements, notification state and audit data. Many distinct UI actions call one bulk-save method. | Large read/write payloads, coarse authorization, conflict handling, and unrelated concurrent writes are difficult to reason about and test. | First introduce typed server operations over existing storage. Consider normalized tables as a separately reviewed later project; preserve the current relationships and records. | Recommendation |
| T-02 | **P2** | Client delivery and performance | `index.html` is about 5 MB and contains 28 embedded `data:image` markers. It carries the app’s inline code. A tracked `app.js` has parallel data code but is not loaded by the inspected page. | Large transfer and a confusing source of truth increase load and maintenance cost. A floating `@supabase/supabase-js@2` CDN URL also makes the exact client version non-reproducible. | Move reusable code and assets into versioned files, measure before/after transfer, pin a tested SDK version, and remove or reconcile the unused script only after confirming it is not used by another deployment. | Confirmed repository structure; no performance benchmark run |
| T-03 | **P2** | Accessibility | The username and password inputs had labels without `for` associations. The local change now connects each label to its input and adds `autocomplete="username"`. | Screen readers and autofill may not associate the fields reliably. | Continue a keyboard and screen-reader pass across each interactive view, modal, form, loading state and error state. | Username/password label fix implemented locally; broader pass unverified |
| T-04 | **P2** | SEO and deploy config | `sitemap.xml` lists only the GitHub Pages home URL and has a `lastmod` of 2026-11-17. No repository build/deploy workflow or hosting header config was found. | Search metadata and deployment security headers are not maintained through this repository. | Refresh the sitemap when content routes change. Confirm GitHub Pages headers and hosting plan; add a CSP only after accounting for inline scripts and required YouTube/Supabase origins. | Confirmed repository state; live headers not exhaustively probed |
| O-01 | **P3** | Arcade engagement | Four game IDs were active in Supabase at audit time (`aiQuiz`, `bug`, `builder`, `syntax`); four others were inactive (`circuit`, `flow`, `robot`, `robotBuild`). Practice progress is held in memory, not restored across sessions. | Players can lose progress and the game set/status may be unclear. | After score integrity is fixed, add server-backed missions and achievements with clear eligibility, a modest progression system, and resumable progress. Do not add rewards until award rules are server-enforced. | Recommendation |

## 3. Local V7 implementation and verification

- Added dependency-free `security-utils.js` with tested HTML escaping, image URL validation and JavaScript-string-to-HTML-attribute encoding. `index.html` loads it before the current app script.
- Updated data-driven profile/directory, marketplace, shop, cart, receipt/history, lesson/quiz, staff account selectors, announcement, notification, patch-note and speech-voice rendering. Directory row actions now use a delegated click listener and a data attribute; profile/account/marketplace/notification IDs no longer enter those handlers as raw interpolated strings.
- Added `tests/security-rendering.test.cjs`. `node --test tests/security-rendering.test.cjs` passed 9 tests, including isolated malicious account/shop rendering, parsing every nonempty inline script, and asserting the two-game Arcade surface with separate leaderboards. `git diff --check` passed.
- Added `frontend/` as a separate Vite 8, React 19, and TypeScript 7 preview. It has a responsive workspace shell, a versioned local theme preference, and all 12 approved themes. Five tests cover theme fallback/storage and palette contrast; lint and type-checked production build pass. The built preview is 72.53 kB gzipped JavaScript plus 4.00 kB gzipped CSS. The root legacy page remains the deployment entry point and is not imported by the new app.
- Replaced the visible Arcade game set with two runtime games: **Code Snake** (`snakeRobot`) and **Code Runner** (`codeDino`). The former game runtime is inerted with `type="application/legacy-javascript"` for rollback/source reference, and the Arcade now renders one leaderboard panel per new game. Code Snake grows a robot from collected code tokens; Code Runner uses a jumping robot and randomized code-shaped obstacles.
- The currently inspected `public.arcade_games` registry contains `aiQuiz`, `bug`, `builder`, and `syntax` as active IDs, but does not yet contain `snakeRobot` or `codeDino`. No production registry or permission change was applied: score submission will remain server-rejected until a reviewed, backed-up registry migration registers the two IDs.
- The React preview does not sign users in or fetch account data. Its section links hand off to the current portal. It is an architecture/design foundation, not a feature-parity migration or production replacement.
- The browser preview of the local file was blocked by the computer-use URL policy. The policy prohibited switching to another browser route to reach the same local page. Therefore visual desktop/mobile, authenticated workflows, and click behavior are not marked verified.
- These changes are local to the branch and have not been deployed. They do not close S-01/S-02 or make account, balance, permission, or score data authoritative.

## 4. Connected-service findings

### Sentry

The connected organization was available, but no Sentry project was returned and issue searches returned no records. This does **not** establish that production has no errors. No Sentry SDK reference was found in the inspected repository. Production issue, performance, account/device, and release analysis remain unavailable until the correct project is connected and instrumented.

### Supabase

- Project status was `ACTIVE_HEALTHY`.
- The security advisor reports `public.app_data` with RLS disabled, four permissive policies, and browser role grants. The database reports full table privileges for `anon` and `authenticated`.
- The save function is `SECURITY INVOKER`; that does not make the RPC safe because it has no user/role/ownership validation and callers have the needed table privileges.
- Six Edge Functions were listed. The active login and feedback functions are public pre-auth endpoints with input checks; the account change, reset, notification and Arcade functions require JWT verification. Service-role use observed in Edge Function source stays server-side; no key values are included here.
- The current Arcade submit function performs useful identity, role, link, game and range checks, but trusts the client’s score inputs.
- The security advisor also reports disabled leaked-password protection, two unindexed foreign keys, eleven unused-index candidates, one auth RLS init-plan warning, one duplicate index, and multiple permissive-policy warnings. These require workload review; index removal or password-protection changes were not applied.
- Two Storage buckets were public-read with read policies; no objects were returned in either bucket during inspection. Current access is not evidence of sensitive object exposure, but future voice files should not contain private content if public-read is retained.
- No Supabase development branches were listed. No database backup status was available through the connector. The dashboard backup page required a dashboard sign-in, so a recoverable backup was not verified.

### GitHub and Vercel

- GitHub repository: `nonoymrj-debug/CT-WEBSITE-2.0`, public. The local branch is `main`, two commits ahead of `origin/main`. The only current uncommitted product-code change is the local sign-in label/autocomplete improvement. Nothing was pushed or committed.
- The repository is a static single-page site. The public URL and sitemap point to GitHub Pages. Vercel returned no project, so there were no Vercel deployments, build logs, runtime logs, or environment settings to cross-check.
- No package manifest, lockfile, Supabase migration directory, automated test suite, or GitHub Actions workflow was found. Dependency vulnerability results and a production build could not be produced from this repo state.

## 5. UI/UX, responsiveness and feature coverage

The inspection covered the navigation sections represented in the single-page app: Home, Transfer/Profile, School Store, Live Auction, Class/Quizzes, Video Player, Directory, CreaTech Arcade, Achievements, Classroom Hub, Admin and Developer. The public landing state displayed sign-in. No account credentials were supplied, so authenticated controls, forms, account roles, payments/points, quiz submission, classroom workflows, and gameplay were not exercised. Do not treat their visible code as runtime verification. The local `main` branch is two commits ahead of `origin/main`, so the live page’s exact correspondence to the inspected source was not established.

At a 390×844 mobile viewport, the public sign-in card fit without horizontal page overflow. The desktop public state also rendered. This was a narrow responsive smoke observation only; it does not cover authenticated tables, modals, Arcade workspaces, or tablet breakpoints.

Practical follow-up:

- **Home and navigation:** inspect signed-in active/disabled tabs and role visibility; make loading, offline, empty and error states consistent.
- **Transfer, Store and Auction:** server-validate recipient, price, stock, ownership and transaction idempotency; display a clear pending/saved state and recover safely from conflicts.
- **Profile and Directory:** enforce privacy on the server and present privacy settings consistently; replace unsafe dynamic HTML and inline event strings.
- **Class, Quizzes and Classroom Hub:** verify student/teacher boundaries and server-side grading/attendance writes; show accessible validation and save status.
- **Admin and Developer:** verify every privileged action against trusted app metadata on the server, not client flags; audit action logging and target checks.
- **Arcade:** show the rules and points award before a run, preserve authorized progress, make controls keyboard-operable, and make leaderboard eligibility and privacy clear.
- **All views:** add focus-visible styles, dialog labels/focus restoration, reduced-motion behavior, touch targets, and accessible announcements for save/error changes.

## 6. Arcade audit and proposed improvement

The current Edge Function is an improvement over trusting a direct browser write: it checks the Auth JWT, student role, account link, active game, score range, and a UUID, then writes through service-role RPCs. The unresolved integrity gap is that these checks validate a *submitted number*, not the gameplay that produced it. A browser can call the endpoint itself with a maximum valid score and fresh UUID. No cheating attempt was run.

Game Points are currently awarded by browser code; a local-storage daily cap is not an anti-cheat control. The visible conversion UI uses 1 Game Point = 2 FARADS, but the balance change is also made in the browser. The active result function returns zero FARADS and an older database function uses a different 1:1 award path. Game history/score persistence and achievements should be reviewed against these distinct stores before rewards are unified.

Recommended order:

1. Keep score submission server-side and preserve individual and overall leaderboard reads.
2. Add server-created, expiring run sessions. For quiz-like games, validate signed per-answer records and the configured question set; for deterministic code/build games, validate a server seed and replayable action log. Reject duplicate or expired runs.
3. Award Game Points atomically on accepted server result. Enforce the daily cap server-side and make retries idempotent.
4. Add conversion as an atomic ledger transfer at exactly 2 FARADS per Game Point, with balance non-negativity and an idempotency key.
5. Test individual leaderboard, overall leaderboard, privacy, retry, duplicate, concurrent submission and conversion behavior before enabling rewards.
6. Consider achievements/missions only after the authority and audit trail are in place.

## 7. Staged Supabase security cutover draft

This is a review plan, **not an executable migration**. The browser currently depends on direct `app_data` select, realtime row payloads and `save_faraday_app_data`. Applying an ACL cutover before replacing those calls would break core site features. There is no generated migration file because the Supabase CLI is absent; the Supabase workflow guidance requires creating a migration through `supabase migration new`, and I did not fabricate a migration filename or bypass that workflow.

### Stage A — recovery and compatibility gate

1. A project owner verifies a fresh recoverable database backup in the Supabase dashboard and records its completion/time outside this report. The available connector could not verify this.
2. Capture current policies, grants, function definitions and migration history; the inspection records for the relevant `app_data` table and save function are listed above.
3. Create an isolated Supabase development branch only after its cost and restore behavior are confirmed. No branch was created.
4. Define server response projections for student, teacher and web-developer roles. This must include the exact directory fields intended for sharing; privacy rules must be applied before data leaves the server.

### Stage B — replace browser data paths

1. Keep the existing Supabase Auth/session model. Use the authenticated JWT already produced by the username bridge; do not move credentials or service-role keys to the browser.
2. Replace direct `app_data` reads with authenticated Edge Function endpoints that return a role-scoped view. Preserve only intentionally public landing content.
3. Replace broad `saveAllData()` writes with typed endpoints/RPCs for each action: own profile/preferences, transfers, store/auction, teacher classroom updates, admin moderation, announcements, etc. Each operation must validate the current user, role, ownership, server-controlled amount/target, request bounds, and idempotency key.
4. Replace row-wide Realtime delivery with scoped notifications/events, or use authenticated refresh requests that return the caller’s projection. Do not broadcast the full JSON row.
5. Remove the raw shared data document from localStorage. Local caching may retain a documented per-user projection only, with expiration and logout clearing.
6. Remove unsafe HTML interpolation from data-derived fields as part of this client change.

### Stage C — access-control cutover (draft SQL only)

Run only after Stage B passes in an isolated environment and a recoverable backup is verified. This cutover preserves table rows but intentionally denies browser roles direct access.

```sql
begin;

alter table public.app_data enable row level security;

drop policy if exists "Enable insert/update for all" on public.app_data;
drop policy if exists "Enable read access for all" on public.app_data;
drop policy if exists "FREEACCESSTOPUBLIC" on public.app_data;
drop policy if exists "Public Access" on public.app_data;

revoke all on table public.app_data from public, anon, authenticated;
grant all on table public.app_data to service_role;

revoke all on function public.save_faraday_app_data(jsonb, bigint)
  from public, anon, authenticated;
grant execute on function public.save_faraday_app_data(jsonb, bigint)
  to service_role;

commit;
```

Do not run this block against production until its role grants/policy state and all Stage B callers have been verified. No data columns or rows are deleted or transformed by this draft. Service-role access remains server-side and bypasses RLS; browser code must not receive that key.

### Stage D — Arcade authority

Deploy and test the server-created run/session design, server awards and 2:1 conversion in the isolated environment. Review `arcade_record_game_result` and the legacy result RPC, verify leaderboard callers, and retire any old path only after confirming no live client depends on it. Any production deployment remains subject to exact migration and code review.

### Stage E — post-cutover verification

Test anonymous and authenticated `SELECT`, `INSERT`, `UPDATE`, `DELETE` and RPC execution denials for `app_data`; verify the service-only server paths; then run role-by-role regression checks for login, profile, directory, store, transfer, auction, classroom, notifications, admin actions, leaderboards, points, conversion and logout. Confirm data row counts and key aggregate invariants before/after without exporting account contents. Monitor Supabase and Sentry after release.

## 8. Testing and verification results

| Check | Result | Scope / limit |
|---|---|---|
| `node --check app.js` | Pass | Syntax of the tracked script; it is not loaded by the inspected public page. |
| Parse all 7 non-empty inline scripts in `index.html` with `new Function` | Pass: 7/7 | Syntax check only; does not execute UI logic. |
| Static sign-in check | Pass | Username/password labels now target their inputs; username autocomplete is present. |
| `git diff --check` | Pass | Current local diff only. |
| Secret-marker scan of tracked HTML/JS | No service-role or `sb_secret_` indicators found | Not a full repository, deployment environment or history secret scan. |
| Public site initial render at desktop/mobile | Pass for visible sign-in state | Mobile 390×844 had no horizontal document overflow. Auth/game workflows were not tested. |
| Browser console at initial public render | No errors/warnings observed | Only the inspected load and unauthenticated screen. |
| Supabase database checks | Findings retrieved | No schema mutation, role-impersonation test, or test data was run. |
| Backup and restore | **Unverified** | Dashboard required sign-in; connector has no backup-list capability. |
| Production Sentry, Vercel build/runtime, authenticated UI, game exploit tests | **Unavailable/unverified** | No Sentry project or Vercel project returned; no user login was provided. |

## 9. Implementation log

- **Changed:** `index.html` sign-in username/password labels now use `for` attributes; username input has `autocomplete="username"`. This is a local, reversible accessibility/autofill improvement.
- **Not changed:** Supabase schema, RLS, grants, user accounts, authentication settings, Edge Functions, production data, deployments, GitHub history or service configuration.
- **Prepared:** this audit and staged security-cutover document. No SQL was executed and no migration was applied.

## 10. Remaining approval and access needs

1. Verify a current recoverable Supabase backup before any production database access-control cutover.
2. Review the staged plan and the exact SQL draft above. Production permissions remain unchanged pending this review.
3. The data-path replacement is a substantial security-sensitive code change. Keep it in an isolated branch, and review the exact endpoint contracts and role projections before deploying it. Authentication architecture and role definitions are not changed by this proposal.
4. Provide an authenticated test account or run the authenticated role matrix yourself so private workflows and gameplay can be verified without exposing credentials here.
5. Connect the correct Sentry project and Vercel project, if those services are part of production; otherwise continue treating GitHub Pages as the inspected host.

## Sources

- Supabase [Row Level Security guide](https://supabase.com/docs/guides/database/postgres/row-level-security) (updated 2026-12-16): grants and RLS policies both matter; exposed-schema tables should enable RLS, and adding policies does not revoke existing grants.
- Supabase [changelog](https://supabase.com/changelog) checked 2026-12-23 for current platform changes.
