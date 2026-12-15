# IstiS_DiaryBot 2.0 — audit and test plan

Audit date: 2026-12-15
Baseline: `main` at `121d083df143ed7168b294f761f0d725a48ac307`
Working branch: `test/2.0-audit`

## Safety boundary

- All work for version 2.0 is isolated on this branch and must be reviewed through a pull request.
- Do not deploy from this branch. The existing Worker deployment workflow is restricted to pushes to `main`.
- Do not change production Worker secrets, Durable Object bindings, migrations, webhook configuration, or the production Worker.
- Preserve the existing Durable Object state and encrypted NetCity credentials. Never change `WEBHOOK_SECRET` as part of this upgrade.
- Keep the existing bot commands, multi-user account isolation, NetCity mail, push notifications, reminders, admin/support tools, diary history, and Mini App APIs backward compatible.

## Current architecture found

- Cloudflare Worker entry point: `src/index.js`.
- NetCity integration and SQLite-backed Durable Object: `src/netcity.js`.
- Premium Mini App and authenticated API routes: `src/miniapp.js`.
- Push subscription/delivery helpers: `src/push.js`.
- Official group schedule catalog and rendering: `src/group-catalog.js`, `src/group-schedule.js`.
- Official schedule data: `data/group-schedule.json` (about 281 KB).
- Schedule PDF parsing: `scripts/group_timetable.py`; refresh workflow: `.github/workflows/refresh-group-timetable.yml`.
- Existing test commands: `npm run check` and `npm test`.

## Existing functionality confirmed in source / project documentation

- Telegram commands include /start, /menu, /plan, /admin, /tickets, /help, /mail, /journal, /settings, /stats, /export, /remind, /reminders, /today, /group, /schedule, /homework, /status, /delete, /broadcast, and /push.
- Per-user encrypted NetCity connections and isolated diary snapshots.
- Grade/dot/absence monitoring with a baseline and notification deduplication.
- Per-subject statistics, attendance, homework, personal reminders, CSV export.
- NetCity internal mail, drafts, recipient selection, replies and attachments.
- Official group schedule selection, day/week views and Mini App schedule API.
- Mini App notifications, settings, mail, AI, schedule and data screens.
- Admin, broadcast, support tickets and web-push flows.

## Audit findings / risks to address

1. **Schedule freshness and completeness:** the renderer can only display dates present in the generated JSON. Missing official daily documents are correctly reported as unknown, not as cancelled; the refresh pipeline and UI need explicit coverage/freshness diagnostics.
2. **Schedule source coupling:** the current default schedule URL points to the `feature/group-timetables` branch. Before release, move the data source to a stable, reviewed release artifact or configure it explicitly; do not silently fall back to guessed lessons.
3. **Automated deploy boundary:** `.github/workflows/deploy.yml` deploys only on `main` pushes and manual dispatch. This is compatible with test-first development; keep it that way.
4. **CI coverage:** `npm run check` validates syntax and selected embedded-script regressions; add targeted tests for schedule gaps, day status, grade averages, per-user preferences and notification retry/deduplication.
5. **UI regression risk:** `src/index.js` and `src/miniapp.js` are large embedded HTML/JS modules. Make focused changes, preserve routes and callbacks, and run syntax + functional tests after each slice.
6. **Production data safety:** no migration or reset of Durable Object storage is justified by this UI/feature upgrade. Any future schema change must be additive, versioned and covered by migration tests.

## Version 2.0 implementation order

1. Baseline tests and route/feature inventory.
2. Schedule reliability: source validation, coverage metadata, day/week navigation, status semantics, group-specific tests.
3. Notification reliability: stable event keys, idempotent retries, user settings and no historical replays.
4. Diary analytics: per-subject averages and clear attendance/grade breakdowns.
5. Mini App premium polish, preserving existing screens and APIs.
6. AI assistant and admin/support usability.
7. Full test run and draft PR review. Production deployment remains a separate, explicit release step.

## Acceptance criteria

- Existing users can continue using their current accounts without reconnecting.
- No production Durable Object data is reset or rewritten.
- No old grades, dots or absences are re-sent after deploy.
- Schedule never fabricates lessons or interprets missing data as a day off.
- Existing commands, Mini App routes, mail, reminders, push, admin and support remain available.
- `npm run check` and `npm test` pass in CI before release.
- Test branch does not deploy to the production Worker.
