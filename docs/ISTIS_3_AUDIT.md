# IstiS 3.0 – RC1 (26.12.2026)

Base: main `f17e8872f05bf1d9d110831106f9e8646d71f24d`.
No production deployment, webhook modification, migration, reset, or broadcast.

## Findings and changes

- The official group schedule is refreshed into `feature/group-timetables` by design. On 26 December the inspected feed was generated December 25 and contained December 25 only; group 220 had an empty column. No official holiday dates were established from this feed. The API now returns three full calendar weeks from the current Monday, distinguishes missing files/columns from empty columns, and recognizes a holiday only with explicit group evidence (or an official whole-day holiday status). The parser extracts exact holiday markers in group cells. The refresh workflow uses the parser from main after merge, while still publishing JSON to the data branch.
- Previous notification error handling released all event keys, including previously claimed keys and acknowledged batches. RC1 records accepted Telegram batches and releases only this run's outstanding diary keys. Failure writing the Mini App notification history no longer releases sent Telegram keys. Existing ledger and account storage are preserved. Telegram cannot guarantee exactly-once delivery if the network fails after server acceptance; crash recovery and non-diary reminders remain follow-up work.
- Mini App applies a deeper navy palette, prominent schedule status, visible freshness, full calendar weeks and corrected local lesson timezone. Statistics are calculated from the full saved snapshot, while recent-list payload remains capped. Existing routes, mailbox and settings remain in place.
- Existing Workers AI integrations are preserved; both chat surfaces have full per-subject analytics and Telegram AI additionally receives full aggregates and the local date. No credentials or new external provider are introduced. Live model response must be verified with a dedicated staging binding.
- Admin: error filtering, pagination, stale check summary; existing admin authorization and controls remain.
- No changes to Durable Object migrations/binding/keys or production secrets.

## Verification
- `npm run check`: source and embedded scripts pass.
- `npm test`: 29 JS and 6 Python tests pass (includes mocked signed Mini App API, calendar/holiday distinctions, full analytics and partial Telegram delivery).
- `npx wrangler deploy --dry-run --outdir /tmp/istis-v3-bundle`: bundles successfully, no deployment.
- Before merging: verify real official holiday date ranges, live PDF notice format, a dedicated test bot's Telegram delivery and Mini App, and real Workers AI response using isolated Cloudflare storage and test credentials. Confirm user-specific historical data remains intact. No production broadcast or automatic publishing from this branch.

## Release integration
The main branch advanced with an independently implemented official winter break announcement (28 December–10 January, classes resume 11 January). Preserve that date-bounded rule, the signed Mini App and renderer tests, and the RC notification/analytics work. The 21-day calendar starts today rather than Monday to keep the first post-break class visible. The release workflow checks production version, Telegram webhook, storage and AI binding, Mini App HTML and unauthenticated access denial. These checks do not prove live AI answers or real student portal authentication.
