# Arcade replacement implementation plan

## Completed in this branch

- Replace the visible legacy Arcade tabs with Code Snake and Code Runner.
- Give each game its own leaderboard panel and keep leaderboard reads on the existing server path.
- Inert the former game runtime without deleting its source, preserving a rollback reference.
- Implement a robot Snake that collects randomized code tokens and grows on each collection.
- Implement a jumping robot runner with randomized token text and obstacle shapes.
- Add keyboard controls, reduced-motion styling, reset/game-over states, and bounded score submission.
- Add static regression coverage for the Arcade surface and both score IDs.

## Blocked production step

The inspected `public.arcade_games` registry does not currently contain `snakeRobot` or `codeDino`. The app therefore reports a clear registry-blocked status if the existing submit function rejects a score. Registering the IDs is a production database change and remains intentionally unapplied until a recoverable backup is verified and the exact migration is reviewed.

## Verification

- `node --test tests/security-rendering.test.cjs` — passed (9 tests).
- `node --check security-utils.js` — passed.
- `git diff --check` — passed.
- Authenticated gameplay, live score acceptance, and production leaderboard writes — unverified because the new IDs are not registered and no test account was used.
