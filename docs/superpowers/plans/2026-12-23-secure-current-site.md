# Secure the Current Site — Implementation Plan

> **For agentic workers:** This plan is executed inline under V7. Use test-driven development for every behavior change. Do not apply production database permissions without a verified, recoverable backup.

**Goal:** Reduce confirmed stored-XSS risk in the current static site while keeping its features and data intact, and leave the unverified production `app_data` ACL cutover blocked.

**Architecture:** Add a small dependency-free browser/Node security utility, prove its escaping and URL rules with Node’s built-in test runner, then use it at current data-driven HTML sinks. Replace dynamic inline account handlers with data attributes and bound events. This slice is a mitigation; it does not resolve the public database read/write finding.

**Tech Stack:** Existing HTML/CSS/JavaScript, Node.js built-in `node:test`, existing Supabase integration unchanged.

**Spec:** `docs/superpowers/specs/2026-12-23-futuristic-digital-ecosystem-design.md`; audit baseline: `docs/website-audit-2026-12-23.md`.

## Global Constraints

- Preserve the existing GitHub Pages site, users, records, account roles, and working feature behavior.
- Do not change authentication architecture or role definitions.
- Do not apply Supabase production DDL until a current recoverable backup is verified and a tested migration/rollback path exists.
- Never expose service-role credentials or trust browser-provided scores, balances, or permissions.
- Escape untrusted text for text context, validate URLs by scheme/type, and do not place untrusted values directly in executable inline JavaScript.
- Do not add runtime dependencies for this legacy-site mitigation.
- Status of the public `app_data` exposure must remain explicitly critical until its backend path is replaced and the permission cutover is verified.

## Review Focus

- Account names and IDs containing quotes, markup, newlines, or Unicode must render as inert text and keep profile actions bound to the intended account.
- Image fields using `javascript:`, SVG data URLs, protocol-relative URLs, or malformed input must not become executable or remote tracking sources.
- Existing raster data URLs and trusted HTTPS images must continue to display.
- Shop and marketplace values containing quotes or markup must not break attributes, handlers, cards, or prices.
- Empty, missing, and ordinary Unicode values must keep current empty-state and display behavior.

---

### Task 1: Add and implement the security utility

**Files:**
- Create: `tests/security-rendering.test.cjs`
- Create: `security-utils.js`
- Modify: `index.html`
- Test: `node --test tests/security-rendering.test.cjs`

**Interfaces:**
- Produces: UMD-compatible `window.FaradaySecurity` and CommonJS exports: `escapeHtml(value)`, `safeImageUrl(value)`, and `jsStringArgument(value)`.

- [x] Write tests for inert text escaping, safe raster/HTTPS image values, rejection of script/SVG/protocol-relative image values, and safe JavaScript string arguments inside HTML attributes. Catch a missing module export so RED is an assertion failure rather than a test-loader error.
- [x] Run `node --test tests/security-rendering.test.cjs`.
- [x] Expected: assertion failures report missing utility exports; the test process itself loads and runs normally.
- [x] Implement only the three tested functions. `safeImageUrl` allows same-site relative paths, HTTPS URLs, and base64 PNG/JPEG/GIF/WebP data URLs; it returns an empty string for other schemes and malformed values. `jsStringArgument` emits an HTML-attribute-escaped JSON string literal.
- [x] Load the utility before the main inline app script and make the existing `escapeHtml` use the shared implementation.
- [x] Run `node --test tests/security-rendering.test.cjs`.
- [x] Expected: all utility behavior tests pass.
- [x] Commit the combined security-rendering work after Tasks 2–4; shared edits to `index.html` and one integrated regression suite make separate task commits misleading.

### Task 2: Harden profile, directory, transfer, and marketplace rendering

**Files:**
- Modify: `index.html`
- Test: `tests/security-rendering.test.cjs`

**Interfaces:**
- Consumes: `window.FaradaySecurity` from Task 1.
- Produces: safe directory/profile rendering and inert marketplace/transfer fields while preserving current actions.

- [x] Add red source/behavior regressions for profile rows using a data attribute instead of interpolating account IDs into inline JavaScript, and for avatar rendering using the URL validator. Run `node --test tests/security-rendering.test.cjs` and confirm those assertions fail.
- [x] Render account IDs and display names as escaped text and escaped data attributes.
- [x] Bind profile row actions through a data-attribute click handler; remove the account ID from executable inline JavaScript.
- [x] Validate profile and directory image sources through `safeImageUrl`.
- [x] Escape profile inventory and role/gender fields, transfer dropdown option values/text, and marketplace text/attributes. Use `jsStringArgument` only where a legacy inline handler must temporarily remain.
- [x] Run `node --test tests/security-rendering.test.cjs` and parse each nonempty inline script in `index.html`.
- [x] Expected: directory/profile regression tests pass and all inline script parsing checks exit 0.
- [x] Included in the combined local security-rendering commit.

### Task 3: Harden shop, lesson/quiz, transaction, and staff data rendering

**Files:**
- Modify: `index.html`
- Test: `tests/security-rendering.test.cjs`

**Interfaces:**
- Consumes: Task 1 security utility.
- Produces: data-driven text and attribute values escaped in the current site’s remaining audited account and content renderers.

- [x] Add red regressions for shop image URLs and representative lesson/quiz content, then run `node --test tests/security-rendering.test.cjs` and confirm the new assertions fail.
- [x] Escape item/category names, icon text, prices, image URLs, lesson/quiz titles and plain-text content, history fields, and staff-facing account values before HTML insertion in the audited renderers.
- [x] Render lesson/quiz content as escaped plain text with preserved line breaks; no rich-content path was retained.
- [x] Remove audited dynamic IDs from inline event strings or pass them only through the tested JavaScript-argument encoder.
- [x] Extend regression checks for shop images, lesson/quiz content, cart/history/admin selectors, marketplace actions, announcements, notifications and staff account actions.
- [x] Run `node --test tests/security-rendering.test.cjs` and parse each nonempty inline script in `index.html`.
- [x] Expected: all tests pass and all inline scripts parse.
- [x] Included in the combined local security-rendering commit.

### Task 4: Verify and record the mitigation boundary

**Files:**
- Modify: `docs/website-audit-2026-12-23.md`
- Modify: `docs/superpowers/plans/2026-12-23-secure-current-site.md`
- Verify: `index.html`, `security-utils.js`, `tests/security-rendering.test.cjs`

- [x] Run `node --test tests/security-rendering.test.cjs`, parse each inline script, and run `git diff --check`.
- [ ] Inspect a local copy of the unauthenticated sign-in page at desktop and 390×844 mobile sizes; do not use production accounts or write to Supabase. **Blocked:** the browser policy rejected `file://` and prohibits routing around that restriction; visual/mobile and runtime UI checks remain unverified.
- [x] Update the audit report with the actual findings and evidence. Keep the `app_data` public access, full-row RPC, and unverified backup marked unresolved.
- [x] Record the test results and verification limits; the report makes no claim that database exposure or site-wide security is fixed.
- [ ] Commit the combined code, tests and audit records as `fix(security): mitigate stored XSS in legacy views`.

## Deferred production gate

Production RLS/grant changes remain blocked until the project owner verifies a recoverable backup and a complete backend compatibility migration is tested. The eventual migration must remove anonymous/authenticated browser access to `public.app_data` and the broad save RPC only after current reads, writes, and Realtime delivery are replaced by role-scoped server APIs. No production SQL is part of this plan.
